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
| Unavailable (API / UI) | Stop Anvil and click refresh | API returns HTTP `503`; UI shows read unavailable and retry action. | [Pending Role 2 and Role 4 integration check] | Pending |

## Correction and Retest Record

- Failure observed: During the first run of `tests/escrow.contract.test.ts` on Anvil, the three revert boundary tests (`1` wei fund, wrong signer fund, wrong signer release) failed with `AssertionError: Missing expected rejection`. Calling `walletClient.writeContract(...)` with an unlocked Anvil JSON-RPC account returned a transaction hash instead of throwing, because Anvil mined the reverting transaction into a block with `receipt.status === "reverted"`.
- Fix applied: Added `assertContractCallReverts()` in `tests/escrow.contract.test.ts`, which verifies both (1) `publicClient.simulateContract(...)` rejects with the exact Solidity `require()` message, and (2) an on-chain call produces `receipt.status === "reverted"`. This directly confirms CM4 Slide 20 ("A transaction hash alone cannot tell you whether execution succeeded").
- Retest result: Re-ran `npm test` against live Anvil (`Chain ID 31337`): `8/8` tests passed in `6.04s`, and `npm run build` compiled cleanly with zero TypeScript errors.
