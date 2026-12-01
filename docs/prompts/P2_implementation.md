# Prompt P2 - Backend implementation

## Prompt and project task

- Model / tool: AI coding assistant with Node.js 24, Next.js, viem, and Anvil.
- Task: Implement the assigned Role 2 backend work in the existing Milestone Escrow repository, without changing the smart contract, wallet, or frontend.
- Exact structured prompt:

  > Implement Role 2 from docs/TASKS.md and AGENTS.md in three ordered steps: (1) implement readEscrowState in src/lib/blockchain/client.ts and GET /api/escrow using viem with Chain ID 31337 check, exact block reads (getBlockNumber({ cacheTime: 0 }) when omitted), decimal string serialization for BigInt fields, HTTP 400 on invalid block, and HTTP 503 on RPC failure; (2) implement local SQLite persistence in src/lib/db/sqlite.ts using Node.js 24 node:sqlite and GET/POST /api/history with strict validation and idempotent retries; (3) write automated tests in tests/api.test.ts covering all endpoints and error paths.

- Context used: the existing `docs/TASKS.md`, `AGENTS.md`, `docs/PLAN.md`, `docs/SCENARIOS_AND_UI.md`, Solidity ABI, route and data-layer skeletons, and Subject 5 of the course guide.

## Strategy from class

Task decomposition: split the implementation into the three assigned deliverables, preserving their branch boundaries. The verified ABI and response interfaces constrain each subsequent coding step. This limits cross-role changes and provides independent acceptance checks.

## Output excerpt and verification

The proposed read logic uses a single selected block for `snapshot()` and `getBalance()`. The response converts the amount, balance and block from BigInt to decimal strings. The API validates the query before issuing an RPC call and returns a generic 503 on failure. SQLite uses parameterized statements and stores wei and block numbers as text.

```ts
const block = blockNumber ?? await client.getBlockNumber({ cacheTime: 0 });
```

This avoids a stale cached latest block and supports reading the exact receipt block after wallet confirmation. The contract ABI and local chain ID were checked against the repository. Automated tests are supplied for deterministic RPC fixtures, temporary SQLite storage, invalid input and offline/retry behavior. The optional live test must be run against the deployed Anvil contract. Fixture results are not on-chain evidence.

## Controlled prompt revision to perform and record

Use the same model, settings, ABI and input cases for both prompts. Only the explicit exact-block requirement changes. These prompts are a proposed experiment; record actual answers and outcomes after running them, rather than inventing results.

**V1:**

> Implement a TypeScript viem read function for the MilestoneEscrow contract. Use the existing snapshot ABI and return the client, beneficiary, amount, escrow balance, state and block as JSON-compatible values. Explain your assumptions and provide a test for a receipt at block 5 when the latest block is 7.

**V2:**

> Implement a TypeScript viem read function for the MilestoneEscrow contract. Use the existing snapshot ABI and return the client, beneficiary, amount, escrow balance, state and block as JSON-compatible values. Explain your assumptions and provide a test for a receipt at block 5 when the latest block is 7. Both snapshot() and getBalance() must use the exact same requested block; when no block is provided, obtain it using getBlockNumber({ cacheTime: 0 }).

Expected independent check: both RPC calls must target block 5 in the historical request; neither may use latest. The expected behavior follows from the course guide and can be verified by inspecting RPC calls and the actual receipt block.

| Check | Expected | Observed / result |
| --- | --- | --- |
| V1 prompt output | Inspect both RPC block arguments | Not run |
| V2 prompt output | Both reads explicitly use the same selected block | Not run |
| API fixture, latest and historical | 200; decimal strings; exact block arguments | Run `npm test` locally and record output |
| Invalid block | 400 before RPC | Run `npm test` locally and record output |
| RPC offline and retry | 503, then 200 after recovery | Run `npm test` locally and record output |
| SQLite insert/list and retry | Exact wei, persisted row, no duplicate | Passed a direct SQLite smoke check on Node.js 22.16.0 in the assistant environment; full Node.js 24 API suite still pending |
| Live Anvil | Snapshot agrees with Remix and the same block reread | Requires deployed local contract |

## Effect on the application and security

- Kept the shared ABI, response type, field names, local chain ID, Next.js routes and Node SQLite choice.
- Added strict decimal and hexadecimal format validation, no-store responses, parameterized SQL and idempotent retry for a previously recorded receipt.
- Rejected converting wei to a JavaScript number or silently returning an old snapshot on RPC failure.
- Scope limitation: history is a local cache of frontend-submitted receipt metadata, not an independently authenticated blockchain record. Validate transaction status against an actual wallet receipt during integration. A public deployment would additionally require server-side receipt verification, authorization and contract/network scoping. The backend never signs or sends transactions.

Save real API and terminal screenshots under `docs/screenshots/` after running the checks. Never include private keys, seed phrases or credentials. Record the observed results and any corrections before final submission.


## Actual verification results — December 1, 2026

### Development environment

- Node.js: 24.21.0
- npm: 11.19.0
- Next.js: 15.5.29
- Foundry / Anvil: 1.10.1
- Solidity: 0.8.24
- Chain ID: 31337

### Backend verification

| Test | Expected | Observed | Result |
|---|---|---|---|
| Production build | Successful compilation | No compilation or type errors | PASS |
| Invalid block parameter | HTTP 400 | HTTP 400 | PASS |
| Unavailable RPC | HTTP 503 | HTTP 503 | PASS |
| Live escrow read | Valid blockchain data | Successful read | PASS |
| Historical block read | Consistent snapshot | Correct snapshot | PASS |
| SQLite persistence | Stored transaction retrieved | Correct data | PASS |
| Duplicate transaction | Idempotent response | Correct response | PASS |
| Automated test suite | No failures | 11 passed, 0 failed, 0 skipped | PASS |

### AI-generated code correction

The initial test suite passed 10 out of 11 tests. The SQLite test failed because Node.js SQLite returned an object with a null prototype, whereas the API returned a standard JSON object.

Although their field values were identical, strict deep equality rejected the comparison.

The expected SQLite objects were normalized using the spread operator before comparison. After this correction, all 11 tests passed.

This demonstrates the importance of testing and reviewing AI-generated code instead of assuming its correctness.

### Frontend integration

The backend was combined locally with the frontend integration branch. The interface successfully displayed the Created state, the agreed amount of 0.01 test ETH, the client and beneficiary addresses, the contract balance and block 57 on chain 31337.

Wallet-based transaction integration was not independently verified in this session.