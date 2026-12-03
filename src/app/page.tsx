"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Address } from "viem";
import { AppHeader } from "@/components/AppHeader";
import { EscrowStatusCard } from "@/components/EscrowStatusCard";
import { WalletControls } from "@/components/WalletControls";
import { StatusBanner, type BannerTone } from "@/components/StatusBanner";
import { HistoryTable } from "@/components/HistoryTable";
import type { EscrowSnapshotResponse } from "@/lib/blockchain/client";
import type { NewTxHistoryEntry, TxHistoryEntry } from "@/lib/db/sqlite";
import { getMetaMaskProvider, type WalletActionResult } from "@/lib/wallet/metaMask";
import { grotesk, mono } from "./fonts/fonts";

const EXPECTED_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 31337);
const OFFLINE_MESSAGE = "Escrow read unavailable. Start Anvil on port 8545 and click Retry.";

interface Banner {
  tone: BannerTone;
  message: string;
  txHash?: string;
  retry?: "escrow" | "history";
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: unknown };
    return typeof body.error === "string" ? body.error : fallback;
  } catch {
    return fallback;
  }
}

// Reads the escrow snapshot from the backend. When a block is given, the API reads at that block.
async function fetchEscrow(block?: bigint): Promise<EscrowSnapshotResponse> {
  const url = block === undefined ? "/api/escrow" : `/api/escrow?block=${block.toString()}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    const message = response.status === 503
      ? OFFLINE_MESSAGE
      : await readErrorMessage(response, "Escrow read failed.");
    throw new Error(message);
  }
  return (await response.json()) as EscrowSnapshotResponse;
}

async function fetchHistory(): Promise<TxHistoryEntry[]> {
  const response = await fetch("/api/history", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Receipt history unavailable."));
  }
  const body = (await response.json()) as { items?: TxHistoryEntry[] };
  return body.items ?? [];
}

async function saveReceipt(entry: NewTxHistoryEntry): Promise<void> {
  const response = await fetch("/api/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Receipt could not be saved."));
  }
}

// Follows the account selected in MetaMask without opening a connection prompt.
// Used only to tag "You" in the status card; WalletControls owns the connection flow.
function useObservedAccount(): Address | null {
  const [account, setAccount] = useState<Address | null>(null);

  useEffect(() => {
    let provider;
    try {
      provider = getMetaMaskProvider();
    } catch {
      return;
    }
    const update = (accounts: readonly Address[]) => setAccount(accounts[0] ?? null);
    provider
      .request({ method: "eth_accounts" })
      .then((accounts) => update(accounts as Address[]))
      .catch(() => setAccount(null));
    provider.on("accountsChanged", update);
    return () => provider.removeListener("accountsChanged", update);
  }, []);

  return account;
}

export default function HomePage() {
  const [escrow, setEscrow] = useState<EscrowSnapshotResponse | null>(null);
  const [escrowLoading, setEscrowLoading] = useState(true);
  const [history, setHistory] = useState<TxHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const connectedAccount = useObservedAccount();

  // Only the most recent escrow request may update the screen, so a slow older read
  // can never overwrite a newer snapshot taken at a receipt block.
  const escrowRequestId = useRef(0);

  const loadEscrow = useCallback(async (block?: bigint): Promise<EscrowSnapshotResponse> => {
    const requestId = ++escrowRequestId.current;
    setEscrowLoading(true);
    try {
      const snapshot = await fetchEscrow(block);
      if (requestId === escrowRequestId.current) {
        setEscrow(snapshot);
        setBanner((current) => (current?.retry === "escrow" ? null : current));
      }
      return snapshot;
    } catch (error) {
      if (requestId === escrowRequestId.current) {
        // Clear stale data so no action button is offered on an unverified state.
        setEscrow(null);
        setBanner({
          tone: "error",
          message: error instanceof Error ? error.message : OFFLINE_MESSAGE,
          retry: "escrow",
        });
      }
      throw error;
    } finally {
      if (requestId === escrowRequestId.current) {
        setEscrowLoading(false);
      }
    }
  }, []);

  const loadHistory = useCallback(async (): Promise<void> => {
    setHistoryLoading(true);
    try {
      setHistory(await fetchHistory());
      setHistoryError(null);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Receipt history unavailable.");
      throw error;
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    loadEscrow().catch(() => undefined);
    loadHistory().catch(() => undefined);
  }, [loadEscrow, loadHistory]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Called by WalletControls once waitForTransactionReceipt has returned.
  // 1. Reread the escrow at receipt.blockNumber. 2. Save the receipt in SQLite. 3. Reload history.
  // Any failure is rethrown so WalletControls can show "Receipt sync failed".
  const handleReceipt = useCallback(
    async (
      action: "fund" | "release",
      receipt: WalletActionResult,
      context: { signer: Address; amountWei: string },
    ) => {
      const label = action === "fund" ? "Fund" : "Release";
      const snapshot = await loadEscrow(receipt.blockNumber);

      await saveReceipt({
        action,
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber.toString(),
        status: receipt.status,
        signer: context.signer,
        amountWei: context.amountWei,
      });
      await loadHistory();

      setBanner(
        receipt.status === "success"
          ? {
              tone: "success",
              message: `${label} confirmed at block #${receipt.blockNumber}. State read at that block: ${snapshot.state}. Receipt saved.`,
              txHash: receipt.hash,
            }
          : {
              tone: "error",
              message: `${label} reverted at block #${receipt.blockNumber}. The escrow state is unchanged (${snapshot.state}).`,
              txHash: receipt.hash,
            },
      );
    },
    [loadEscrow, loadHistory],
  );

  const chainId = escrow?.chainId ?? EXPECTED_CHAIN_ID;
  const nodeStatus = escrow ? "online" : banner?.retry ? "offline" : "loading";

  return (
    <div
      className={`${grotesk.variable} ${mono.variable} min-h-screen bg-white font-[family-name:var(--font-grotesk)] text-[#0F1B2D] antialiased`}
    >
      <AppHeader chainId={chainId} nodeStatus={nodeStatus} />

      <main className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="pt-6 empty:pt-0">
          <StatusBanner
            message={banner?.message ?? null}
            tone={banner?.tone}
            txHash={banner?.txHash}
            onRetry={banner?.retry ? refreshAll : undefined}
            onDismiss={banner?.retry ? undefined : () => setBanner(null)}
          />
        </div>

        <div className="grid gap-12 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <EscrowStatusCard
              escrow={escrow}
              connectedAccount={connectedAccount}
              loading={escrowLoading}
              onRefresh={refreshAll}
            />
          </div>

          <aside className="lg:col-span-5" aria-labelledby="wallet-heading">
            <div className="rounded-lg bg-[#F5F6F8] p-6 sm:p-8 lg:sticky lg:top-8">
              <h2 id="wallet-heading" className="text-[20px] font-medium tracking-tight">
                Your wallet
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[#5D6878]">
                Fund and Release are signed in MetaMask by the client account. Gas is paid separately.
              </p>
              {/* WalletControls belongs to Role 3. These rules only align its look with this page. */}
              <div className="mt-6 [&_button]:w-full [&_button]:rounded-md [&_button]:bg-[#0F1B2D] [&_button]:py-3 [&_button]:text-[15px] [&_button]:font-medium [&_button:hover]:bg-[#22324A] [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-[#2447C9] [&_h2]:hidden [&_p]:rounded-md [&_p]:text-[14px] [&>section]:space-y-4 [&>section]:rounded-none [&>section]:border-0 [&>section]:bg-transparent [&>section]:p-0">
                <WalletControls escrow={escrow} onReceipt={handleReceipt} />
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-20">
          <HistoryTable items={history} loading={historyLoading} error={historyError} />
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E7EB] pt-6 text-[14px] text-[#5D6878]">
          <span>Inspect mined blocks, parent hashes, and live balances on local Anvil.</span>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/explorer"
              className="font-medium text-[#0F1B2D] underline decoration-[#C5CBD3] underline-offset-4 hover:decoration-[#0F1B2D]"
            >
              Open Chain Explorer
            </Link>
            <Link
              href="/lab"
              className="font-medium text-[#0F1B2D] underline decoration-[#C5CBD3] underline-offset-4 hover:decoration-[#0F1B2D]"
            >
              Open Boundary Lab
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
