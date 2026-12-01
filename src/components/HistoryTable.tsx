"use client";

import type { TxHistoryEntry } from "@/lib/db/sqlite";

interface HistoryTableProps {
  items: TxHistoryEntry[];
}

// TODO (Pair B - Dev 3): Render confirmed transaction receipts saved in local SQLite.
export function HistoryTable({ items }: HistoryTableProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold">Transaction Receipt History</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">
          No confirmed transactions recorded yet.
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate-700">
          Recorded transactions: {items.length}
        </p>
      )}
    </section>
  );
}
