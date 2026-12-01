# Gemini Project Guidelines

1. Always consult AGENTS.md and docs/PLAN.md before proposing changes.
2. Keep the project 100 percent local on Anvil (Chain ID 31337) with Next.js App Router, viem v2, and Node.js 24 built-in node:sqlite.
3. Never read or expose .env or .env.local files without explicit permission from the user.
4. Never push to GitHub or merge branches unless the user explicitly asks.
5. When generating tests or security reviews, record expected results before running commands and compare them against observed outputs.
