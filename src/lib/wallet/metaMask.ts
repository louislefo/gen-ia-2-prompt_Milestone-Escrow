import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  isAddressEqual,
  type Address,
  type EIP1193Provider,
  type Hash,
} from "viem";
import { foundry } from "viem/chains";
import { ESCROW_ABI } from "../../../contracts/abi";

export interface WalletActionResult {
  hash: Hash;
  blockNumber: bigint;
  status: "success" | "reverted";
}

export const WRONG_NETWORK_MESSAGE =
  "Wrong network detected. Switch MetaMask to Local Anvil (Chain ID 31337).";

export function getMetaMaskProvider(): EIP1193Provider {
  const provider = typeof window === "undefined"
    ? undefined
    : (window as Window & { ethereum?: EIP1193Provider }).ethereum;

  if (!provider) {
    throw new Error("Install or enable MetaMask to connect your Anvil test wallet.");
  }
  return provider;
}

export function getMetaMaskClient() {
  return createWalletClient({ chain: foundry, transport: custom(getMetaMaskProvider()) });
}

export async function connectWallet(): Promise<Address> {
  const [account] = await getMetaMaskClient().requestAddresses();
  if (!account) {
    throw new Error("Select an account in MetaMask to continue.");
  }
  return account;
}

export async function getWalletChainId(): Promise<number> {
  return getMetaMaskClient().getChainId();
}

export async function assertLocalAnvil(wallet: ReturnType<typeof getMetaMaskClient>) {
  if (await wallet.getChainId() !== foundry.id) {
    throw new Error(WRONG_NETWORK_MESSAGE);
  }
}

export function isWalletCancellation(error: unknown): boolean {
  while (typeof error === "object" && error !== null) {
    if ("code" in error && error.code === 4001) {
      return true;
    }
    if (!("cause" in error) || error.cause === error) {
      break;
    }
    error = error.cause;
  }
  return false;
}

type OnSubmitted = (hash: Hash) => void;

async function sendEscrowAction(
  account: Address,
  address: Address,
  action: { functionName: "fund"; value: bigint } | { functionName: "release" },
  onSubmitted?: OnSubmitted
): Promise<WalletActionResult> {
  const wallet = getMetaMaskClient();
  await assertLocalAnvil(wallet);

  const [selectedAccount] = await wallet.getAddresses();
  if (!selectedAccount || !isAddressEqual(selectedAccount, account)) {
    throw new Error("The MetaMask account changed. Select the client account and try again.");
  }

  const contract = { account, address, abi: ESCROW_ABI };
  const hash = action.functionName === "fund"
    ? await wallet.writeContract({ ...contract, functionName: "fund", value: action.value })
    : await wallet.writeContract({ ...contract, functionName: "release" });
  onSubmitted?.(hash);

  const localClient = createPublicClient({ chain: foundry, transport: http() });
  let replacementChangedCall = false;
  const receipt = await localClient.waitForTransactionReceipt({
    hash,
    onReplaced({ reason }) {
      replacementChangedCall = reason !== "repriced";
    },
  });
  if (replacementChangedCall) {
    throw new Error("The submitted escrow transaction was replaced by a different transaction.");
  }
  return {
    hash: receipt.transactionHash,
    blockNumber: receipt.blockNumber,
    status: receipt.status,
  };
}

export function fundEscrow(
  account: Address,
  escrowAddress: Address,
  amountWei: bigint | string,
  onSubmitted?: OnSubmitted
): Promise<WalletActionResult> {
  return sendEscrowAction(account, escrowAddress, {
    functionName: "fund",
    value: BigInt(amountWei),
  }, onSubmitted);
}

export function releaseEscrow(
  account: Address,
  escrowAddress: Address,
  onSubmitted?: OnSubmitted
): Promise<WalletActionResult> {
  return sendEscrowAction(account, escrowAddress, { functionName: "release" }, onSubmitted);
}
