import { EscrowStatusCard } from "@/components/EscrowStatusCard";
import { WalletControls } from "@/components/WalletControls";
import { StatusBanner } from "@/components/StatusBanner";
import { HistoryTable } from "@/components/HistoryTable";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">
          Milestone Escrow (Gen IA 2 Prompt)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Local Anvil (Chain ID 31337) prototype for Subject 5.
        </p>
      </header>

      <StatusBanner
        message="Project skeleton is ready. Implement API, SQLite, and MetaMask flows via Pull Requests."
        tone="info"
      />
      <EscrowStatusCard escrow={null} />
      <WalletControls />
      <HistoryTable items={[]} />
    </main>
  );
}
