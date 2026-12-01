# Claude Context - src/components/ and src/lib/wallet/ (Roles 3 and 4)

- Role 3 - Baptiste Julie (branch: feat/wallet-<task>): owns src/lib/wallet/metaMask.ts and src/components/WalletControls.tsx.
- Role 4 - Aurelien Juvin (branch: feat/ui-<task>): owns src/app/page.tsx, src/components/EscrowStatusCard.tsx, StatusBanner.tsx, and HistoryTable.tsx.

Rules:
- NEVER push directly to main. ONLY Louis Le Forestier (@louislefo) merges Pull Requests into main.
- Save major AI prompts in docs/prompts/ and output screenshots in docs/screenshots/ (never showing Anvil private keys).
- Follow docs/SCENARIOS_AND_UI.md for the visual wireframe, 3-step progress bar, Tailwind colors, and action button visibility rules.
- On Connect, call requestAddresses() via viem wallet client with custom(window.ethereum).
- Check connected account and Chain ID 31337 before every write.
- After confirmation, reread GET /api/escrow?block=<receipt.blockNumber> and save receipt via POST /api/history.
- On MetaMask cancellation (error 4001), show "Fund cancelled" or "Release cancelled" and preserve the last confirmed state.
