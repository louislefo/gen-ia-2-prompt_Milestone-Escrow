import type { EscrowStateName } from "../../../contracts/abi";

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

// TODO (Pair A - Dev 2): Implement readEscrowState(blockNumber?: bigint) using viem createPublicClient.
// Requirements:
// 1. Verify client.getChainId() matches config.chainId (31337).
// 2. If blockNumber is omitted, call client.getBlockNumber({ cacheTime: 0 }).
// 3. Call client.readContract({ address, abi: ESCROW_ABI, functionName: "snapshot", blockNumber }).
// 4. Call client.getBalance({ address, blockNumber }).
// 5. Return all BigInt values as decimal strings.
export async function readEscrowState(
  _blockNumber?: bigint
): Promise<EscrowSnapshotResponse> {
  throw new Error("readEscrowState is not implemented yet");
}
