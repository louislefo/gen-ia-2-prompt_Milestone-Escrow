# Prompt P2 - Backend implementation

## Prompt and project task

- Model / tool: ChatGPT (GPT-6.2).
- Task: Implement the assigned backend work in the existing Milestone Escrow repository, without changing the smart contract, wallet or frontend.
- Initial user instruction (actual conversation excerpt):

  > ma partie est decrite dans le github dans le dossier docs et le fichier TASKS.md et normalement il y a la partie pour Thomas Anquetin.

- Follow-up implementation instruction (actual user prompt):

  > ok fais moi toutes ma partie en respectant bien les consignes et en faisant quelques choses de propres

- Context used: the existing `docs/TASKS.md`, `AGENTS.md`, `docs/PLAN.md`, `docs/SCENARIOS_AND_UI.md`, Solidity ABI, route and data-layer skeletons, and Subject 5 of the course guide.

The initial instruction identified the ownership and task source. The follow-up requested implementation. These were successive conversation turns, not a controlled comparison of two prompts with identical model settings. Do not claim that a controlled prompt experiment was run.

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
