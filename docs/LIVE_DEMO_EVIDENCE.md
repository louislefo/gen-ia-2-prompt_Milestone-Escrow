# Live Demo Evidence Log (Screenshots, Commands, and Node Logs)

This document records the complete live execution of `gen-ia-2-prompt_Milestone-Escrow` (Subject 5: Milestone Escrow) on December 1, 2026 with local Anvil, Next.js, SQLite (`node:sqlite`), and MetaMask.

All private keys and mnemonics printed by Anvil at startup are intentionally omitted.

---

## Step 1 - Start Local Anvil Node (Terminal 1)

Command:
```powershell
& "$env:USERPROFILE\.foundry\bin\anvil.exe" --chain-id 31337
```

Sanitized Anvil startup log:
```text
Anvil 1.10.1 (Chain ID: 31337)
Account (0) Client:      0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Account (1) Beneficiary: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
[Private keys and mnemonic omitted]
Listening on 127.0.0.1:8545
```

---

## Step 2 - Deploy MilestoneEscrow Contract (Terminal 2)

Command:
```powershell
npm run contract:deploy
```

Terminal output:
```text
MilestoneEscrow deployed successfully on local Anvil
Chain ID:         31337
Contract Address: 0x5fbdb2315678afecb367f032d93f642f64180aa3
Deploy Tx Hash:   0x8e8af575e60df8ff2d0218866d7ca8d0923658062d06d15200164eb41e8c1771
Block Number:     1
Client:           0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Beneficiary:      0x70997970C51812dc3A010C7d01b50e0d17dc79C8
Agreed Amount:    0.01 test ETH (10000000000000000 wei)
Initial State:    Created (0)
```

Matching Anvil block log:
```text
Transaction: 0x8e8af575e60df8ff2d0218866d7ca8d0923658062d06d15200164eb41e8c1771
Contract created: 0x5FbDB2315678afecb367f032d93F642f64180aa3
Gas used: 700182
Block Number: 1
Block Hash: 0xaaec9fa36caf541286719034995dfbd777440ce4a3131bab1fb57044a4a4e548
```

---

## Step 3 - Start Next.js Application and Connect MetaMask

Command:
```powershell
npm run dev
```

Next.js server log:
```text
Next.js 15.5.29
- Local:        http://localhost:3000
- Environments: .env.local
Ready in 3.9s
GET / 200
GET /api/history 200
GET /api/escrow 200
```

Observed UI: `Created` state at Block `1` (Chain `31337`), MetaMask connected on `Local Anvil` with Client Account 0 (`0xf39Fd6...b92266`), showing the `Fund 0.01 test ETH` button.

![Created state with MetaMask connected](./screenshots/live/live-created-connected.png)

---

## Step 4 - Recovery Scenario: Cancel Fund in MetaMask

Action: Click `Fund 0.01 test ETH`, inspect the MetaMask transaction prompt (`0.01 ETH` to `0x5FbDB231...80aa3` on `Local Anvil`), then click **Annuler (Cancel)**.

![MetaMask Fund prompt](./screenshots/live/live-fund-prompt.png)

Observed result:
- Anvil log: `0` transactions mined; chain remains at Block `1`.
- UI: Amber warning banner `"Fund cancelled. No transaction was submitted. You can try again."` State remains `Created` and SQLite history remains empty.

![Fund cancelled recovery state](./screenshots/live/live-fund-cancelled.png)

---

## Step 5 - Main Scenario (Part 1): Confirm Fund (0.01 test ETH)

Action: Click `Fund 0.01 test ETH` and click **Confirmer (Confirm)** in MetaMask.

Anvil transaction log (Block `2`):
```text
eth_sendRawTransaction
Transaction: 0xe502d9c3c784f814c19fcca9087cbd57bedeea2b5b8271286a60a1411f3f8914
Gas used: 45245
Block Number: 2
Block Hash: 0x3f1c72b5efebb09c1033c0151ca23d87f1c1c8253e2195b3ae77d2efa5838bfe
```

Next.js API log (reread at receipt block + SQLite persistence):
```text
GET /api/escrow?block=2 200 in 49ms
POST /api/history 200 in 37ms
GET /api/history 200 in 30ms
```

Observed result: State updates to `Funded`, contract balance is `0.01 test ETH`, green banner displays `"Fund confirmed at block 2."`, and the `Release 0.01 test ETH` button appears.

![Funded state confirmed at block 2](./screenshots/live/live-funded-block2.png)

SQLite Receipts table (`1 saved in local SQLite`):

![SQLite receipt saved for Fund](./screenshots/live/live-sqlite-receipt.png)

---

## Step 6 - Official Recovery Scenario: Cancel Release in MetaMask

Action: Click `Release 0.01 test ETH`, view the MetaMask confirmation prompt, then click **Annuler (Cancel)**.

![MetaMask Release prompt](./screenshots/live/live-release-prompt.png)

Observed result:
- Anvil log: `0` transactions mined; chain remains at Block `2`.
- UI: Amber warning banner `"Release cancelled. No transaction was submitted. You can try again."` State stays `Funded`, contract balance stays `0.01 test ETH`, and SQLite history stays at `1 saved in local SQLite`.

![Release cancelled recovery state](./screenshots/live/live-release-cancelled.png)

---

## Step 7 - Main Scenario (Part 2): Confirm Release to Beneficiary

Action: Click `Release 0.01 test ETH` and click **Confirmer (Confirm)** in MetaMask.

Anvil transaction log (Block `3`):
```text
eth_sendRawTransaction
Transaction: 0xa86e3c4dd5bf65e2e7b20bd24bd345854f47eae2b709dfd4722395602decc048
Gas used: 37755
Block Number: 3
Block Hash: 0xacea5e2a621f388e17cee7f15950452383970207a1128933444ad7a6f4a5d09e
```

Next.js API log (reread at receipt block + SQLite persistence):
```text
GET /api/escrow?block=3 200 in 82ms
POST /api/history 200 in 44ms
GET /api/history 200 in 34ms
```

Observed result: State updates to `Released` (`Milestone completed.`), contract balance returns to `0 test ETH`, beneficiary receives `0.01` test ETH, green banner displays `"Release confirmed at block 3."`, and SQLite shows `2 saved in local SQLite`.

![Released state confirmed at block 3](./screenshots/live/live-released-block3.png)

---

## Step 8 - Offline Recovery Scenario (Anvil Stopped -> HTTP 503 -> Retry)

Action: Stop local Anvil (`Ctrl + C`), click `Refresh`, verify the `HTTP 503` recovery banner and `Retry` button, then restart Anvil and click `Retry`.

Observed result (verified live by Aurelien Juvin):
- With Anvil offline: `GET /api/escrow` returns `503` `{ "error": "Escrow read unavailable" }`, stale action controls are cleared, and the red recovery banner with `Retry` appears while SQLite receipts remain visible.

![Offline HTTP 503 recovery banner](./screenshots/live/live-offline-503.png)

- After restarting Anvil and clicking `Retry`: the verified on-chain state is restored cleanly.

![State restored after Retry](./screenshots/live/live-after-retry.png)

---

## Step 9 - Automated Verification Suite on `main`

Command:
```powershell
$env:RPC_URL="http://127.0.0.1:8545"
$env:CHAIN_ID="31337"
$env:ESCROW_ADDRESS="0x5fbdb2315678afecb367f032d93f642f64180aa3"
$env:RUN_ANVIL_API_TEST="1"
npm test
npm run build
```

Observed result: `11/11` tests passed (`0` failed, `0` skipped) and Next.js production build succeeded in `4.9s`.

![Automated test suite passing](./screenshots/backend/backend-tests-passed.png)
