import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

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

export class HistoryValidationError extends Error {}
export class HistoryConflictError extends Error {}

function isUint256String(value: unknown): value is string {
  return typeof value === "string" && /^(0|[1-9][0-9]{0,77})$/.test(value)
    && BigInt(value) <= (1n << 256n) - 1n;
}

export function validateTxHistory(value: unknown): NewTxHistoryEntry {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new HistoryValidationError("Expected a JSON object");
  }
  const { action, txHash, blockNumber, status, signer, amountWei } = value as Record<string, unknown>;
  if (action !== "fund" && action !== "release") {
    throw new HistoryValidationError("Action must be fund or release");
  }
  if (typeof txHash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(txHash)) {
    throw new HistoryValidationError("Invalid transaction hash");
  }
  if (!isUint256String(blockNumber)) {
    throw new HistoryValidationError("Block number must be a decimal integer string");
  }
  if (status !== "success" && status !== "reverted") {
    throw new HistoryValidationError("Status must be success or reverted");
  }
  if (typeof signer !== "string" || !/^0x[0-9a-fA-F]{40}$/.test(signer)) {
    throw new HistoryValidationError("Invalid signer address");
  }
  if (!isUint256String(amountWei)) {
    throw new HistoryValidationError("Amount in wei must be a decimal integer string");
  }
  return { action, txHash: txHash.toLowerCase(), blockNumber, status, signer, amountWei };
}

const selectColumns = `id, action, tx_hash AS txHash, block_number AS blockNumber,
  status, signer, amount_wei AS amountWei, created_at AS createdAt`;

function withDatabase<T>(operation: (db: DatabaseSync) => T): T {
  const path = resolve(process.env.SQLITE_PATH || "./data/escrow.db");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS tx_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL CHECK (action IN ('fund', 'release')),
        tx_hash TEXT NOT NULL UNIQUE,
        block_number TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('success', 'reverted')),
        signer TEXT NOT NULL,
        amount_wei TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    return operation(db);
  } finally {
    db.close();
  }
}

export function listTxHistory(): TxHistoryEntry[] {
  return withDatabase((db) => db.prepare(
    `SELECT ${selectColumns} FROM tx_history ORDER BY id DESC`
  ).all() as unknown as TxHistoryEntry[]);
}

export function insertTxHistory(entry: NewTxHistoryEntry): TxHistoryEntry {
  const tx = validateTxHistory(entry);
  return withDatabase((db) => {
    // A repeated request for the same receipt is safe to retry.
    db.prepare(`INSERT INTO tx_history
      (action, tx_hash, block_number, status, signer, amount_wei, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(tx_hash) DO NOTHING`
    ).run(tx.action, tx.txHash, tx.blockNumber, tx.status, tx.signer, tx.amountWei, new Date().toISOString());

    const saved = db.prepare(`SELECT ${selectColumns} FROM tx_history WHERE tx_hash = ?`)
      .get(tx.txHash) as unknown as TxHistoryEntry | undefined;
    if (!saved) throw new Error("Transaction history insert failed");
    if (saved.action !== tx.action || saved.blockNumber !== tx.blockNumber
        || saved.status !== tx.status || saved.signer.toLowerCase() !== tx.signer.toLowerCase()
        || saved.amountWei !== tx.amountWei) {
      throw new HistoryConflictError("Transaction hash already exists with different data");
    }
    return saved;
  });
}
