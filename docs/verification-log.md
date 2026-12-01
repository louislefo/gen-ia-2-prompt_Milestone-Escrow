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
| Recovery (MetaMask) | Cancel wallet request before signing | Show cancellation message. No tx submitted; last confirmed state stays visible. | Verified live in browser with MetaMask for both Fund and Release cancellation (`Fund cancelled` and `Release cancelled` amber banners, 0 tx submitted, last confirmed state preserved). | Pass |
| Unavailable (API / UI) | Stop Anvil and click refresh | API returns HTTP `503`; UI shows read unavailable and retry action. | Verified live by Aurelien Juvin: with Anvil stopped, `GET /api/escrow` returned HTTP `503`, UI showed red `"Escrow read unavailable"` banner + `Retry` button while keeping SQLite receipts visible; restarting Anvil and clicking `Retry` restored the verified state. | Pass |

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

### Live End-to-End Browser Verification (All 4 Roles Integrated on main - December 1, 2026)

- Environment: `anvil 1.10.1` (`Chain ID 31337`), `Next.js 15.5.29`, `Node.js 24.21.0`, `viem 2.58.8`, MetaMask browser extension (`Local Anvil`, Account 0 = `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`).
- Contract deployed at Block `1`: `0x5FbDB2315678afecb367f032d93F642f64180aa3` (tx `0x8e8af575e60df8ff2d0218866d7ca8d0923658062d06d15200164eb41e8c1771`, `700,182` gas).

| Live Check | Observed On-Chain / API Evidence | UI and SQLite Evidence | Screenshot | Status |
| :--- | :--- | :--- | :--- | :--- |
| Wrong Network (Scenario D) | MetaMask on Ethereum Mainnet before switching to Local Anvil | Red alert `"Wrong network detected. Switch MetaMask to Local Anvil (Chain ID 31337)."` Action buttons blocked. | Verified live | Pass |
| Cancel Fund (Scenario B) | 0 transactions sent to Anvil; block stayed at `1` | Amber banner `"Fund cancelled. No transaction was submitted. You can try again."` State stayed `Created`. | `docs/screenshots/live/live-fund-cancelled.png` | Pass |
| Fund `0.01` test ETH (Scenario A1) | Tx `0xe502d9c3c784f814c19fcca9087cbd57bedeea2b5b8271286a60a1411f3f8914`, Block `2`, `45,245` gas; `GET /api/escrow?block=2` (`200`), `POST /api/history` (`200`) | State updated to `Funded`, contract balance `0.01 test ETH`, banner `"Fund confirmed at block 2."`, `1 saved in local SQLite` (`Fund / Success`). | `docs/screenshots/live/live-funded-block2.png`, `docs/screenshots/live/live-sqlite-receipt.png` | Pass |
| Cancel Release (Scenario B) | 0 transactions sent to Anvil; block stayed at `2` | Amber banner `"Release cancelled. No transaction was submitted. You can try again."` State stayed `Funded`, balance `0.01 test ETH`, `1 saved in local SQLite`. | `docs/screenshots/live/live-release-cancelled.png` | Pass |
| Release `0.01` test ETH (Scenario A2) | Tx `0xa86e3c4dd5bf65e2e7b20bd24bd345854f47eae2b709dfd4722395602decc048`, Block `3`, `37,755` gas; `GET /api/escrow?block=3` (`200`), `POST /api/history` (`200`) | State updated to `Released` (`Milestone completed.`), contract balance `0 test ETH`, banner `"Release confirmed at block 3."`, `2 saved in local SQLite`. | `docs/screenshots/live/live-released-block3.png` | Pass |
| Offline Recovery (`HTTP 503`, Scenario E) | Stop Anvil -> `GET /api/escrow` returns `503`; restart Anvil -> `Retry` returns `200` | Red banner `"Escrow read unavailable"` + `Retry` button, stale actions cleared, SQLite receipts kept visible; `Retry` restores verified state. | `docs/screenshots/live/live-offline-503.png`, `docs/screenshots/live/live-after-retry.png` | Pass |
| Automated Full Suite (`main`) | `RUN_ANVIL_API_TEST=1 npm test` + `npm run build` | `11/11` tests passed (`0` failed, `0` skipped); Next.js build succeeded in `4.9s`. | `docs/screenshots/backend/backend-tests-passed.png` | Pass |

Note on Anvil RPC logs: the reverted `eth_call` probes (`0x01ffc9a7`, `0x95d89b41`, `0x313ce567`, `0x70a08231`) logged by Anvil during MetaMask signing are normal automatic ERC-20 / ERC-721 / ERC-1155 metadata checks issued by MetaMask and do not affect `MilestoneEscrow` execution.

### Verification Status Summary

All required Subject 5 acceptance checks (Normal, Boundary, Invalid, Wallet Cancellation Recovery, and Offline/Retry Recovery) are verified and marked `Pass` with live screenshots and automated tests.
