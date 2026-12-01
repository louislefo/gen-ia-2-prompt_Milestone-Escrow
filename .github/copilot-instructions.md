# GitHub Copilot and ChatGPT Instructions

This repository implements Subject 5 (Milestone Escrow) for the ESILV Prompt Engineering project.
Read AGENTS.md at the root of the repository for full context.

Key technical conventions:
- Next.js App Router with TypeScript and Tailwind CSS.
- viem v2 for all blockchain interactions (Chain ID 31337, local Anvil at http://127.0.0.1:8545).
- Node.js 24 built-in node:sqlite for local transaction receipt history (./data/escrow.db).
- Convert all BigInt values to decimal strings in API JSON responses.
- Never commit secrets, private keys, .env.local, or .db files.
- Write clean, simple English without emojis or contractions.
- Never add Co-Authored-By trailers or AI assistant identities to git commits so AI tools never appear as GitHub contributors.
