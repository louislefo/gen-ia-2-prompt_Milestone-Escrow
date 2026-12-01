## Summary

Describe what this pull request changes and which task from `docs/TASKS.md` it completes.

## Owned Area

- [ ] Role 1 - Louis Le Forestier: Smart Contract / Anvil (`contracts/`, `tests/escrow.contract.test.ts`)
- [ ] Role 2 - Thomas Anquetin: Backend API / SQLite (`src/lib/blockchain/`, `src/lib/db/`, `src/app/api/`, `tests/api.test.ts`)
- [ ] Role 3 - Baptiste Julie: MetaMask Wallet / QA (`src/lib/wallet/`, `src/components/WalletControls.tsx`)
- [ ] Role 4 - Aurelien Juvin: Frontend Visual UI (`src/app/page.tsx`, `src/components/EscrowStatusCard.tsx`, `StatusBanner.tsx`, `HistoryTable.tsx`)
- [ ] Shared - Documentation / Prompts / Screenshots (`docs/`)

## Verification

- [ ] `npm run build` passes without errors
- [ ] `npm test` passes (or explain what was tested manually on Anvil)
- [ ] Checked against Subject 5 acceptance criteria

## Prompt and Screenshot Evidence

- [ ] Saved major AI prompts used for this task in `docs/prompts/` (if applicable)
- [ ] Saved output screenshots in `docs/screenshots/` with no private keys visible (if applicable)

## Public Repo Security and Merge Rules

- [ ] No `.env` or `.env.local` file committed
- [ ] No private keys, seed phrases, or screenshots showing Anvil private keys
- [ ] No SQLite `.db` or `node_modules` files committed
- [ ] Ready for review and merge by Louis Le Forestier (ONLY Louis merges into `main`)
