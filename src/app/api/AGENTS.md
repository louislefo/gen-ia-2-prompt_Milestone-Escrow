# API Folder Context (Role 2 - Backend API and SQLite)

Owner: Role 2 (Backend API and SQLite)

## Endpoints

1. GET /api/escrow
   - Optional query parameter: ?block=<positive integer>
   - Reads client, beneficiary, amount, state, and contract balance from Anvil using viem.
   - Verifies chainId equals CHAIN_ID (31337).
   - Uses getBlockNumber({ cacheTime: 0 }) when block is not supplied.
   - Returns all BigInt values as decimal strings.
   - Returns HTTP 503 with { error: "Escrow read unavailable" } if Anvil cannot be reached.

2. GET /api/history and POST /api/history
   - Uses Node.js 24 built-in node:sqlite (src/lib/db/sqlite.ts).
   - Stores confirmed transaction receipts (action, txHash, blockNumber, status, signer, amountWei, createdAt).
   - Validates all input fields before inserting into SQLite.
