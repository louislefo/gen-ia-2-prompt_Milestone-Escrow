# Claude Context - src/app/api/ (Role 2: Thomas Anquetin)

Branch naming: feat/api-<task>
Never push directly to main. Always open a Pull Request for review.

## Responsibilities

- Implement src/lib/blockchain/client.ts using viem createPublicClient.
- Implement src/lib/db/sqlite.ts using Node.js 24 built-in node:sqlite (DatabaseSync).
- Implement GET /api/escrow (supports optional ?block=<integer>, checks Chain ID 31337, uses getBlockNumber({ cacheTime: 0 }), returns all BigInt values as decimal strings, returns HTTP 503 on node failure).
- Implement GET /api/history and POST /api/history with strict input validation (txHash format, action in fund/release, status in success/reverted).
- Never commit ./data/escrow.db or .env.local.
