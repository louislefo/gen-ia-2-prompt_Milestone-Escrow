import type { Address, Hash } from "viem";

export interface WalletActionResult {
  hash: Hash;
  blockNumber: bigint;
  status: "success" | "reverted";
}

// TODO (Pair B - Dev 4): Implement MetaMask integration using viem:
// - createWalletClient({ transport: custom(window.ethereum) })
// - requestAddresses() on Connect
// - verify chain ID is 31337 before any write
// - fundEscrow: writeContract with exact value (parseEther("0.01") or BigInt(amountWei))
// - releaseEscrow: writeContract with no ETH value
// - waitForTransactionReceipt using a public client and return receipt.blockNumber
// - handle user rejection (error code 4001) cleanly so the UI shows "Fund cancelled" or "Release cancelled"

export async function connectWallet(): Promise<Address> {
  throw new Error("connectWallet is not implemented yet");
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
