export interface TxHistoryEntry {
  id: number;
  action: "fund" | "release";
  txHash: string;
  blockNumber: string;
  status: "success" | "reverted";
  signer: string;
  amountWei: string;
  createdAt: string;
}

export type NewTxHistoryEntry = Omit<TxHistoryEntry, "id" | "createdAt">;

// TODO (Pair A - Dev 2): Implement SQLite persistence using Node.js 24 built-in "node:sqlite" (DatabaseSync).
// Store database at process.env.SQLITE_PATH || "./data/escrow.db".
// Create the ./data directory automatically with fs.mkdirSync(..., { recursive: true }).
export function listTxHistory(): TxHistoryEntry[] {
  return [];
}

export function insertTxHistory(_entry: NewTxHistoryEntry): TxHistoryEntry {
  throw new Error("insertTxHistory is not implemented yet");
}
