"use client";

import type { EscrowStateName } from "../../contracts/abi";
import type { EscrowSnapshotResponse } from "@/lib/blockchain/client";
import { formatWeiAsEthValue, sameAddress, shortenHex } from "./uiFormat";

interface EscrowStatusCardProps {
  escrow: EscrowSnapshotResponse | null;
  // Address currently selected in MetaMask, used only to mark "you" next to a party.
  connectedAccount?: string | null;
  loading?: boolean;
  onRefresh?: () => void;
}

// Each state says who holds the milestone payment.
const STEPS: { state: EscrowStateName; holder: string }[] = [
  { state: "Created", holder: "With the client" },
  { state: "Funded", holder: "Locked in escrow" },
  { state: "Released", holder: "Paid to beneficiary" },
];

// State colors: amber, blue and emerald from docs/SCENARIOS_AND_UI.md, in darker print shades.
export const STATE_COLORS: Record<EscrowStateName, string> = {
  Created: "#B26A00",
  Funded: "#2447C9",
  Released: "#0B7A53",
};

const STATE_NOTES: Record<EscrowStateName, string> = {
  Created: "Not deposited yet. The client funds the exact agreed amount.",
  Funded: "Held by the contract until the client accepts the work and releases it.",
  Released: "Paid out. The contract accepts no further action.",
};

function Progress({ state }: { state: EscrowStateName }) {
  const current = STEPS.findIndex((step) => step.state === state);
  const color = STATE_COLORS[state];

  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Escrow progress">
      {STEPS.map((step, index) => {
        const reached = index <= current;
        return (
          <li key={step.state} aria-current={index === current ? "step" : undefined}>
            <span
              className="block h-[3px] transition-colors duration-500 motion-reduce:transition-none"
              style={{ backgroundColor: reached ? color : "#E4E7EB" }}
              aria-hidden="true"
            />
            <span className={`mt-3 block text-[14px] font-medium ${reached ? "text-[#0F1B2D]" : "text-[#9AA3AF]"}`}>
              <span>{index + 1}.</span> {step.state}
            </span>
            <span className={`block text-[13px] ${reached ? "text-[#5D6878]" : "text-[#9AA3AF]"}`}>{step.holder}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] items-baseline gap-4 border-t border-[#E4E7EB] py-3 text-[14px]">
      <dt className="text-[#5D6878]">{label}</dt>
      <dd className="min-w-0 text-[#0F1B2D]">{children}</dd>
    </div>
  );
}

function Address({ value, you }: { value: string; you?: boolean }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="truncate font-[family-name:var(--font-mono)] text-[13px]" title={value}>
        {shortenHex(value, 8, 6)}
      </span>
      {you && <span className="text-[13px] text-[#5D6878]">(you)</span>}
    </span>
  );
}

export function EscrowStatusCard({ escrow, connectedAccount, loading = false, onRefresh }: EscrowStatusCardProps) {
  const refresh = onRefresh && (
    <button
      type="button"
      onClick={onRefresh}
      disabled={loading}
      className="text-[14px] font-medium text-[#0F1B2D] underline decoration-[#C5CBD3] decoration-1 underline-offset-4 hover:decoration-[#0F1B2D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2447C9] disabled:cursor-wait disabled:text-[#9AA3AF] disabled:no-underline"
    >
      {loading ? "Reading the node..." : "Refresh"}
    </button>
  );

  if (!escrow) {
    return (
      <section aria-labelledby="escrow-heading">
        <h2 id="escrow-heading" className="text-[14px] font-medium text-[#5D6878]">
          Escrow state
        </h2>
        <p className="mt-4 text-[44px] font-medium leading-none tracking-[-0.03em] text-[#C5CBD3]">
          {loading ? "Reading..." : "Unavailable"}
        </p>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#5D6878]">
          {loading
            ? "Waiting for the local Anvil node."
            : "The contract could not be read, so no action is offered until it can be."}
        </p>
        {!loading && <div className="mt-6">{refresh}</div>}
      </section>
    );
  }

  const color = STATE_COLORS[escrow.state];

  return (
    <section aria-labelledby="escrow-heading">
      <h2 id="escrow-heading" className="flex items-center gap-2 text-[14px] font-medium" style={{ color }}>
        <span className="h-2 w-2" style={{ backgroundColor: color }} aria-hidden="true" />
        {escrow.state}
      </h2>

      <p className="mt-3 flex items-baseline gap-3 text-[#0F1B2D]">
        <span className="text-[clamp(4.5rem,11vw,7.5rem)] font-medium leading-[0.9] tracking-[-0.045em]">
          {formatWeiAsEthValue(escrow.amountWei)}
        </span>
        <span className="text-[22px] font-medium tracking-tight text-[#5D6878]">test ETH</span>
      </p>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#5D6878]">{STATE_NOTES[escrow.state]}</p>

      <div className="mt-10">
        <Progress state={escrow.state} />
      </div>

      <dl className="mt-10 border-b border-[#E4E7EB]">
        <Row label="Client">
          <Address value={escrow.client} you={sameAddress(connectedAccount, escrow.client)} />
        </Row>
        <Row label="Beneficiary">
          <Address value={escrow.beneficiary} you={sameAddress(connectedAccount, escrow.beneficiary)} />
        </Row>
        <Row label="Contract">
          <Address value={escrow.address} />
        </Row>
        <Row label="Contract balance">
          <span>{formatWeiAsEthValue(escrow.escrowBalanceWei)} test ETH</span>
        </Row>
        <Row label="Read at">
          <span className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span>
              Block {escrow.block}, chain {escrow.chainId}
            </span>
            {refresh}
          </span>
        </Row>
      </dl>
    </section>
  );
}
