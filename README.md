# gen-ia-2-prompt_Milestone-Escrow (Subject 5)

Local DeFi Milestone Escrow application built for the ESILV Prompt Engineering final project (TD7 to TD10).

## Stack

- Next.js (App Router, TypeScript, Tailwind CSS)
- viem v2 (server RPC reads and browser MetaMask wallet client)
- Solidity 0.8.24 (`contracts/MilestoneEscrow.sol`)
- Local Anvil node (Foundry, Chain ID `31337`, `http://127.0.0.1:8545`)
- Local SQLite via Node.js 24 built-in `node:sqlite` (`./data/escrow.db`)

## Prerequisites

- Node.js 24 LTS and npm
- Foundry (`anvil` and `cast`). On Windows, install Foundry with `foundryup` in Git Bash or WSL.
- MetaMask browser extension (dedicated test profile for class, never use real funds).

## Setup and Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the local Anvil blockchain in Terminal 1 (leave it open):
   ```bash
   anvil --chain-id 31337
   ```
   Do not screenshot or commit the private keys printed by Anvil.

3. Deploy `contracts/MilestoneEscrow.sol` on local Anvil (choose either option):
   - Option A (quick CLI deploy):
     ```bash
     npm run contract:deploy
     ```
   - Option B (Remix IDE):
     - Compiler: Solidity `0.8.24`
     - Environment: `Custom - External Http Provider` (`http://127.0.0.1:8545`) or `Foundry Provider`
     - Constructor inputs:
       - `_client`: Anvil Account 0 address
       - `_beneficiary`: Anvil Account 1 address
       - `_amount`: `10000000000000000` (0.01 test ETH in wei)
   - Copy the deployed contract address.

4. Create your local environment file from the example:
   ```bash
   cp .env.example .env.local
   ```
   Replace `ESCROW_ADDRESS` and `NEXT_PUBLIC_ESCROW_ADDRESS` with your deployed contract address. Never commit `.env.local`.

5. Start the Next.js app:
   ```bash
   npm run dev
   ```
   Open `http://127.0.0.1:3000`.

6. Run automated tests:
   ```bash
   npm test
   ```

## Team Members (4 Students)

- Louis Le Forestier (`louis.le_forestier@edu.devinci.fr`) - Smart Contract, Anvil, and Repo Maintainer
- Thomas Anquetin (`thomas.anquetin@edu.devinci.fr`) - Backend API and SQLite
- Baptiste Julie (`baptiste.julie@edu.devinci.fr`) - MetaMask Wallet Integration and QA
- Aurelien Juvin (`aurelien.juvin@edu.devinci.fr`) - Frontend Visual UI

## Team Workflow (4 Students - Strict Pull Requests Only)

- NEVER push directly to `main`. Every change must be made on a feature branch and submitted via a Pull Request.
- ONLY Louis Le Forestier (`@louislefo`) is allowed to merge Pull Requests into `main`.
- Save every major AI prompt in `docs/prompts/` and save output screenshots in `docs/screenshots/` (with no Anvil private keys visible).

Read these documents before starting:
- `HOW_TO_USE.md`: complete step-by-step guide to run Anvil, MetaMask, live verification scenarios, and troubleshooting
- `docs/LIVE_DEMO_EVIDENCE.md`: live demo screenshots, commands, and Anvil/Next.js logs
- `docs/TASKS.md`: small tasks split by person (Louis, Thomas, Baptiste, Aurelien) with exact branch names
- `docs/SCENARIOS_AND_UI.md`: all Subject 5 scenarios, visual wireframe, colors, and button visibility rules
- `docs/PLAN.md`: architecture and TD7 to TD10 roadmap
- `rendu/README.md`: final Word/PDF report and ZIP submission folder
- `CLAUDE.md` and `AGENTS.md`: full AI assistant and Git workflow rules (plus folder-level `CLAUDE.md` and `AGENTS.md` files)

## Repository Architecture

```text
gen-ia-2-prompt_Milestone-Escrow/
├── contracts/               # Solidity 0.8.24 contract, ABI, compiler, local Anvil deploy script
├── src/
│   ├── app/                 # Next.js App Router pages, fonts, and API routes (/api/escrow, /api/history)
│   ├── components/          # Visual UI components and MetaMask wallet controls
│   └── lib/                 # viem blockchain client, node:sqlite store, MetaMask wallet helpers
├── tests/                   # Automated Anvil contract tests and API/SQLite tests
├── docs/
│   ├── prompts/             # Documented AI prompts (P1, P2, P3, P4)
│   ├── screenshots/
│   │   ├── live/            # Live Anvil + MetaMask + SQLite end-to-end captures
│   │   ├── backend/         # Backend JSON, tests, and integration captures
│   │   └── ui-fixtures/     # Initial frontend fixture captures
│   ├── LIVE_DEMO_EVIDENCE.md
│   ├── PLAN.md
│   ├── SCENARIOS_AND_UI.md
│   ├── TASKS.md
│   ├── security-review.md
│   └── verification-log.md
├── rendu/                   # Final Word (.docx) / PDF report submission folder
├── HOW_TO_USE.md            # Step-by-step local run and verification guide
└── README.md
```
