import {
  BaseError,
  createPublicClient,
  http,
  toFunctionSelector,
  type Address,
  type Hex,
} from "viem";
import { ESCROW_ABI, ESCROW_STATE_LABELS, type EscrowStateName } from "../../../contracts/abi";
import { getBlockchainConfig } from "./config";

const FUND_SELECTOR = toFunctionSelector("fund()").toLowerCase();
const RELEASE_SELECTOR = toFunctionSelector("release()").toLowerCase();

export type ExplorerTxAction = "Deploy" | "Fund" | "Release" | "Call";

export interface ExplorerTx {
  hash: string;
  blockNumber: string;
  from: string;
  to: string | null;
  contractAddress: string | null;
  action: ExplorerTxAction;
  valueWei: string;
  gasUsed: string;
  effectiveGasPriceWei: string;
  feeWei: string;
  status: "success" | "reverted";
}

export interface ExplorerBlock {
  number: string;
  hash: string;
  parentHash: string;
  timestamp: string;
  gasUsed: string;
  transactions: ExplorerTx[];
}

export interface PartyBalances {
  client: { address: string; balanceWei: string };
  escrow: { address: string; balanceWei: string };
  beneficiary: { address: string; balanceWei: string };
}

export interface ChainExplorerSnapshot {
  chainId: number;
  latestBlock: string;
  escrowState: EscrowStateName;
  agreedAmountWei: string;
  balances: PartyBalances;
  blocks: ExplorerBlock[];
}

export interface BoundarySimulationInput {
  action: "fund" | "release";
  caller: "client" | "beneficiary";
  amountWei?: string;
}

export interface BoundarySimulationResult {
  ok: boolean;
  block: string;
  state: EscrowStateName;
  agreedAmountWei: string;
  callerAddress: string;
  action: "fund" | "release";
  amountWei: string;
  message: string;
  reason?: string;
}

function classifyTxAction(
  to: string | null,
  input: Hex,
  contractAddress: string | null
): ExplorerTxAction {
  if (!to && contractAddress) {
    return "Deploy";
  }
  const selector = input.slice(0, 10).toLowerCase();
  if (selector === FUND_SELECTOR) {
    return "Fund";
  }
  if (selector === RELEASE_SELECTOR) {
    return "Release";
  }
  return "Call";
}

function extractRevertReason(error: unknown): string {
  if (error instanceof BaseError) {
    const details = `${error.shortMessage}\n${error.details ?? ""}`;
    const match = details.match(/reverted with the following reason:\s*\n?\s*([^\n]+)/i);
    if (match?.[1]) {
      return match[1].trim();
    }
    if (error.shortMessage) {
      return error.shortMessage.trim();
    }
  }
  if (error instanceof Error && error.message) {
    return error.message.split("\n")[0].trim();
  }
  return "Transaction reverted on-chain";
}

export async function readChainSnapshot(limit = 12): Promise<ChainExplorerSnapshot> {
  const config = getBlockchainConfig();
  if (config.chainId !== 31337) {
    throw new Error("Only the local Anvil chain is supported");
  }

  const client = createPublicClient({
    transport: http(config.rpcUrl, { timeout: 5000, retryCount: 0 }),
  });

  const chainId = await client.getChainId();
  if (chainId !== config.chainId) {
    throw new Error("Wrong network");
  }

  const latestBlock = await client.getBlockNumber({ cacheTime: 0 });
  const [payer, beneficiary, agreedAmount, stateCode] = await client.readContract({
    address: config.escrowAddress,
    abi: ESCROW_ABI,
    functionName: "snapshot",
    blockNumber: latestBlock,
  });

  const escrowState = ESCROW_STATE_LABELS[stateCode];
  if (!escrowState) {
    throw new Error("Unknown escrow state");
  }

  const [clientBalance, escrowBalance, beneficiaryBalance] = await Promise.all([
    client.getBalance({ address: payer, blockNumber: latestBlock }),
    client.getBalance({ address: config.escrowAddress, blockNumber: latestBlock }),
    client.getBalance({ address: beneficiary, blockNumber: latestBlock }),
  ]);

  const blockNumbers: bigint[] = [];
  const count = Math.max(1, Math.min(limit, 25));
  for (let i = 0; i < count; i += 1) {
    const num = latestBlock - BigInt(i);
    if (num < 0n) {
      break;
    }
    blockNumbers.push(num);
  }

  const rawBlocks = await Promise.all(
    blockNumbers.map((blockNumber) =>
      client.getBlock({ blockNumber, includeTransactions: true })
    )
  );

  const blocks: ExplorerBlock[] = await Promise.all(
    rawBlocks.map(async (block) => {
      const transactions: ExplorerTx[] = await Promise.all(
        block.transactions.map(async (tx) => {
          const receipt = await client.getTransactionReceipt({ hash: tx.hash });
          const gasPrice = receipt.effectiveGasPrice ?? 0n;
          const feeWei = receipt.gasUsed * gasPrice;

          return {
            hash: tx.hash,
            blockNumber: (block.number ?? 0n).toString(),
            from: tx.from,
            to: tx.to ?? null,
            contractAddress: receipt.contractAddress ?? null,
            action: classifyTxAction(
              tx.to ?? null,
              tx.input,
              receipt.contractAddress ?? null
            ),
            valueWei: tx.value.toString(),
            gasUsed: receipt.gasUsed.toString(),
            effectiveGasPriceWei: gasPrice.toString(),
            feeWei: feeWei.toString(),
            status: receipt.status,
          };
        })
      );

      return {
        number: (block.number ?? 0n).toString(),
        hash: block.hash ?? "0x",
        parentHash: block.parentHash,
        timestamp: block.timestamp.toString(),
        gasUsed: block.gasUsed.toString(),
        transactions,
      };
    })
  );

  return {
    chainId,
    latestBlock: latestBlock.toString(),
    escrowState,
    agreedAmountWei: agreedAmount.toString(),
    balances: {
      client: { address: payer, balanceWei: clientBalance.toString() },
      escrow: { address: config.escrowAddress, balanceWei: escrowBalance.toString() },
      beneficiary: { address: beneficiary, balanceWei: beneficiaryBalance.toString() },
    },
    blocks,
  };
}

export async function simulateBoundaryCall(
  input: BoundarySimulationInput
): Promise<BoundarySimulationResult> {
  const config = getBlockchainConfig();
  if (config.chainId !== 31337) {
    throw new Error("Only the local Anvil chain is supported");
  }

  const client = createPublicClient({
    transport: http(config.rpcUrl, { timeout: 5000, retryCount: 0 }),
  });

  const chainId = await client.getChainId();
  if (chainId !== config.chainId) {
    throw new Error("Wrong network");
  }

  const block = await client.getBlockNumber({ cacheTime: 0 });
  const [payer, beneficiary, agreedAmount, stateCode] = await client.readContract({
    address: config.escrowAddress,
    abi: ESCROW_ABI,
    functionName: "snapshot",
    blockNumber: block,
  });

  const state = ESCROW_STATE_LABELS[stateCode];
  if (!state) {
    throw new Error("Unknown escrow state");
  }

  const callerAddress: Address = input.caller === "client" ? payer : beneficiary;
  const value = input.action === "fund" ? BigInt(input.amountWei ?? "0") : 0n;

  try {
    if (input.action === "fund") {
      await client.simulateContract({
        address: config.escrowAddress,
        abi: ESCROW_ABI,
        functionName: "fund",
        account: callerAddress,
        value,
        blockNumber: block,
      });
    } else {
      await client.simulateContract({
        address: config.escrowAddress,
        abi: ESCROW_ABI,
        functionName: "release",
        account: callerAddress,
        blockNumber: block,
      });
    }

    return {
      ok: true,
      block: block.toString(),
      state,
      agreedAmountWei: agreedAmount.toString(),
      callerAddress,
      action: input.action,
      amountWei: value.toString(),
      message: "Simulation succeeded: the contract would accept this call.",
    };
  } catch (error) {
    const reason = extractRevertReason(error);
    return {
      ok: false,
      block: block.toString(),
      state,
      agreedAmountWei: agreedAmount.toString(),
      callerAddress,
      action: input.action,
      amountWei: value.toString(),
      message: "Contract rejected the call. Escrow state and balance remain unchanged.",
      reason,
    };
  }
}
