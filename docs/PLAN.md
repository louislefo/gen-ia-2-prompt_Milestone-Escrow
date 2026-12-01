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

## 3. Team Split (4 Students, Pull Request Workflow)

Pair A (Backend and Smart Contract):
- Dev 1 (Contract and Anvil): contracts/MilestoneEscrow.sol, contracts/abi.ts, Anvil setup, Remix deployment, tests/escrow.contract.test.ts.
- Dev 2 (Backend API and SQLite): src/lib/blockchain/, src/lib/db/sqlite.ts, src/app/api/escrow/, src/app/api/history/, tests/api.test.ts.

Pair B (Frontend and Wallet):
- Dev 3 (Frontend UI): src/app/page.tsx, src/components/EscrowStatusCard.tsx, StatusBanner.tsx, HistoryTable.tsx.
- Dev 4 (MetaMask Wallet and Manual QA): src/lib/wallet/metaMask.ts, src/components/WalletControls.tsx, README.md, MetaMask test checklist.

Shared by all 4 members:
- Prompt logs in docs/prompts/ (P1, P2, P3).
- AI security review in docs/security-review.md.
- Acceptance verification log in docs/verification-log.md.
- Final group PDF report and ZIP archive.

## 4. Roadmap (TD7 to TD10)

TD7 - Plan and Connect:
- Agree on this plan and create branches for Pair A and Pair B.
- Install Foundry/Anvil, start anvil --chain-id 31337, deploy MilestoneEscrow.sol in Remix.
- Complete first real GET /api/escrow read on local Anvil.

TD8 - Build Backend, SQLite, and Contract Tests:
- Pair A finishes GET /api/escrow (with ?block= and cacheTime: 0), SQLite history API, and automated contract/API tests.
- Pair B builds the status card, history table, and MetaMask connection flow.

TD9 - Connect Full Wallet Flow and Recovery Screens:
- Pair B connects Fund (0.01 test ETH), Release, Pending state, receipt refresh at receipt.blockNumber, and Cancellation recovery.
- Both pairs integrate via Pull Requests and verify all 4 acceptance checks end to end.

TD10 - Security Review, Verification, and Final Report:
- Run AI security review on MilestoneEscrow.sol and API routes, verify the finding on Anvil, and document the retest.
- Select the 2 to 3 most important prompts (P1, P2, P3), finalize the report, and package the group ZIP without credentials or node_modules.
