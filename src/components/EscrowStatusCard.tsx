"use client";

import type { EscrowSnapshotResponse } from "@/lib/blockchain/client";

interface EscrowStatusCardProps {
  escrow: EscrowSnapshotResponse | null;
}

// TODO (Pair B - Dev 3): Display client, beneficiary, amount in test ETH, state badge, chain ID, and block number.
export function EscrowStatusCard({ escrow }: EscrowStatusCardProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold">Milestone Escrow Status</h2>
      {escrow ? (
        <p className="mt-2 text-sm text-slate-700">
          State: {escrow.state} | Chain {escrow.chainId} | Block {escrow.block}
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate-500">
          No escrow data loaded yet. Pair B will implement the full status card.
        </p>
      )}
    </section>
  );
}
