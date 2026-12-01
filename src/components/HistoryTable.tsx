"use client";

import { useState } from "react";
import type { TxHistoryEntry } from "@/lib/db/sqlite";
import { formatWeiAsEthValue, shortenHex } from "./uiFormat";

interface HistoryTableProps {
  items: TxHistoryEntry[];
  loading?: boolean;
  // Message shown when GET /api/history failed. The table keeps the last loaded rows.
  error?: string | null;
}

const ACTION_LABELS: Record<TxHistoryEntry["action"], string> = {
  fund: "Fund",
  release: "Release",
};

const STATUS: Record<TxHistoryEntry["status"], { label: string; color: string }> = {
  success: { label: "Success", color: "#0B7A53" },
  reverted: { label: "Reverted", color: "#B42318" },
};

// SQLite CURRENT_TIMESTAMP is stored in UTC as "YYYY-MM-DD HH:MM:SS" without a time zone.
function parseTimestamp(createdAt: string): Date | null {
  const isoValue = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(createdAt)
    ? `${createdAt.replace(" ", "T")}Z`
    : createdAt;
  const date = new Date(isoValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTime(createdAt: string): string {
  const date = parseTimestamp(createdAt);
  if (!date) {
    return createdAt;
  }
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function CopyHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title="Copy the full transaction hash"
      className="group inline-flex items-baseline gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2447C9]"
    >
      <span className="font-[family-name:var(--font-mono)] text-[13px] text-[#0F1B2D]">{shortenHex(hash, 10, 6)}</span>
      <span className="text-[12px] text-[#9AA3AF] group-hover:text-[#0F1B2D]" aria-live="polite">
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

export function HistoryTable({ items, loading = false, error = null }: HistoryTableProps) {
  return (
    <section aria-labelledby="history-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="history-heading" className="text-[20px] font-medium tracking-tight text-[#0F1B2D]">
          Receipts
        </h2>
        <span className="text-[13px] text-[#5D6878]">
          {loading ? "Loading..." : `${items.length} saved in local SQLite`}
        </span>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md bg-[#FBECEC] px-4 py-3 text-[14px] text-[#8A1F1F]">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="mt-4 border-t border-[#0F1B2D] pt-4 text-[15px] text-[#5D6878]">
          No receipts yet. A receipt is saved here once a Fund or Release transaction is included in a block.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-t border-[#0F1B2D] text-left text-[14px]">
            <thead>
              <tr className="text-[13px] text-[#5D6878]">
                <th scope="col" className="py-3 pr-6 font-normal">Action</th>
                <th scope="col" className="py-3 pr-6 font-normal">Status</th>
                <th scope="col" className="py-3 pr-6 font-normal">Transaction</th>
                <th scope="col" className="py-3 pr-6 text-right font-normal">Block</th>
                <th scope="col" className="py-3 pr-6 text-right font-normal">Amount</th>
                <th scope="col" className="py-3 text-right font-normal">Time</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-[#E4E7EB] text-[#0F1B2D]">
                  <td className="py-3.5 pr-6 font-medium">{ACTION_LABELS[item.action]}</td>
                  <td className="py-3.5 pr-6">
                    <span className="inline-flex items-center gap-2" style={{ color: STATUS[item.status].color }}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      {STATUS[item.status].label}
                    </span>
                  </td>
                  <td className="py-3.5 pr-6">
                    <CopyHash hash={item.txHash} />
                  </td>
                  <td className="py-3.5 pr-6 text-right [font-variant-numeric:tabular-nums]">{item.blockNumber}</td>
                  <td className="py-3.5 pr-6 text-right">
                    {formatWeiAsEthValue(item.amountWei)} <span className="text-[#5D6878]">ETH</span>
                  </td>
                  <td className="py-3.5 text-right text-[#5D6878]">{formatTime(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
