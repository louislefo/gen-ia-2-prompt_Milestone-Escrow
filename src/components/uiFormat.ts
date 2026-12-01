import { formatEther } from "viem";

// Shared display helpers for the Role 4 UI components.

export function shortenHex(value: string, head = 6, tail = 4): string {
  if (value.length <= head + tail + 3) {
    return value;
  }
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

// Converts a wei amount sent by the API as a decimal string into a plain ETH number string.
export function formatWeiAsEthValue(amountWei: string): string {
  try {
    return formatEther(BigInt(amountWei));
  } catch {
    return "?";
  }
}

export function formatWeiAsEth(amountWei: string): string {
  return `${formatWeiAsEthValue(amountWei)} test ETH`;
}

export function sameAddress(a?: string | null, b?: string | null): boolean {
  if (!a || !b) {
    return false;
  }
  return a.toLowerCase() === b.toLowerCase();
}
