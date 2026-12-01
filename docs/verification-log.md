# Product Verification Log (Subject 5: Milestone Escrow)

## Contract and Automated Anvil Verification (Role 1 - Louis Le Forestier)

- Local Anvil version: `anvil 1.10.1`, Chain ID `31337`, RPC `http://127.0.0.1:8545`
- Sample deployment (`npm run contract:deploy`):
  - Contract address: `0x5fbdb2315678afecb367f032d93f642f64180aa3`
  - Deployment tx hash: `0x8e8af575e60df8ff2d0218866d7ca8d0923658062d06d15200164eb41e8c1771`
  - Block number: `1`
  - Initial `snapshot()`: client = `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`, beneficiary = `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`, amount = `10000000000000000` wei (`0.01` test ETH), state = `Created (0)`

| Case Type | Input or Event | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Normal (Contract) | Fund `0.01` test ETH, then release | State moves `Created` -> `Funded` -> `Released`. Beneficiary receives `0.01` test ETH. | Automated test (`npm test`): `fundReceipt.status === "success"`, state `Funded`, balance `0.01` ETH; `releaseReceipt.status === "success"`, state `Released`, balance `0`, beneficiary delta == `+0.01` ETH. | Pass |
| Boundary (Contract) | Wrong signer (Account 1) calls `fund()` or `release()`, or client calls second `release()` | Contract reverts. State and escrow balance stay unchanged. | Reverted with `"Only client can fund"`, `"Only client can release"`, and `"Escrow is not in Funded state"`. State and balance unchanged. | Pass |
| Invalid (Contract) | Client funds with `1` wei instead of `0.01` test ETH | Contract reverts. State stays `Created` and escrow balance stays `0`. | Reverted with `"Exact agreed amount required"`. State stayed `Created` and balance stayed `0`. | Pass |
| Boundary (Constructor) | Deploy with zero address, identical parties, or `0` amount | Deployment reverts. | All 3 invalid deployments rejected on Anvil. | Pass |
| Recovery (MetaMask) | Cancel wallet request before signing | Show cancellation message. No tx submitted; last confirmed state stays visible. | [Pending Role 3 manual MetaMask check] | Pending |
| Unavailable (API / UI) | Stop Anvil and click refresh | API returns HTTP `503`; UI shows read unavailable and retry action. | With Anvil stopped, `GET /api/escrow` returned HTTP `503` with `{ "error": "Escrow read unavailable" }`. The page showed the red banner with `Retry`, replaced the status view with `Unavailable`, and offered no action. After Anvil restarted, `Retry` restored the `Released` snapshot at block `17`. See the Role 4 section below. | Pass |

### Correction and Retest Record (Role 1)

- Failure observed: During the first run of `tests/escrow.contract.test.ts` on Anvil, the three revert boundary tests (`1` wei fund, wrong signer fund, wrong signer release) failed with `AssertionError: Missing expected rejection`. Calling `walletClient.writeContract(...)` with an unlocked Anvil JSON-RPC account returned a transaction hash instead of throwing, because Anvil mined the reverting transaction into a block with `receipt.status === "reverted"`.
- Fix applied: Added `assertContractCallReverts()` in `tests/escrow.contract.test.ts`, which verifies both (1) `publicClient.simulateContract(...)` rejects with the exact Solidity `require()` message, and (2) an on-chain call produces `receipt.status === "reverted"`. This directly confirms CM4 Slide 20 ("A transaction hash alone cannot tell you whether execution succeeded").
- Retest result: Re-ran `npm test` against live Anvil (`Chain ID 31337`): `8/8` tests passed in `6.04s`, and `npm run build` compiled cleanly with zero TypeScript errors.

## MetaMask Wallet and QA (Role 3 - Baptiste Julie)

The local checks used Anvil 1.7.1 on chain 31337 and the repository contract compiled with Solidity 0.8.24. Browser wallet requests were exercised through an injected EIP-1193 test provider that forwarded transaction calls to Anvil.

| Scenario | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- |
| A. Fund and release | Created → Funded → Released. Beneficiary receives 0.01 test ETH. | Both writes returned successful receipts and matching submission hashes. Reads at each receipt block returned the expected state and balance. Beneficiary balance increased by 0.01 test ETH. | Anvil passed. Browser flow and SQLite history pending. |
| B. Reject the release before signing | Show Release cancelled and preserve the Funded state. | The injected nested 4001 was recognized. No submission hash was emitted. The client nonce, Funded state, and 0.01 test ETH escrow balance stayed unchanged. | Anvil and provider simulation passed. Browser banner pending. |
| C. Non-client connected | Beneficiary and observer are read-only. | Switching the selected account to the beneficiary blocked submission with the previous client address. The contract also rejected writes from the beneficiary. | Provider and contract checks passed. Browser role display pending. |
| D. Wrong wallet network | Block writes outside local Anvil. | The provider reported chain ID 1. The wallet surfaced the Local Anvil message and made zero send requests. | Provider check passed. Browser network switch pending. |
| E. Local RPC offline | Return HTTP 503 and offer Retry that restores the state. | With Anvil stopped, GET /api/escrow returned HTTP 501 from the Role 2 placeholder. Role 4 still needs to provide the verified snapshot to WalletControls. | Blocked by API and page integration. |
| F. Contract boundaries | Reject 1 wei, non-client writes, and a second release. | Anvil simulations rejected all four calls with the expected contract reasons. Subsequent reads showed unchanged state and balance. | Anvil passed. |

### Correction and Retest Record (Role 3)

- Failure observed: TypeScript rejected passing payable and nonpayable ABI calls to viem as one union of arguments.
- Fix applied: Pass the fund and release contract parameters separately and include value only when funding.
- Retest result: TypeScript passed. The two existing repository tests passed. The production build and live Anvil wallet and boundary checks passed.

### Browser Evidence Pending

When the escrow and history routes and the page integration are available, repeat scenarios A–E in a dedicated MetaMask test profile. Use Anvil account 0 as client and account 1 as beneficiary. Capture Created, Pending with the transaction hash, Funded, Release cancelled, Released, and HTTP 503 Offline in docs/screenshots/. Keep all test keys outside the captured area. For Pending, pause automatic mining on the local node, submit through MetaMask, capture the pending state, then mine and resume automatic mining.

## Frontend Page Integration on Live Anvil (Role 4 - Aurelien Juvin)

The checks used `main` after pull requests #4, #6, #7 and #8 were merged, Anvil `1.10.1` on chain `31337`, the contract deployed with `npm run contract:deploy` at `0x5fbdb2315678afecb367f032d93f642f64180aa3`, and the page served by `npm run dev` on port `3000`.

- `npm run build` compiled without errors.
- `npm test` with Anvil running and `RUN_ANVIL_API_TEST=1`: `11/11` tests passed, none skipped.

Method and limit: the browser used for these checks has no MetaMask extension. `fund()` and `release()` were sent with `cast send --unlocked` from the client account (Anvil Account 0), and each receipt was saved with `POST /api/history` using the same JSON body that `src/app/page.tsx` sends. The page then read the real API and the real SQLite file. The steps that need MetaMask (Pending banner with the transaction hash, cancellation, wrong network, role labels) are not covered here.

| Step | Expected Result | Observed Result | Screenshot | Status |
| :--- | :--- | :--- | :--- | :--- |
| Load the page after deployment | State `Created`, balance `0`, empty history. | `Created`, contract balance `0 test ETH`, read at block `15`, "No receipts yet". | `ui-live-created.png` | Pass |
| `fund()` with `0.01` test ETH, then reload | State `Funded`, balance `0.01` test ETH, one receipt. | Tx `0x890405371adabd1d559b0e5c37db3f7c6264a732b7d6c55771048bb814e07c45`, block `16`, status `success`. `GET /api/escrow?block=16` returned `Funded` with `escrowBalanceWei` `10000000000000000`. The page showed `Funded`, `0.01 test ETH`, and the `Fund` receipt. | `ui-live-funded.png` | Pass |
| `release()`, then reload | State `Released`, balance `0`, beneficiary receives `0.01` test ETH, two receipts. | Tx `0x1ca5756c177298958af7018a5926e2f90ece6b647c8ec6e231295ee06c487422`, block `17`, status `success`. `GET /api/escrow?block=17` returned `Released` with balance `0`. Beneficiary balance increased by exactly `10000000000000000` wei. The page showed `Released`, "Milestone completed.", and both receipts. | `ui-live-released.png` | Pass |
| Stop Anvil, click `Refresh` | HTTP `503`, recovery banner with `Retry`, no action offered. | `GET /api/escrow` returned `503`. The page showed "Escrow read unavailable. Start Anvil on port 8545 and click Retry.", the `Unavailable` view, and kept the two SQLite receipts visible. | `ui-live-offline.png` | Pass |
| Restart Anvil, click `Retry` | The verified state loads again. | Anvil restarted with the saved chain state (`anvil_dumpState` and `anvil_loadState`). `Retry` cleared the banner and showed `Released` at block `17`. | `ui-live-after-retry.png` | Pass |
| Scenarios A to D through MetaMask | Pending banner, cancellation message, read-only roles, wrong network message. | Not run in this session. | None | Pending |

The older `ui-fixture-*.png` screenshots were rendered with sample API data before the API was merged. The `ui-live-*.png` screenshots above come from the real contract, API and SQLite store.
