"use client";

import { useCallback, useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { STATE_COLORS } from "@/components/EscrowStatusCard";
import { StatusBanner } from "@/components/StatusBanner";
import { formatWeiAsEthValue, shortenHex } from "@/components/uiFormat";
import type { ChainExplorerSnapshot, ExplorerTx } from "@/lib/blockchain/explorer";
import { grotesk, mono } from "../fonts/fonts";

const OFFLINE_MESSAGE = "Chain read unavailable. Start Anvil on port 8545 and click Retry.";

function formatUnixTimestamp(seconds: string): string {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value === 0) {
    return "Genesis";
  }
  return new Date(value * 1000).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatBalanceCompact(wei: string): string {
  const eth = formatWeiAsEthValue(wei);
  const [whole, frac] = eth.split(".");
  if (!frac) {
    return whole;
  }
  return `${whole}.${frac.slice(0, 6)}`.replace(/\.?0+$/, "");
}

export default function ChainExplorerPage() {
  const [data, setData] = useState<ChainExplorerSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const loadChain = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/chain", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(OFFLINE_MESSAGE);
      }
      const snapshot = (await response.json()) as ChainExplorerSnapshot;
      setData(snapshot);
      setError(null);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : OFFLINE_MESSAGE);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChain();
  }, [loadChain]);

  async function copyHash(hash: string) {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(hash);
      window.setTimeout(() => setCopiedHash((cur) => (cur === hash ? null : cur)), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  const allTransactions: ExplorerTx[] = data
    ? data.blocks
        .filter((b) => (selectedBlock === null ? true : b.number === selectedBlock))
        .flatMap((b) => b.transactions)
    : [];

  const nodeStatus = data ? "online" : error ? "offline" : "loading";

  return (
    <div
      className={`${grotesk.variable} ${mono.variable} min-h-screen bg-white font-[family-name:var(--font-grotesk)] text-[#0F1B2D] antialiased`}
    >
      <AppHeader chainId={data?.chainId ?? 31337} nodeStatus={nodeStatus} />

      <main className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="pt-6 empty:pt-0">
          <StatusBanner
            message={error}
            tone="error"
            onRetry={error ? loadChain : undefined}
          />
        </div>

        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EB] pt-10 pb-6 sm:pt-12">
          <div>
            <p className="text-[13px] font-medium text-[#5D6878]">Local Anvil ledger</p>
            <h1 className="mt-1 text-[32px] font-medium tracking-[-0.03em] text-[#0F1B2D]">
              Chain Explorer
            </h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#5D6878]">
              Live view of mined blocks linked by parent hash, transaction receipts with gas fees, and the three party balances at the latest block.
            </p>
          </div>

          <button
            type="button"
            onClick={loadChain}
            disabled={loading}
            className="rounded-md bg-[#0F1B2D] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#22324A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2447C9] disabled:cursor-wait disabled:opacity-50"
          >
            {loading ? "Reading chain..." : "Refresh chain"}
          </button>
        </section>

        {data && (
          <>
            {/* Live 3-Party Balance Flow */}
            <section className="mt-10" aria-labelledby="balances-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="balances-heading" className="text-[16px] font-medium text-[#0F1B2D]">
                  Live balances at Block #{data.latestBlock}
                </h2>
                <span
                  className="flex items-center gap-2 text-[13px] font-medium"
                  style={{ color: STATE_COLORS[data.escrowState] }}
                >
                  <span
                    className="h-2 w-2"
                    style={{ backgroundColor: STATE_COLORS[data.escrowState] }}
                    aria-hidden="true"
                  />
                  Escrow state: {data.escrowState}
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {[
                  {
                    role: "1. Client (Payer)",
                    address: data.balances.client.address,
                    balanceWei: data.balances.client.balanceWei,
                    active: data.escrowState === "Created",
                  },
                  {
                    role: "2. Escrow Contract",
                    address: data.balances.escrow.address,
                    balanceWei: data.balances.escrow.balanceWei,
                    active: data.escrowState === "Funded",
                  },
                  {
                    role: "3. Beneficiary (Payee)",
                    address: data.balances.beneficiary.address,
                    balanceWei: data.balances.beneficiary.balanceWei,
                    active: data.escrowState === "Released",
                  },
                ].map((party) => (
                  <div
                    key={party.role}
                    className={`rounded-lg border p-5 ${
                      party.active
                        ? "border-[#0F1B2D] bg-[#F5F6F8]"
                        : "border-[#E4E7EB] bg-white"
                    }`}
                  >
                    <p className="text-[13px] font-medium text-[#5D6878]">{party.role}</p>
                    <p className="mt-2 text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-[#0F1B2D]">
                      {formatBalanceCompact(party.balanceWei)}{" "}
                      <span className="text-[14px] font-normal text-[#5D6878]">ETH</span>
                    </p>
                    <p
                      className="mt-3 truncate font-[family-name:var(--font-mono)] text-[12px] text-[#5D6878]"
                      title={party.address}
                    >
                      {shortenHex(party.address, 10, 8)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Visual Linked Block Chain */}
            <section className="mt-14" aria-labelledby="blocks-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="blocks-heading" className="text-[16px] font-medium text-[#0F1B2D]">
                  Linked blocks (latest {data.blocks.length})
                </h2>
                {selectedBlock !== null && (
                  <button
                    type="button"
                    onClick={() => setSelectedBlock(null)}
                    className="text-[13px] font-medium text-[#0F1B2D] underline decoration-[#C5CBD3] underline-offset-4 hover:decoration-[#0F1B2D]"
                  >
                    Show transactions from all blocks
                  </button>
                )}
              </div>

              <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                {data.blocks.map((block, index) => {
                  const isSelected = selectedBlock === block.number;
                  return (
                    <div key={block.number} className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedBlock((cur) => (cur === block.number ? null : block.number))
                        }
                        className={`w-64 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2447C9] ${
                          isSelected
                            ? "border-[#0F1B2D] bg-[#F5F6F8]"
                            : "border-[#E4E7EB] bg-white hover:border-[#9AA3AF]"
                        }`}
                      >
                        <div className="flex items-baseline justify-between">
                          <span className="text-[15px] font-semibold tabular-nums text-[#0F1B2D]">
                            Block #{block.number}
                          </span>
                          <span className="text-[12px] text-[#5D6878]">
                            {block.transactions.length}{" "}
                            {block.transactions.length === 1 ? "tx" : "txs"}
                          </span>
                        </div>
                        <dl className="mt-3 space-y-1 text-[12px]">
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#5D6878]">Hash</dt>
                            <dd
                              className="font-[family-name:var(--font-mono)] text-[#0F1B2D]"
                              title={block.hash}
                            >
                              {shortenHex(block.hash, 8, 6)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#5D6878]">Parent</dt>
                            <dd
                              className="font-[family-name:var(--font-mono)] text-[#5D6878]"
                              title={block.parentHash}
                            >
                              {shortenHex(block.parentHash, 8, 6)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#5D6878]">Time</dt>
                            <dd className="tabular-nums text-[#5D6878]">
                              {formatUnixTimestamp(block.timestamp)}
                            </dd>
                          </div>
                        </dl>
                      </button>

                      {index < data.blocks.length - 1 && (
                        <span
                          className="font-[family-name:var(--font-mono)] text-[13px] text-[#9AA3AF]"
                          aria-hidden="true"
                        >
                          -&gt;
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Transactions Table */}
            <section className="mt-14" aria-labelledby="txs-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#0F1B2D] pb-3">
                <h2 id="txs-heading" className="text-[16px] font-medium text-[#0F1B2D]">
                  {selectedBlock !== null
                    ? `Transactions in Block #${selectedBlock}`
                    : "Mined transactions"}
                </h2>
                <span className="text-[13px] tabular-nums text-[#5D6878]">
                  {allTransactions.length}{" "}
                  {allTransactions.length === 1 ? "transaction" : "transactions"}
                </span>
              </div>

              {allTransactions.length === 0 ? (
                <p className="py-8 text-[14px] text-[#5D6878]">
                  No transactions in this block. Select another block or submit a Fund or Release action on the Escrow page.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#E4E7EB] text-[#5D6878]">
                        <th className="py-3 pr-4 font-normal">Block</th>
                        <th className="py-3 pr-4 font-normal">Action</th>
                        <th className="py-3 pr-4 font-normal">Status</th>
                        <th className="py-3 pr-4 font-normal">Tx Hash</th>
                        <th className="py-3 pr-4 font-normal">From -&gt; To</th>
                        <th className="py-3 pr-4 text-right font-normal">Value</th>
                        <th className="py-3 pr-4 text-right font-normal">Gas</th>
                        <th className="py-3 text-right font-normal">Fee (ETH)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allTransactions.map((tx) => (
                        <tr key={tx.hash} className="border-b border-[#E4E7EB]">
                          <td className="py-3.5 pr-4 tabular-nums text-[#0F1B2D]">
                            #{tx.blockNumber}
                          </td>
                          <td className="py-3.5 pr-4 font-medium text-[#0F1B2D]">
                            {tx.action}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className="inline-flex items-center gap-1.5 font-medium"
                              style={{
                                color: tx.status === "success" ? "#0B7A53" : "#B42318",
                              }}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{
                                  backgroundColor:
                                    tx.status === "success" ? "#0B7A53" : "#B42318",
                                }}
                                aria-hidden="true"
                              />
                              {tx.status === "success" ? "Success" : "Reverted"}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 font-[family-name:var(--font-mono)] text-[12px]">
                            <span title={tx.hash}>{shortenHex(tx.hash, 8, 6)}</span>
                            <button
                              type="button"
                              onClick={() => copyHash(tx.hash)}
                              className="ml-2 font-[family-name:var(--font-grotesk)] text-[12px] text-[#5D6878] hover:text-[#0F1B2D]"
                            >
                              {copiedHash === tx.hash ? "Copied" : "Copy"}
                            </button>
                          </td>
                          <td className="py-3.5 pr-4 font-[family-name:var(--font-mono)] text-[12px] text-[#5D6878]">
                            {shortenHex(tx.from, 6, 4)} -&gt;{" "}
                            {tx.to
                              ? shortenHex(tx.to, 6, 4)
                              : tx.contractAddress
                                ? `Contract ${shortenHex(tx.contractAddress, 6, 4)}`
                                : "Contract"}
                          </td>
                          <td className="py-3.5 pr-4 text-right tabular-nums text-[#0F1B2D]">
                            {formatWeiAsEthValue(tx.valueWei)} ETH
                          </td>
                          <td className="py-3.5 pr-4 text-right tabular-nums text-[#5D6878]">
                            {Number(tx.gasUsed).toLocaleString("en-US")}
                          </td>
                          <td className="py-3.5 text-right tabular-nums text-[#5D6878]">
                            {formatWeiAsEthValue(tx.feeWei)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
