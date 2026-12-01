"use client";

// TODO (Pair B - Dev 3 and Dev 4): Add Connect MetaMask, Fund (0.01 test ETH), and Release buttons.
// Only display Fund when state is Created and connected account is client.
// Only display Release when state is Funded and connected account is client.
export function WalletControls() {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold">Wallet Actions</h2>
      <p className="mt-2 text-sm text-slate-500">
        Connect MetaMask, Fund, and Release controls will be implemented here.
      </p>
    </section>
  );
}
