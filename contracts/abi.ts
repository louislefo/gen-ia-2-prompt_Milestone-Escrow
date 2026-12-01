import { parseAbi } from "viem";

export const ESCROW_ABI = parseAbi([
  "function client() view returns (address)",
  "function beneficiary() view returns (address)",
  "function amount() view returns (uint256)",
  "function state() view returns (uint8)",
  "function snapshot() view returns (address, address, uint256, uint8)",
  "function fund() payable",
  "function release()",
]);

export type EscrowStateName = "Created" | "Funded" | "Released";

export const ESCROW_STATE_LABELS: Record<number, EscrowStateName> = {
  0: "Created",
  1: "Funded",
  2: "Released",
};
