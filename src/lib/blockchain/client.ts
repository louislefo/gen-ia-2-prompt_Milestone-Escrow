import { createPublicClient, http } from "viem";
import { ESCROW_ABI, ESCROW_STATE_LABELS, type EscrowStateName } from "../../../contracts/abi";
import { getBlockchainConfig } from "./config";

export interface EscrowSnapshotResponse {
  chainId: number;
  address: string;
  block: string;
  client: string;
  beneficiary: string;
  amountWei: string;
  escrowBalanceWei: string;
  stateCode: number;
  state: EscrowStateName;
}

export async function readEscrowState(
  blockNumber?: bigint
): Promise<EscrowSnapshotResponse> {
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

  // Both RPC reads must refer to the same block, including after a write.
  const block = blockNumber ?? await client.getBlockNumber({ cacheTime: 0 });
  const [snapshot, balance] = await Promise.all([
    client.readContract({
      address: config.escrowAddress,
      abi: ESCROW_ABI,
      functionName: "snapshot",
      blockNumber: block,
    }),
    client.getBalance({ address: config.escrowAddress, blockNumber: block }),
  ]);
  const [payer, beneficiary, amount, stateCode] = snapshot;
  const state = ESCROW_STATE_LABELS[stateCode];
  if (state === undefined) {
    throw new Error("Unknown escrow state");
  }

  // JSON cannot represent BigInt; decimal strings preserve every wei.
  return {
    chainId,
    address: config.escrowAddress,
    block: block.toString(),
    client: payer,
    beneficiary,
    amountWei: amount.toString(),
    escrowBalanceWei: balance.toString(),
    stateCode,
    state,
  };
}
