# Claude Instructions

Read AGENTS.md first for the complete architecture, tech stack, team ownership, and Subject 5 acceptance checks.
Also read .claude/rules/workflow.md before editing files or preparing pull requests.

## Key Reminders for Claude

- Work in small, verifiable steps. Explain assumptions before writing code.
- Keep all code and documentation in English, without emojis and without contractions.
- Never hardcode private keys or RPC secrets. Read RPC_URL, CHAIN_ID, ESCROW_ADDRESS, and SQLITE_PATH from environment variables.
- Always run npm run build and npm test after making changes to verify your work.
