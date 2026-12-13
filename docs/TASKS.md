# Project Tasks by Person - gen-ia-2-prompt_Milestone-Escrow

Mandatory rules for everyone:
1. NEVER push directly to `main`.
2. ONLY Louis Le Forestier (`@louislefo`) is allowed to merge Pull Requests into `main`.
3. Save every major AI prompt you use in `docs/prompts/` and save screenshots of verified outputs (UI screens, Remix, terminal tests, recovery states) in `docs/screenshots/` (NEVER show Anvil private keys in screenshots).

Workflow for every task below:
1. Run `git checkout main && git pull origin main`
2. Create a branch (`git checkout -b <branch-name>`)
3. Complete the task and run `npm run build` and `npm test`
4. Push the branch (`git push -u origin <branch-name>`) and open a Pull Request on GitHub
5. Request review from Louis Le Forestier so he can review and merge into `main`

---

## Person 1: Louis Le Forestier (Role 1 - Smart Contract, Anvil, Security, and Repo Maintainer)

Email: `louis.le_forestier@edu.devinci.fr`
Owned files: `contracts/`, `tests/escrow.contract.test.ts`, `docs/prompts/P1_planning.md`, `docs/security-review.md`
GitHub role: ONLY person allowed to merge Pull Requests into `main`.

### Task 1.1 - Local Anvil Setup and Remix Verification
- Branch: `feat/contract-anvil-setup` (completed in `feat/contract-tests`)
- Steps:
  - [x] Install Foundry (`foundryup` in Git Bash or WSL) and verify `anvil --version` and `cast --version`.
  - [x] Start `anvil --chain-id 31337` and verify `cast chain-id --rpc-url http://127.0.0.1:8545` returns `31337`.
  - [x] Compile `contracts/MilestoneEscrow.sol` with Solidity `0.8.24` (`contracts/compile.ts` + Remix compatible).
  - [x] Deploy with Anvil Account 0 (`_client`), Anvil Account 1 (`_beneficiary`), and `10000000000000000` (`0.01` test ETH in wei) via `npm run contract:deploy`.
  - [x] Call `snapshot()` and record the contract address and deployment transaction hash in `docs/verification-log.md`.

### Task 1.2 - Automated Contract Boundary Tests
- Branch: `feat/contract-tests` (PR #1 opened)
- Files: `tests/escrow.contract.test.ts`
- Steps:
  - [x] Write automated tests using `viem` against local Anvil covering:
    1. Normal flow: `fund()` with `0.01` test ETH -> `Funded` -> `release()` -> `Released` and beneficiary +`0.01` test ETH.
    2. Invalid amount: client calls `fund()` with `1` wei -> reverts, state stays `Created`, balance stays `0`.
    3. Wrong signer: beneficiary (Account 1) calls `fund()` or `release()` -> reverts, state and balance unchanged.
    4. Repeat release: client calls `release()` a second time -> reverts, state stays `Released`.
  - [x] Run `npm test` (`8/8` passing) and open a Pull Request.

### Task 1.3 - Prompt P1 Log and AI Security Review
- Branch: `docs/p1-and-security`
- Files: `docs/prompts/P1_planning.md`, `docs/security-review.md`, `docs/verification-log.md`
- Steps:
  - [x] Fill `docs/prompts/P1_planning.md` with the exact planning prompt, model used, strategy from class, output excerpt, and team adjustments.
  - [x] Run an AI security review on `contracts/MilestoneEscrow.sol` (verify on-chain `msg.sender == client` enforcement and Checks-Effects-Interactions in `release()`).
  - [x] Record the AI claim, Anvil wrong-signer proof, and result in `docs/security-review.md`.

---

## Person 2: Thomas Anquetin (Role 2 - Backend API, Blockchain Client, and SQLite)

Email: `thomas.anquetin@edu.devinci.fr`
Owned files: `src/lib/blockchain/`, `src/lib/db/`, `src/app/api/`, `tests/api.test.ts`, `docs/prompts/P2_implementation.md`

### Task 2.1 - Implement viem Read Client and GET /api/escrow
- Branch: `feat/api-escrow-read`
- Files: `src/lib/blockchain/client.ts`, `src/app/api/escrow/route.ts`
- Steps:
  - [x] Implement `readEscrowState(blockNumber?: bigint)` in `src/lib/blockchain/client.ts`:
    - Create `createPublicClient({ transport: http(config.rpcUrl) })`.
    - Check `await client.getChainId() === config.chainId` (throw on wrong network).
    - If `blockNumber` is omitted, call `await client.getBlockNumber({ cacheTime: 0 })`.
    - Read `snapshot()` and `getBalance()` at that exact `blockNumber`.
    - Convert all `BigInt` fields (`amountWei`, `escrowBalanceWei`, `block`) to decimal strings.
  - [x] Connect `GET /api/escrow` with optional `?block=<positive integer>`, HTTP `400` on invalid block, and HTTP `503` with `{ error: "Escrow read unavailable" }` when Anvil is offline.
  - [x] Save a screenshot of the `/api/escrow` JSON response in `docs/screenshots/`, run `npm run build`, and open a Pull Request for Louis.

### Task 2.2 - Implement Local SQLite History Store and /api/history
- Branch: `feat/api-sqlite-history`
- Files: `src/lib/db/sqlite.ts`, `src/app/api/history/route.ts`
- Steps:
  - [x] Implement `src/lib/db/sqlite.ts` using Node.js 24 built-in `node:sqlite` (`DatabaseSync`).
  - [x] Auto-create `./data` and the `tx_history` table (`id`, `action`, `tx_hash`, `block_number`, `status`, `signer`, `amount_wei`, `created_at`).
  - [x] Implement `listTxHistory()` and `insertTxHistory(entry)` with input validation in `GET/POST /api/history`.
  - [x] Verify `./data/escrow.db` is ignored by `git status`, run `npm run build`, and open a Pull Request for Louis.

### Task 2.3 - Automated API and SQLite Tests + Prompt P2 Log
- Branch: `feat/api-tests-and-p2`
- Files: `tests/api.test.ts`, `docs/prompts/P2_implementation.md`
- Steps:
  - [x] Add automated tests in `tests/api.test.ts` for SQLite insert/read, valid API JSON serialization, invalid `?block=` rejection, and HTTP `503` recovery when RPC is unreachable.
  - [x] Save major prompts (v1 vs revised v2) in `docs/prompts/P2_implementation.md` and screenshot passing `npm test` in `docs/screenshots/`.
  - [x] Open a Pull Request for Louis.

---

## Person 3: Baptiste Julie (Role 3 - MetaMask Wallet Integration and QA)

Email: `baptiste.julie@edu.devinci.fr`
Owned files: `src/lib/wallet/metaMask.ts`, `src/components/WalletControls.tsx`, `docs/prompts/P3_testing.md`, `docs/verification-log.md`

### Task 3.1 - MetaMask Connection and Chain Check with viem
- Branch: `feat/wallet-connect`
- Files: `src/lib/wallet/metaMask.ts`
- Steps:
  - [x] Implement `connectWallet()` using `createWalletClient({ transport: custom(window.ethereum) })` and `requestAddresses()`.
  - [x] If `window.ethereum` is missing, return a clear error asking the user to install or enable MetaMask.
  - [x] Add a helper checking that MetaMask is on Chain ID `31337` (Local Anvil) before any write call.
  - [x] Run `npm run build` and open a Pull Request for Louis.

### Task 3.2 - Fund, Release, Receipt Wait, and Cancellation Recovery
- Branch: `feat/wallet-fund-release`
- Files: `src/lib/wallet/metaMask.ts`, `src/components/WalletControls.tsx`
- Steps:
  - [x] Implement `fundEscrow()` using `writeContract` with `value: BigInt(amountWei)` (exact `0.01` test ETH) and `releaseEscrow()` with no ETH value.
  - [x] Wait for inclusion using `waitForTransactionReceipt` and return `{ hash, blockNumber, status }`.
  - [x] Detect MetaMask cancellation (EIP-1193 error code `4001`) so the UI shows `"Fund cancelled"` or `"Release cancelled"` while preserving the last confirmed state.
  - [x] Build `WalletControls.tsx` following the visibility matrix in `docs/SCENARIOS_AND_UI.md` (show `Fund` only when `Created` + `client`; show `Release` only when `Funded` + `client`).
  - [x] Run `npm run build` and open a Pull Request for Louis.

### Task 3.3 - Manual MetaMask QA, Screenshots, and Prompt P3 Log
- Branch: `docs/wallet-qa-and-p3`
- Files: `docs/prompts/P3_testing.md`, `docs/verification-log.md`, `docs/screenshots/`
- Steps:
  - [x] Test all 6 scenarios from `docs/SCENARIOS_AND_UI.md` with MetaMask (Anvil Account 0 = Client, Account 1 = Beneficiary).
  - [x] Save screenshots of `Created`, `Pending`, `Funded`, `Release cancelled`, `Released`, and `503 Offline` states in `docs/screenshots/` (no private keys visible).
  - [x] Fill `docs/prompts/P3_testing.md` and `docs/verification-log.md`, then open a Pull Request for Louis.

---

## Person 4: Aurelien Juvin (Role 4 - Frontend Visual UI and Integration)

Email: `aurelien.juvin@edu.devinci.fr`
Owned files: `src/app/page.tsx`, `src/components/EscrowStatusCard.tsx`, `src/components/StatusBanner.tsx`, `src/components/HistoryTable.tsx`, `docs/prompts/`

### Task 4.1 - Visual Escrow Progress Card and Status Badges
- Branch: `feat/ui-status-card`
- Files: `src/components/EscrowStatusCard.tsx`, `src/components/StatusBanner.tsx`
- Steps:
  - [x] Build `EscrowStatusCard.tsx` following the wireframe and Tailwind color guide in `docs/SCENARIOS_AND_UI.md`:
    - Visual 3-step progress bar (`1. Created` -> `2. Funded` -> `3. Released`).
    - Color-coded status badge (`Created` amber, `Funded` blue, `Released` emerald).
    - Clear display of Agreed Amount (`0.01 test ETH`), Contract Balance, Client address, Beneficiary address, Contract address, Chain ID (`31337`), Block number, and a `Refresh State` button.
  - [x] Build `StatusBanner.tsx` with visual styles for `info`, `pending` (with tx hash and loading indicator), `success`, `warning` (cancelled), and `error` (with a `Retry` button).
  - [x] Save UI screenshots in `docs/screenshots/`, run `npm run build`, and open a Pull Request for Louis.

### Task 4.2 - Transaction Receipt History Table
- Branch: `feat/ui-history-table`
- Files: `src/components/HistoryTable.tsx`
- Steps:
  - [x] Build `HistoryTable.tsx` to display receipts returned by `GET /api/history` (Action badge `FUND`/`RELEASE`, Status badge `Success`/`Reverted`, shortened Tx Hash with copy button, Block `#`, Amount in ETH, Timestamp).
  - [x] Handle empty state cleanly when no transactions exist yet.
  - [x] Run `npm run build` and open a Pull Request for Louis.

### Task 4.3 - Full Page Assembly and Prompt Log
- Branch: `feat/ui-page-integration`
- Files: `src/app/page.tsx`, `docs/prompts/`
- Steps:
  - [x] Connect `src/app/page.tsx` to `GET /api/escrow`, `GET /api/history`, `POST /api/history`, and Baptiste's `WalletControls.tsx`.
  - [x] After a confirmed `fund()` or `release()`, automatically reread `GET /api/escrow?block=<receipt.blockNumber>` and post the receipt to `/api/history`.
  - [x] Save the main UI generation prompt you used in `docs/prompts/` and final UI screenshots in `docs/screenshots/`.
  - [x] Run `npm run build` and open a Pull Request for Louis.

---

## Final Shared Tasks (TD10 - All 4 Members)

- [x] Louis reviews and merges all remaining Pull Requests into `main`.
- [x] All 4 members rehearse the live demonstration (normal `Created -> Funded -> Released` + recovery case).
- [x] Write the final group PDF report (6 required sections from the course guide) using `docs/PLAN.md`, `docs/prompts/`, `docs/screenshots/`, `docs/security-review.md`, and `docs/verification-log.md`.
- [x] Package the final ZIP (`GroupName.zip` containing the PDF report and `code.zip`, excluding `.env.local`, `data/`, `node_modules/`, `.next/`, and `docs/*.pdf`).
