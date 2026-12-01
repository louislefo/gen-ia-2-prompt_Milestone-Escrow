import { createWalletClient, custom, type Address, type EIP1193Provider, type Hash } from "viem";
import { foundry } from "viem/chains";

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

export async function fundEscrow(
  _account: Address,
  _escrowAddress: Address,
  _amountWei: bigint
): Promise<WalletActionResult> {
  throw new Error("fundEscrow is not implemented yet");
}

export async function releaseEscrow(
  _account: Address,
  _escrowAddress: Address
): Promise<WalletActionResult> {
  throw new Error("releaseEscrow is not implemented yet");
}
