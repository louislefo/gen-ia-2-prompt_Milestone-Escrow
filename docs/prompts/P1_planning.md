# Prompt P1 - Project Planning and Team Architecture

## Prompt and Project Task

- Model / Tool used: Antigravity (Gemini 4 Neon) in Plan and Grill-Me mode
- Task: Turn Subject 5 (Milestone Escrow) requirements, acceptance checks, and 4-student collaboration constraints into an actionable project plan, folder structure, and PR workflow before writing application code.
- Exact prompt:
  "Let us do Subject 5 (Milestone Escrow). Retrieve all information from the subject and the TD guide, create an execution plan and folder structure (backend, frontend, contracts), propose a simple tech stack so it guides the AI well, split the project cleanly for 4 people working via Pull Requests in a public GitHub repository with multi-AI context files (.agent, .gemini, .claude, ChatGPT) and a safe .gitignore. Interview me step by step before coding."

## Type or Strategy from Class

- Technique used: Structured planning prompt with explicit constraints, task decomposition, and interactive clarification (Plan-before-code from TD7 and CM2/CM3).
- Why it suited the task: Subject 5 combines Solidity smart contracts, RPC reads, browser wallet writes, and local database storage across four developers. Asking for a structured plan and clarifying architecture decisions before writing code prevented merge conflicts and misaligned interfaces.

## Output and Verification

- Short output excerpt:
  The assistant proposed a 4-phase TD7 to TD10 plan with a Mermaid feature workflow, a MilestoneEscrow state diagram (Created -> Funded -> Released), a Next.js + viem + Anvil + SQLite folder tree, a strict public-repo .gitignore, and four acceptance checks matching pages 27 to 29 of the course guide.
- How we checked it:
  We compared every section of the generated plan against AI_Prompt_Engineering_DeFi_Projects.pdf (pages 6, 14 to 16, 27 to 29, and 30 to 31) and verified that all four Subject 5 acceptance checks, the wallet steps (custom(window.ethereum), parseEther("0.01"), waitForTransactionReceipt, receipt.blockNumber), and the report requirements were present.

## Effect on the Application

- What we kept:
  - Next.js App Router (TypeScript) with viem v2 and Tailwind CSS.
  - Shared contracts/abi.ts interface so contract, API, and frontend developers can work in parallel.
  - Multi-AI context files (AGENTS.md, CLAUDE.md, GEMINI.md, .agent/, .claude/, .gemini/) and strict .gitignore for a public repository.
- What we changed or rejected from the AI draft:
  1. The AI initially recommended a hybrid Anvil + Sepolia deployment hosted on Vercel with no database. Our team rejected hosting and Sepolia faucets to keep the setup 100 percent local on Anvil (zero cost, faster testing) and added a local SQLite database (Node.js 24 built-in node:sqlite) to store transaction receipts.
  2. We tightened the Git rules so that only Louis Le Forestier (@louislefo) can merge Pull Requests into main (enforced via GitHub repository ruleset) and required every member to save major prompts in docs/prompts/ and verified screenshots in docs/screenshots/.
