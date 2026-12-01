# Antigravity Agent Workspace Rules

1. Follow AGENTS.md as the single source of truth for architecture, folder ownership, and Subject 5 acceptance checks.
2. Never push directly to main; ONLY Louis Le Forestier (@louislefo) can merge Pull Requests into main.
3. Save major AI prompts in docs/prompts/ and screenshots of verified outputs in docs/screenshots/ (without any Anvil private keys).
4. Never access .env or .env.local autonomously; ask the user if environment values are needed.
5. Never use emojis in responses or generated files.
6. Never use contractions in repository files; write all repository files in clear English.
7. Never run git push, gh, or branch merges unless explicitly requested by the user.
8. Verify every implementation step with npm run build and npm test against local Anvil when applicable.
9. Never add Co-Authored-By trailers or AI identities to git commits so AI tools never appear as GitHub contributors.
