"use client";

import { useCallback, useEffect, useState } from "react";
import { parseEther } from "viem";
import { AppHeader } from "@/components/AppHeader";
import { STATE_COLORS } from "@/components/EscrowStatusCard";
import { StatusBanner } from "@/components/StatusBanner";
import { formatWeiAsEthValue, shortenHex } from "@/components/uiFormat";
import type { EscrowSnapshotResponse } from "@/lib/blockchain/client";
import type { BoundarySimulationResult } from "@/lib/blockchain/explorer";
import { grotesk, mono } from "../fonts/fonts";

const OFFLINE_MESSAGE = "Escrow read unavailable. Start Anvil on port 8545 and click Retry.";

const AMOUNT_PRESETS: { label: string; value: string; unit: "wei" | "eth"; note: string }[] = [
  { label: "1 wei", value: "1", unit: "wei", note: "Mandatory Subject 5 boundary check" },
  { label: "0.005 ETH", value: "0.005", unit: "eth", note: "Below agreed amount" },
  { label: "0.01 ETH", value: "0.01", unit: "eth", note: "Exact agreed amount" },
  { label: "0.02 ETH", value: "0.02", unit: "eth", note: "Above agreed amount" },
];

export default function BoundaryLabPage() {
  const [escrow, setEscrow] = useState<EscrowSnapshotResponse | null>(null);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [action, setAction] = useState<"fund" | "release">("fund");
  const [caller, setCaller] = useState<"client" | "beneficiary">("client");
  const [amountInput, setAmountInput] = useState("1");
  const [unit, setUnit] = useState<"wei" | "eth">("wei");
  const [inputError, setInputError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [result, setResult] = useState<BoundarySimulationResult | null>(null);

  const loadEscrow = useCallback(async () => {
    try {
      const response = await fetch("/api/escrow", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(OFFLINE_MESSAGE);
      }
      setEscrow((await response.json()) as EscrowSnapshotResponse);
      setOfflineError(null);
    } catch (err) {
      setEscrow(null);
      setOfflineError(err instanceof Error ? err.message : OFFLINE_MESSAGE);
    }
  }, []);

  useEffect(() => {
    loadEscrow();
  }, [loadEscrow]);

  function toWeiString(): string | null {
    const trimmed = amountInput.trim();
    if (!trimmed) {
      return null;
    }
    try {
      if (unit === "wei") {
        if (!/^(0|[1-9][0-9]{0,77})$/.test(trimmed)) {
          return null;
        }
        return BigInt(trimmed).toString();
      }
      if (!/^\d+(\.\d+)?$/.test(trimmed)) {
        return null;
      }
      return parseEther(trimmed).toString();
    } catch {
      return null;
    }
  }

  async function runSimulation(event: React.FormEvent) {
    event.preventDefault();
    setInputError(null);

    let amountWei: string | undefined;
    if (action === "fund") {
      const parsed = toWeiString();
      if (parsed === null) {
        setInputError("Enter a valid non-negative number.");
        return;
      }
      amountWei = parsed;
    }

    setSimulating(true);
    try {
      const response = await fetch("/api/boundary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, caller, amountWei }),
      });
      const body = await response.json();
      if (!response.ok) {
        setOfflineError(typeof body.error === "string" ? body.error : "Simulation unavailable.");
        setResult(null);
        return;
      }
      setOfflineError(null);
      setResult(body as BoundarySimulationResult);
      loadEscrow();
    } catch {
      setOfflineError(OFFLINE_MESSAGE);
      setResult(null);
    } finally {
      setSimulating(false);
    }
  }

  const nodeStatus = escrow ? "online" : offlineError ? "offline" : "loading";

  return (
    <div
      className={`${grotesk.variable} ${mono.variable} min-h-screen bg-white font-[family-name:var(--font-grotesk)] text-[#0F1B2D] antialiased`}
    >
      <AppHeader chainId={escrow?.chainId ?? 31337} nodeStatus={nodeStatus} />

      <main className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="pt-6 empty:pt-0">
          <StatusBanner
            message={offlineError}
            tone="error"
            onRetry={offlineError ? loadEscrow : undefined}
          />
        </div>

        <section className="border-b border-[#E4E7EB] pt-10 pb-6 sm:pt-12">
          <p className="text-[13px] font-medium text-[#5D6878]">
            Live contract rule verification
          </p>
          <h1 className="mt-1 text-[32px] font-medium tracking-[-0.03em] text-[#0F1B2D]">
            Boundary Lab
          </h1>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#5D6878]">
            Change the funding amount or caller role and simulate the call directly against MilestoneEscrow on Anvil. Simulation never modifies on-chain state or spends gas.
          </p>
        </section>

        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          {/* Left: Simulation Form */}
          <form onSubmit={runSimulation} className="space-y-6 lg:col-span-7">
            <div>
              <p className="text-[13px] font-medium text-[#5D6878]">1. Contract action</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(["fund", "release"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setAction(item)}
                    className={`rounded-md border px-4 py-3 text-left text-[14px] font-medium transition-colors ${
                      action === item
                        ? "border-[#0F1B2D] bg-[#0F1B2D] text-white"
                        : "border-[#E4E7EB] bg-white text-[#0F1B2D] hover:border-[#9AA3AF]"
                    }`}
                  >
                    {item}()
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[13px] font-medium text-[#5D6878]">2. Caller account</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(
                  [
                    { id: "client", label: "Client (Account 0)" },
                    { id: "beneficiary", label: "Beneficiary (Account 1)" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCaller(item.id)}
                    className={`rounded-md border px-4 py-3 text-left text-[14px] font-medium transition-colors ${
                      caller === item.id
                        ? "border-[#0F1B2D] bg-[#0F1B2D] text-white"
                        : "border-[#E4E7EB] bg-white text-[#0F1B2D] hover:border-[#9AA3AF]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {action === "fund" && (
              <div>
                <p className="text-[13px] font-medium text-[#5D6878]">
                  3. Custom funding amount
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    aria-label="Custom funding amount"
                    className="w-full rounded-md border border-[#C5CBD3] px-3.5 py-2.5 font-[family-name:var(--font-mono)] text-[14px] text-[#0F1B2D] focus:border-[#0F1B2D] focus:outline-none"
                  />
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as "wei" | "eth")}
                    aria-label="Amount unit"
                    className="rounded-md border border-[#C5CBD3] bg-white px-3 py-2.5 text-[14px] font-medium text-[#0F1B2D] focus:border-[#0F1B2D] focus:outline-none"
                  >
                    <option value="wei">wei</option>
                    <option value="eth">ETH</option>
                  </select>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {AMOUNT_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setAmountInput(preset.value);
                        setUnit(preset.unit);
                        setInputError(null);
                      }}
                      title={preset.note}
                      className="rounded-md border border-[#E4E7EB] bg-[#F5F6F8] px-3 py-1.5 text-[12px] font-medium text-[#0F1B2D] hover:border-[#9AA3AF]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {inputError && (
                  <p className="mt-2 text-[13px] text-[#B42318]">{inputError}</p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={simulating || !escrow}
              className="w-full rounded-md bg-[#0F1B2D] py-3 text-[15px] font-medium text-white hover:bg-[#22324A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2447C9] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {simulating ? "Simulating on Anvil..." : `Simulate ${action}() on Anvil`}
            </button>
          </form>

          {/* Right: Live Result & Current State */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-lg bg-[#F5F6F8] p-6">
              <h2 className="text-[16px] font-medium text-[#0F1B2D]">Simulation verdict</h2>
              {!result ? (
                <p className="mt-3 text-[14px] leading-relaxed text-[#5D6878]">
                  Choose an action, caller, and amount, then run a simulation to inspect the exact Solidity contract verdict.
                </p>
              ) : (
                <div
                  className={`mt-4 rounded-md border p-4 text-[14px] ${
                    result.ok
                      ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                      : "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                  }`}
                >
                  <p className="font-semibold">
                    {result.ok ? "Would succeed on-chain" : "Reverted on-chain"}
                  </p>
                  {result.reason && (
                    <p className="mt-2 font-[family-name:var(--font-mono)] text-[13px]">
                      Reason: &quot;{result.reason}&quot;
                    </p>
                  )}
                  <p className="mt-2 text-[13px]">{result.message}</p>
                  <p className="mt-3 font-[family-name:var(--font-mono)] text-[12px] opacity-80">
                    Block #{result.block} | Caller {shortenHex(result.callerAddress, 8, 6)} |{" "}
                    {result.action === "fund" ? `${result.amountWei} wei` : "0 wei"}
                  </p>
                </div>
              )}
            </div>

            {escrow && (
              <div className="rounded-lg border border-[#E4E7EB] p-6">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[14px] font-medium text-[#5D6878]">
                    Current on-chain state
                  </h2>
                  <span
                    className="text-[13px] font-medium"
                    style={{ color: STATE_COLORS[escrow.state] }}
                  >
                    {escrow.state}
                  </span>
                </div>
                <dl className="mt-4 space-y-2 border-t border-[#E4E7EB] pt-3 text-[13px]">
                  <div className="flex justify-between">
                    <dt className="text-[#5D6878]">Agreed amount</dt>
                    <dd className="tabular-nums text-[#0F1B2D]">
                      {formatWeiAsEthValue(escrow.amountWei)} test ETH
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5D6878]">Contract balance</dt>
                    <dd className="tabular-nums text-[#0F1B2D]">
                      {formatWeiAsEthValue(escrow.escrowBalanceWei)} test ETH
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5D6878]">Snapshot block</dt>
                    <dd className="tabular-nums text-[#0F1B2D]">#{escrow.block}</dd>
                  </div>
                </dl>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
