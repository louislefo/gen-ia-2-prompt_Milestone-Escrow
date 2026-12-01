# Project Context for AI Assistants (Gen IA 2 Prompt - Subject 5: Milestone Escrow)

This file is the shared instruction file for all AI assistants working on this repository (ChatGPT, Codex, Claude, Gemini, Antigravity, and Copilot).

## Project Goal

Build a local DeFi Milestone Escrow application for the ESILV Prompt Engineering final project (TD7 to TD10).
A client funds a milestone with 0.01 test ETH and releases the payment to a beneficiary after accepting the work.
Only the client can fund and release. Both parties can inspect the status and transaction receipt.

## Tech Stack

- Framework: Next.js (App Router, TypeScript)
- Styling: Tailwind CSS
- Blockchain client: viem v2 (public client on server, wallet client in browser with custom(window.ethereum))
- Smart contract: Solidity 0.8.24 (MilestoneEscrow.sol)
- Local blockchain: Anvil (Foundry), Chain ID 31337, RPC http://127.0.0.1:8545
- Local database: SQLite via Node.js 24 built-in node:sqlite (stored in ./data/escrow.db)
- Tests: node --import tsx --test tests/*.test.ts

## Core Rules

1. Never use mainnet or real funds. Everything runs locally on Anvil (Chain ID 31337).
2. Never commit secrets, .env, .env.local, SQLite .db files, or Anvil private keys.
3. Keep code simple, readable, and well structured like a student engineering project.
4. Write all code, comments, and markdown files in clear English, with no emojis and no contractions.
5. Always convert BigInt values to decimal strings before returning JSON from API routes.
6. After a confirmed write transaction, read the escrow state at receipt.blockNumber (and use getBlockNumber({ cacheTime: 0 }) when asking viem for the latest block).
7. On MetaMask cancellation or RPC failure, show a clear recovery message and preserve the last confirmed state.

## Team Ownership (4 Students, PR Workflow)

- Pair A (Backend and Contract): owns contracts/, src/lib/blockchain/, src/lib/db/, src/app/api/, tests/escrow.contract.test.ts, tests/api.test.ts.
- Pair B (Frontend and Wallet): owns src/app/page.tsx, src/components/, src/lib/wallet/.
- Shared: docs/ (project plan, prompts P1 to P3, security review, verification log).

Do not modify files outside your assigned pair area unless explicitly requested.

## Mandatory Acceptance Checks (Subject 5)

1. Fund 0.01 test ETH then release: state moves Created -> Funded -> Released; beneficiary receives 0.01 test ETH.
2. Wrong signer or second release: contract reverts; state and escrow balance stay unchanged.
3. Cancel wallet request before signing: show cancellation message; no transaction is submitted; last confirmed state stays visible.
4. Client funds with 1 wei instead of 0.01 test ETH: contract reverts; state stays Created and balance stays 0.

## CM4 Blockchain Fundamentals Applied

- Read vs Write: contract reads via GET /api/escrow cost no gas; fund() and release() are signed write transactions that consume gas in test ETH (sender must hold 0.01 ETH plus gas).
- Receipt Verification: a transaction hash alone does not prove success; always wait for the transaction receipt, inspect its status (success or reverted), and reread the contract state at receipt.blockNumber.
- Integrity vs Truth: the blockchain guarantees state integrity, not off-chain work quality; therefore the client manually reviews the milestone and explicitly signs release().
- Key Hygiene: private keys create signatures and must remain secret; never commit keys or screenshots of Anvil private keys.
