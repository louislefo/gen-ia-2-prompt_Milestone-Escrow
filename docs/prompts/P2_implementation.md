# Prompt P2 — Backend implementation and prompt refinement

## Prompt and project task

Role 2 is responsible for the blockchain read client, the escrow API, SQLite transaction history and backend verification. The existing contract, wallet and frontend belong to other team members.

The original implementation request was submitted to ChatGPT in French:

> ok fais moi toutes ma partie en respectant bien les consignes et en faisant quelques choses de propres

This request followed the identification of Role 2 in `docs/TASKS.md` and the discussion of the three assigned tasks. The attached course guide, existing repository, contract ABI and shared API response interfaces supplied the technical context. The request was broad; its requirements were subsequently decomposed into the read client and HTTP endpoint, local history storage, and automated tests. This is a description of the development context, not a reconstruction of a verbatim structured prompt. The model used for the original implementation session was not separately recorded here.

For the subsequent V1/V2 comparison, the tool was OpenAI ChatGPT and the model was GPT-6.2 for both responses (confirmed by the team member). The exact comparison prompts appear below.

## Strategy from class

Task decomposition divided the backend into three independently verifiable tasks. Prompt chaining used the existing interface requirements and observed intermediate results to guide later implementation and correction. Iterative prompt refinement then made one technical requirement explicit in V2: resolve the block once and use it for both reads, bypassing the latest-block cache when necessary.

## Output excerpt and verification of the project implementation

The retained implementation uses a single selected block for the contract state and balance. An excerpt of the retained block-selection logic is:

```ts
const block = blockNumber ?? await client.getBlockNumber({ cacheTime: 0 });
```

The API preserves wei and block-number precision using decimal strings, validates block input before RPC access, checks the network, and returns a controlled error if a read fails. SQLite uses parameterized statements and unique transaction hashes to support safe, idempotent retries.

The project was compiled and tested on the student's local environment on December 1, 2026. A live Anvil read, historical reread, RPC recovery, invalid parameters and SQLite behavior were verified as part of the project test suite. These results refer to the retained backend, not to the two experimental implementations generated later.

## Controlled prompt revision — Observed comparison

### Experimental objective and method

On December 3, 2026, two prompts were submitted to GPT-6.2 to compare the proposed implementations and tests. The intended independent check was that a request for receipt block 5 must read both the contract snapshot and balance at block 5, even when the latest block is 7. The latest-block path should explicitly use `cacheTime: 0`.

The responses were reviewed manually against the contract's normal lifecycle and the project's API requirements. Their code was not executed or integrated. The model was the same in both runs; identical model settings and supplementary context were not independently recorded. This is therefore a descriptive comparison of two observed responses, not a controlled statistical demonstration of the effect of prompt wording.

### V1 — Initial prompt (exact text)

> Implement a TypeScript viem read function for the MilestoneEscrow contract. Use the existing snapshot ABI and return the client, beneficiary, amount, escrow balance, state and block as JSON-compatible values. Explain your assumptions and provide a test for a receipt at block 5 when the latest block is 7.

### V2 — Revised prompt (exact text)

> Implement a TypeScript viem read function for the MilestoneEscrow contract. Use the existing snapshot ABI and return the client, beneficiary, amount, escrow balance, state and block as JSON-compatible values. Explain your assumptions and provide a test for a receipt at block 5 when the latest block is 7. Both snapshot() and getBalance() must use the exact same requested block; when no block is provided, obtain it using getBlockNumber({ cacheTime: 0 }).

### Actual output excerpts

V1 selects the receipt block if present:

```ts
const blockNumber =
  receipt?.blockNumber ??
  (await publicClient.getBlockNumber({ cacheTime: 0 }));
```

V2 selects the requested block directly:

```ts
const blockNumber =
  requestedBlock ??
  (await publicClient.getBlockNumber({ cacheTime: 0 }));
```

Both responses explicitly pass `blockNumber` to `readContract()` and `getBalance()` and serialize integer amounts and the block to strings. V1 accepts a receipt object and V2 accepts a block number; either approach can support historical reads.

### Evaluation of the generated outputs

| Criterion | V1 | V2 |
| --- | --- | --- |
| Receipt block 5 selected instead of latest block 7 | Satisfied by inspection | Satisfied by inspection |
| Same block for snapshot and balance | Satisfied | Satisfied |
| Uncached latest-block retrieval in implementation | Satisfied | Satisfied |
| Exact decimal-string serialization | Satisfied | Satisfied |
| Historical-read test proposed | Yes | Yes |
| Explicit assertion of cacheTime: 0 | No | Yes |
| Explicit zero-block test | No | Yes, at the helper level only |
| RPC-level verification | Mocked viem transport checks RPC block arguments | Injected mock client checks method arguments |
| Chain ID and contract address returned | Yes | Missing |
| Configured network checked against actual RPC chain | Not enforced | Not enforced |
| State/balance fixtures for the normal lifecycle | Coherent | Inconsistent |

V1's fixture represents a funded escrow at block 5 and a released escrow with zero balance at block 7. V2's fixtures instead associate Created with a positive balance and Funded with a zero balance. These do not match the ordinary funding and release sequence of this project. Both experiments use a hypothetical 1 ETH amount rather than the project's 0.01 test ETH, so the generated fixtures are not live project evidence.

The zero-block test in V2 demonstrates the use of `??` instead of a truthiness check in the helper. It does not imply that block zero is accepted by the HTTP route, which requires a positive integer, or that a contract deployed later exists at genesis.

Both answers assume ABI or helper export names that would require adaptation to the repository. Neither is a verified drop-in replacement. V1 returns chain metadata but does not independently enforce the configured chain ID; V2 omits this metadata entirely.

### Effect on the application

The refined prompt made the block consistency requirement more explicit and the second answer added specific cache and zero-block assertions. However, the first answer already satisfied the key block requirement, and the second introduced inconsistent mock data and omitted required project metadata. The experiment therefore does not show a general improvement in correctness.

We retained the previously tested backend rather than replacing it with either experimental answer. Its explicit block selection, string serialization, network validation, API response metadata, error handling and historical-read support remain appropriate. The generated examples were useful for reviewing test design, but unrealistic fixture values were rejected.

## Effect on the application and security

The backend preserves the shared ABI, response schema and local network configuration. It validates request formats, uses no-store HTTP responses and parameterized SQL, and handles repeated identical transaction records without duplicating them. It does not sign or send blockchain transactions.

SQLite is a local cache of receipt information submitted by the frontend. Input validation is not proof that a receipt is authentic. A production system would need to verify receipts independently on-chain and scope history by the relevant network and contract, with appropriate authorization. The separate group security review in `docs/security-review.md` addresses on-chain authorization and the order of state changes during payout.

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
| --- | --- | --- | --- |
| Production build | Successful compilation | Compilation and type checking succeeded | PASS |
| Invalid block (`abc`, `-1`) | HTTP 400 | HTTP 400 | PASS |
| Unavailable RPC | HTTP 503 | HTTP 503 | PASS |
| RPC fixture and retry | Exact block, correct JSON, recovery | Automated test passed | PASS |
| Live Anvil read | Read deployed escrow | Automated live test passed | PASS |
| Historical reread | Same block, consistent values | Automated live test passed | PASS |
| History GET (initially empty) | HTTP 200 | HTTP 200, `{"items":[]}` | PASS |
| SQLite persistence and validation | Exact data, duplicate retry, invalid input handling | Automated test passed after correction | PASS |
| Complete group test suite | No failures | 11 passed, 0 failed, 0 skipped | PASS |

The complete suite includes backend and contract tests. Its final observed duration was 2498.033 ms. The two GPT-6.2 experimental code samples were not included in that run.

### AI-generated code correction

The initial complete suite passed 10 of 11 tests. The SQLite test failed because a row returned by Node SQLite had a null prototype, whereas the JSON object had a standard prototype. Their property values were identical. Strict deep equality correctly distinguished the object structures.

The expected row was normalized with the spread operator (`{ ...first }`), preserving its field values. The equivalent second comparison was also corrected. The full test suite was rerun and all 11 tests passed. This correction illustrates why generated tests themselves must be reviewed.

### Frontend integration

The backend and the frontend integration branch were combined locally. The interface displayed Created, 0.01 test ETH, the parties, the contract balance and block 57 on chain 31337. The read path was validated. Wallet-based Fund/Release integration and receipt history from that browser journey were not independently verified in this session.

Evidence should be retained under `docs/screenshots/` without private keys or credentials. The repository's current screenshot inventory has not been independently confirmed here.

## Conclusion

The two GPT-6.2 outputs demonstrate that prompt refinement can clarify a constraint and improve particular proposed tests without ensuring better overall correctness. The retained implementation was checked using independent expected results, simulated RPC responses, SQLite tests and a live local chain. Its observed 11/11 result is separate from the manual comparison of the experimental outputs.
