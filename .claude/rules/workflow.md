# Claude Workflow Rules

1. NEVER push or commit directly to main. Always create a feature branch and open a Pull Request.
2. ONLY Louis Le Forestier (@louislefo) is allowed to merge Pull Requests into main.
3. Save major AI prompts in docs/prompts/ and screenshots of verified outputs in docs/screenshots/ (never showing Anvil private keys).
4. Check docs/TASKS.md before starting work and pick one small task owned by your role (Role 1 Louis: contracts; Role 2 Thomas: api and SQLite; Role 3 Baptiste: MetaMask wallet; Role 4 Aurelien: frontend UI).
5. Do not edit files outside your role folder unless a teammate asks you to help.
6. Respect the shared contract ABI in contracts/abi.ts.
7. In MilestoneEscrow.sol, enforce Checks-Effects-Interactions in release(): set State.Released before calling payable(beneficiary).call{value: amount}("").
8. In API routes, verify Chain ID 31337, serialize all BigInt values as decimal strings, and return HTTP 503 if Anvil is unreachable.
9. In frontend wallet code, check connected account and Chain ID 31337 before writeContract, wait for receipt, reread state at receipt.blockNumber, and handle MetaMask cancellation (error 4001) cleanly.
10. Never commit .env.local, ./data/escrow.db, or private keys.
11. Run npm run build and npm test before opening a Pull Request.
12. NEVER add Co-Authored-By lines or AI assistant identities to git commits. Only the human student may appear as a contributor.
