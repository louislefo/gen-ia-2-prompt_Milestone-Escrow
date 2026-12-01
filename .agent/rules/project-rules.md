# Antigravity Agent Workspace Rules

1. Follow AGENTS.md as the single source of truth for architecture, folder ownership, and Subject 5 acceptance checks.
2. Never access .env or .env.local autonomously; ask the user if environment values are needed.
3. Never use emojis in responses or generated files.
4. Never use contractions in repository files; write all repository files in clear English.
5. Never run git push, gh, or branch merges unless explicitly requested by the user.
6. Verify every implementation step with npm run build and npm test against local Anvil when applicable.
