# Team Execution Plan - gen-ia-2-prompt_Milestone-Escrow (Subject 5)

## 1. Project Goal

Build a local DeFi Milestone Escrow application on Anvil (Chain ID 31337) using Next.js (App Router, TypeScript), viem v2, and local SQLite (node:sqlite).
A client funds a milestone with 0.01 test ETH and releases the payment to the beneficiary after accepting the work.
Only the client can authorize fund and release. Both parties can check the on-chain state and saved receipt history.

## 2. User Stories and Acceptance Checks

Main User Story:
As a client, I want to fund a milestone escrow with 0.01 test ETH and release it to the beneficiary after accepting the work, so both parties can verify the status and receipt on-chain.
- Given: MilestoneEscrow deployed in state Created with client = Anvil Account 0, beneficiary = Anvil Account 1, and amount = 0.01 test ETH.
- When: Client connects MetaMask, confirms Fund (0.01 test ETH), then confirms Release.
- Then: State moves Created -> Funded -> Released, receipt is shown and saved in SQLite, and beneficiary receives 0.01 test ETH.

Recovery User Story:
As a client, I want the application to recover cleanly when I cancel a wallet request or when the local node is unreachable, so I always see the true confirmed state.
- Given: Escrow is in state Funded.
- When: Client clicks Release and cancels the MetaMask confirmation.
- Then: Screen shows "Release cancelled", no transaction is submitted, escrow stays Funded, and client can try again.

## 3. Team Members and Role Split (4 Students, Strict Pull Request Workflow)

Team Members:
- Louis Le Forestier (louis.le_forstier@edu.devinci.fr) - Repo Maintainer (ONLY person allowed to merge into main)
- Thomas Anquetin (thomas.anquetin@edu.devinci.fr)
- Baptiste Julie (baptiste.julie@edu.devinci.fr)
- Aurelien Juvin (aurelien.juvin@edu.devinci.fr)

Role 1 - Louis Le Forestier: Smart Contract, Anvil, and Security (branch: feat/contract-*)
- contracts/MilestoneEscrow.sol, contracts/abi.ts, Anvil setup, Remix deployment, tests/escrow.contract.test.ts.
- Reviews and merges all Pull Requests into main.

Role 2 - Thomas Anquetin: Backend API and SQLite (branch: feat/api-*)
- src/lib/blockchain/, src/lib/db/sqlite.ts, src/app/api/escrow/, src/app/api/history/, tests/api.test.ts.

Role 3 - Baptiste Julie: MetaMask Wallet Integration and QA (branch: feat/wallet-*)
- src/lib/wallet/metaMask.ts, src/components/WalletControls.tsx, manual MetaMask QA and recovery tests.

Role 4 - Aurelien Juvin: Frontend Visual UI (branch: feat/ui-*)
- src/app/page.tsx, src/components/EscrowStatusCard.tsx, StatusBanner.tsx, HistoryTable.tsx (following docs/SCENARIOS_AND_UI.md).

Shared by all 4 members:
- Save every major AI prompt in docs/prompts/ and output screenshots in docs/screenshots/ (without Anvil private keys).
- AI security review in docs/security-review.md and verification log in docs/verification-log.md.
- Final group PDF report and ZIP archive.

## 4. Roadmap (TD7 to TD10)

TD7 - Plan and Connect:
- Agree on this plan, verify branch rules (no direct push to main, only Louis merges), and create feature branches.
- Louis installs Foundry/Anvil, starts anvil --chain-id 31337, deploys MilestoneEscrow.sol in Remix.
- Thomas achieves the first real GET /api/escrow read on local Anvil.
- Aurelien starts the visual dashboard components; Baptiste prepares MetaMask on Anvil 31337.

TD8 - Build Contract Tests, Backend API, SQLite, and Visual UI:
- Louis finishes automated Anvil boundary tests (1 wei, wrong signer, repeat release).
- Thomas finishes GET /api/escrow (?block= and cacheTime: 0), SQLite history API, and API tests.
- Aurelien finishes the 3-step visual progress UI, status cards, banners, and history table.
- Baptiste implements MetaMask connect, chain check, fund, release, and cancellation recovery in metaMask.ts and WalletControls.tsx.

TD9 - Full Integration and End-to-End Verification:
- Louis reviews and merges PRs from Thomas, Baptiste, and Aurelien into main.
- Aurelien and Baptiste wire page.tsx end to end (API + MetaMask + SQLite receipt refresh at receipt.blockNumber).
- All 4 members run all scenarios from docs/SCENARIOS_AND_UI.md and capture clean screenshots in docs/screenshots/.

TD10 - Security Review, Prompt Selection, and Final Report:
- Run AI security review on MilestoneEscrow.sol and API routes, verify on Anvil, and document the retest.
- Select the 2 to 3 best prompts (P1, P2, P3) from docs/prompts/, compile the final group PDF report with screenshots, and package the ZIP without credentials, DB files, or node_modules.
