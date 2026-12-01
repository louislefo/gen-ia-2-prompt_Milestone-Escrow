# Components Folder Context (Roles 3 and 4 - Baptiste Julie and Aurelien Juvin)

- Role 3 (Baptiste Julie): src/lib/wallet/metaMask.ts and src/components/WalletControls.tsx
- Role 4 (Aurelien Juvin): src/app/page.tsx, src/components/EscrowStatusCard.tsx, StatusBanner.tsx, HistoryTable.tsx

## UI and Wallet Rules

- Follow docs/SCENARIOS_AND_UI.md for the visual design, 3-step progress bar, status badges, and recovery banners.
- Display client address, beneficiary address, agreed amount in test ETH, current state (Created, Funded, Released), chain ID, and block number.
- Show Fund button only when state is Created and connected wallet matches client.
- Show Release button only when state is Funded and connected wallet matches client.
- On Connect, call requestAddresses() via viem wallet client with custom(window.ethereum). If window.ethereum is missing, display a clear message asking the user to enable MetaMask.
- Check connected account and chain ID 31337 before every write.
- Show Pending with the transaction hash while waiting for waitForTransactionReceipt.
- After confirmation, reread GET /api/escrow?block=<receipt.blockNumber> and save the receipt via POST /api/history.
- On wallet cancellation, show "Fund cancelled" or "Release cancelled" and keep the last confirmed state visible.
- Save major prompts in docs/prompts/ and UI screenshots in docs/screenshots/. Never push directly to main (only Louis merges into main).
