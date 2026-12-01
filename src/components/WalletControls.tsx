"use client";

import { useEffect, useRef, useState } from "react";
import { formatEther, isAddress, isAddressEqual, type Address, type Hash } from "viem";
import { foundry } from "viem/chains";
import type { EscrowSnapshotResponse } from "@/lib/blockchain/client";
import {
  connectWallet,
  fundEscrow,
  getMetaMaskProvider,
  getWalletChainId,
  isWalletCancellation,
  releaseEscrow,
  WRONG_NETWORK_MESSAGE,
  type WalletActionResult,
} from "@/lib/wallet/metaMask";

type WalletAction = "Fund" | "Release";
type Notice = { tone: "pending" | "warning" | "error" | "success"; message: string };

export interface WalletControlsProps {
  escrow?: EscrowSnapshotResponse | null;
  onReceipt?: (
    action: "fund" | "release",
    receipt: WalletActionResult,
    context: { signer: Address; amountWei: string },
  ) => void | Promise<void>;
}

const noticeStyles = {
  pending: "border-indigo-300 bg-indigo-50 text-indigo-900",
  warning: "border-amber-300 bg-amber-50 text-amber-900",
  error: "border-red-300 bg-red-50 text-red-900",
  success: "border-emerald-300 bg-emerald-50 text-emerald-900",
};

export function WalletControls({ escrow, onReceipt }: WalletControlsProps) {
  const [account, setAccount] = useState<Address>();
  const [chainId, setChainId] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const [submittedSnapshot, setSubmittedSnapshot] = useState<string>();
  const operation = useRef(false);

  useEffect(() => {
    let provider;
    try {
      provider = getMetaMaskProvider();
    } catch {
      return;
    }

    const onAccountsChanged = (accounts: Address[]) => {
      setAccount((previous) => previous ? accounts[0] : undefined);
    };
    const onChainChanged = (chain: string) => setChainId(Number(chain));
    const onDisconnect = () => {
      setAccount(undefined);
      setChainId(undefined);
    };
    provider.on("accountsChanged", onAccountsChanged);
    provider.on("chainChanged", onChainChanged);
    provider.on("disconnect", onDisconnect);
    return () => {
      provider.removeListener("accountsChanged", onAccountsChanged);
      provider.removeListener("chainChanged", onChainChanged);
      provider.removeListener("disconnect", onDisconnect);
    };
  }, []);

  const wrongChain = account !== undefined && chainId !== foundry.id;
  const isClient = account && escrow && isAddress(escrow.client) &&
    isAddressEqual(account, escrow.client);
  const isBeneficiary = account && escrow && isAddress(escrow.beneficiary) &&
    isAddressEqual(account, escrow.beneficiary);
  const action: WalletAction | undefined = escrow?.state === "Created" ? "Fund" : escrow?.state === "Funded" ? "Release" : undefined;
  const snapshotKey = escrow && [escrow.address.toLowerCase(), escrow.state].join("/");
  const amountLabel = escrow && formatEther(BigInt(escrow.amountWei));
  const canAct = isClient && !wrongChain && escrow.chainId === foundry.id &&
    isAddress(escrow.address) && action && snapshotKey !== submittedSnapshot;

  async function connect() {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    setNotice(undefined);
    try {
      const connected = await connectWallet();
      setChainId(await getWalletChainId());
      setAccount(connected);
    } catch (error) {
      setNotice(isWalletCancellation(error)
        ? { tone: "warning", message: "Connection cancelled. You can try again." }
        : { tone: "error", message: error instanceof Error ? error.message : "Could not connect to MetaMask." });
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }

  async function submit() {
    if (operation.current || !canAct || !account || !escrow || !isAddress(escrow.address)) return;
    operation.current = true;
    setBusy(true);
    setNotice({ tone: "pending", message: "Confirm the transaction in MetaMask." });
    let submittedHash: Hash | undefined;

    function onSubmitted(hash: Hash) {
      submittedHash = hash;
      setSubmittedSnapshot(snapshotKey ?? undefined);
      setNotice({ tone: "pending", message: `Pending. Transaction ${hash}` });
    }

    try {
      const receipt = action === "Fund"
        ? await fundEscrow(account, escrow.address, escrow.amountWei, onSubmitted)
        : await releaseEscrow(account, escrow.address, onSubmitted);

      if (receipt.status === "reverted") setSubmittedSnapshot(undefined);
      try {
        await onReceipt?.(action === "Fund" ? "fund" : "release", receipt, {
          signer: account,
          amountWei: escrow.amountWei,
        });
      } catch {
        setNotice({ tone: "error", message: `${action} ${receipt.status === "success" ? "confirmed" : "reverted"} at block ${receipt.blockNumber}. Receipt sync failed. Refresh the escrow state. Transaction ${receipt.hash}` });
        return;
      }
      setNotice(receipt.status === "success"
        ? { tone: "success", message: `${action} confirmed at block ${receipt.blockNumber}.` }
        : { tone: "error", message: `${action} reverted. Refresh the escrow state before retrying.` });
    } catch (error) {
      if (submittedHash) {
        setNotice({ tone: "error", message: `Confirmation unavailable. Check transaction ${submittedHash} before retrying.` });
      } else if (isWalletCancellation(error)) {
        setNotice({ tone: "warning", message: `${action} cancelled. No transaction was submitted. You can try again.` });
      } else {
        const message = error instanceof Error && error.message === WRONG_NETWORK_MESSAGE
          ? WRONG_NETWORK_MESSAGE
          : `${action} could not be submitted. Check MetaMask and the local Anvil node, then try again.`;
        setNotice({ tone: "error", message });
      }
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold">Wallet Actions</h2>
      {account ? (
        <p className="break-all text-sm text-slate-600">
          {escrow && <span className="font-medium">{isClient ? "Client" : isBeneficiary ? "Beneficiary (read-only)" : "Observer (read-only)"} · </span>}
          {account}
        </p>
      ) : (
        <button type="button" onClick={connect} disabled={busy}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          Connect MetaMask
        </button>
      )}
      {wrongChain && <p role="alert" className="rounded-md border p-3 text-sm text-red-900 border-red-300 bg-red-50">{WRONG_NETWORK_MESSAGE}</p>}
      {canAct && (
        <button type="button" onClick={submit} disabled={busy}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {action} {amountLabel} test ETH
        </button>
      )}
      {escrow?.state === "Released" && <p className="text-sm text-slate-600">Milestone completed.</p>}
      {notice && (
        <p role="status" className={`break-all rounded-md border p-3 text-sm ${noticeStyles[notice.tone]}`}>
          {notice.message}
        </p>
      )}
    </section>
  );
}
