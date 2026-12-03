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

## Controlled prompt revision — Experimental results

### Experimental objective

The objective was to evaluate whether adding an explicit block-consistency requirement improves the quality and reliability of AI-generated blockchain code.

- Tool: OpenAI ChatGPT.
- Model: [Insert the actual model used for both responses].
- Strategy: Iterative prompt refinement and constraint-based prompting.
- Evaluation date: December 3, 2026.
- Evaluation method: Manual inspection of the generated implementations and proposed tests.

### V1 — Initial prompt

> Implement a TypeScript viem read function for the MilestoneEscrow contract. Use the existing snapshot ABI and return the client, beneficiary, amount, escrow balance, state and block as JSON-compatible values. Explain your assumptions and provide a test for a receipt at block 5 when the latest block is 7.

### V2 — Revised prompt

> Implement a TypeScript viem read function for the MilestoneEscrow contract. Use the existing snapshot ABI and return the client, beneficiary, amount, escrow balance, state and block as JSON-compatible values. Explain your assumptions and provide a test for a receipt at block 5 when the latest block is 7. Both snapshot() and getBalance() must use the exact same requested block; when no block is provided, obtain it using getBlockNumber({ cacheTime: 0 }).

### Prompt refinement strategy

The revised prompt explicitly specifies how the blockchain block must be selected and shared between both read operations.

The expected improvement was to reduce ambiguity concerning historical reads, data consistency and cached block numbers.

### Output comparison

| Evaluation criterion | V1 | V2 |
|---|---|---|
| Uses viem | Satisfied | Satisfied |
| Reads receipt block 5 instead of latest block 7 | Satisfied | Satisfied |
| Uses the same block for snapshot and balance | Satisfied | Satisfied |
| Retrieves the latest block with cacheTime: 0 | Satisfied | Satisfied |
| Preserves BigInt precision through decimal strings | Satisfied | Satisfied |
| Proposes a historical block regression test | Satisfied | Satisfied |
| Explicitly tests the cacheTime argument | Not covered | Satisfied |
| Tests block zero as an explicit argument | Not covered | Satisfied |
| Uses a mocked viem RPC transport | Satisfied | Uses an injected mock client instead |
| Returns chain ID and contract address | Satisfied | Missing |
| Provides realistic escrow state and balance fixtures | Satisfied | Inconsistent |

### Output excerpts

Both responses resolved a single block number before performing the two blockchain reads and passed it explicitly to both operations.

V1:

`const blockNumber = receipt?.blockNumber ?? (await publicClient.getBlockNumber({ cacheTime: 0 }));`

V2:

`const blockNumber = requestedBlock ?? (await publicClient.getBlockNumber({ cacheTime: 0 }));`

V1 accepts a transaction receipt, whereas V2 accepts a block number directly. Both approaches satisfy the main historical-read requirement.

### Critical evaluation

The revised prompt did not produce an improvement in the fundamental block-consistency logic because V1 already implemented this requirement correctly.

However, V2 provided more explicit unit-test coverage, including verification of the cacheTime argument and the handling of block zero.

An important limitation was identified in the V2 response. Its mock data associates the Created state with a positive escrow balance and the Funded state with a zero balance. These values do not represent the normal milestone escrow lifecycle defined by our contract.

V1 provided more realistic state transitions and included chain ID and contract address in its response.

Both responses assumed ABI export names and import paths that would need to be checked against the actual repository. Neither generated implementation was executed or integrated during this comparison.

### Effect on the application

We retained the existing verified backend implementation instead of replacing it with either generated response.

The retained implementation includes:

- Explicit block selection.
- Consistent historical reads.
- Uncached latest-block retrieval.
- Decimal string serialization.
- Network validation.
- Chain ID and contract address in the API response.
- Error handling and input validation.

The existing project implementation was independently verified on December 1, 2026, using the automated test suite and a live local Anvil deployment.

Observed project results: 11 tests passed, 0 failed and 0 skipped. The production build also completed successfully.

These results apply to the existing project implementation, not to the two newly generated code samples.

### Conclusion

Adding explicit technical constraints improved the clarity of the prompt and the coverage of some proposed tests. Nevertheless, V2 introduced inconsistencies that were not present in V1.

This experiment demonstrates that prompt refinement can improve specific aspects of an AI-generated response without guaranteeing its overall correctness.

Human review, independent acceptance criteria and automated testing remain necessary when using generative AI to develop blockchain applications.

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