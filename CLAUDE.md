# Claude Guide - gen-ia-2-prompt_Milestone-Escrow (Subject 5)

This file explains how this project works and how every teammate and Claude instance must collaborate.
Also read AGENTS.md, docs/PLAN.md, docs/TASKS.md, and docs/SCENARIOS_AND_UI.md before writing code.

## 1. Team Members (4 Students)

- Louis Le Forestier (Role 1 - Smart Contract, Anvil, Contract Tests, and Repo Maintainer)
- Thomas Anquetin (Role 2 - Backend API, Blockchain Client, and SQLite)
- Baptiste Julie (Role 3 - MetaMask Wallet Integration, Wallet Controls, and QA)
- Aurelien Juvin (Role 4 - Frontend Visual UI, Components, and Page Layout)

## 2. Strict Git and Pull Request Rules (MANDATORY)

1. NEVER push directly to main. Direct commits or pushes to main are forbidden.
2. ONLY Louis Le Forestier (@louislefo) is allowed to merge Pull Requests into main. Collaborators must NEVER merge into main themselves.
3. Always start from an up-to-date main branch:
   git checkout main
   git pull origin main
4. Always create a dedicated branch for each small task:
   - Louis (Role 1): feat/contract-<task-name>
   - Thomas (Role 2): feat/api-<task-name>
   - Baptiste (Role 3): feat/wallet-<task-name>
   - Aurelien (Role 4): feat/ui-<task-name>
   - Docs or fixes: docs/<task-name> or fix/<task-name>
5. Make small, clear commits focused on one task from docs/TASKS.md.
6. Push your feature branch and open a Pull Request on GitHub using .github/PULL_REQUEST_TEMPLATE.md, then wait for Louis Le Forestier to review and merge it.
7. Before opening a Pull Request, run npm run build and npm test locally.
8. NEVER add Co-Authored-By trailers or any AI identity to git commits. Only the student developer may appear as commit author and GitHub contributor.

## 3. Mandatory Evidence Rule (Prompts and Screenshots)

- Whenever you use an AI assistant for an important step (planning, architecture, code generation, debugging, testing, or security review), you MUST save the full prompt in docs/prompts/ (exact text, model used, and v1 vs revised v2 if improved).
- You MUST also save screenshots of verified outputs (UI screens, Pending/Cancelled recovery banners, Remix deployment, npm test results) in docs/screenshots/.
- NEVER include Anvil private keys, seed phrases, or .env values in any screenshot.

## 4. How the Application Works

1. Blockchain layer: MilestoneEscrow.sol runs on local Anvil (Chain ID 31337, http://127.0.0.1:8545).
2. Backend layer: Next.js API routes (/api/escrow and /api/history) read contract state via viem at a specific block (cacheTime: 0) and store confirmed transaction receipts in local SQLite (node:sqlite at ./data/escrow.db).
3. Frontend layer: Next.js React UI connects to MetaMask via viem wallet client (custom(window.ethereum)), displays the milestone status visually, lets only the client click Fund (0.01 test ETH) or Release, handles Pending and Cancelled recovery states, and shows the receipt history table.

## 5. Public Repository Security Rules

- Never commit .env, .env.local, ./data/escrow.db, *.sqlite, node_modules, or private keys.
- Keep all repository code and markdown files in clear English, with no emojis and no contractions.
