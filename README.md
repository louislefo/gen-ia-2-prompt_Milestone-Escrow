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

3. Deploy `contracts/MilestoneEscrow.sol` in Remix IDE:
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

## Team Workflow (4 Students)

See `docs/PLAN.md` and `AGENTS.md` for the 2-pair folder split, Pull Request rules, and AI assistant context files (`.agent/`, `.gemini/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`).
