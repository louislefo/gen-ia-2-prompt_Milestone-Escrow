# How to Use and Test Live - Milestone Escrow (Subject 5)

This guide explains how any teammate (or evaluator) can start the application locally on Anvil, connect MetaMask, and verify every feature and recovery scenario in less than 5 minutes.

No real money or testnet faucet is needed. Everything runs 100 percent locally on Anvil (Chain ID 31337).

---

## 1. Prerequisites

1. Node.js 24 LTS and npm (`node --version` should show `v24.x`).
2. Foundry (`anvil` and `cast`).
   - On Windows: install via Git Bash with `curl -L https://foundry.paradigm.xyz | bash`, then run `~/.foundry/bin/foundryup`.
   - On macOS/Linux: run `curl -L https://foundry.paradigm.xyz | bash` and `foundryup`.
3. MetaMask browser extension installed in a dedicated browser profile for class (never use a wallet holding real funds).

---

## 2. Step-by-Step Local Live Setup

### Step 1 - Get the latest code and install packages
```bash
git checkout main
git pull origin main
npm install
```

### Step 2 - Start the local Anvil blockchain (Terminal 1)
Leave this terminal open while using the application.

Windows PowerShell:
```powershell
& "$env:USERPROFILE\.foundry\bin\anvil.exe" --chain-id 31337
```

macOS / Linux / Git Bash:
```bash
anvil --chain-id 31337
```

Important: Anvil prints 10 test accounts and private keys in Terminal 1. These are public development keys for local Anvil only. Never put them in screenshots, reports, or Git commits.

### Step 3 - Deploy the MilestoneEscrow contract (Terminal 2)
```bash
npm run contract:deploy
```

This compiles `contracts/MilestoneEscrow.sol` (Solidity 0.8.24) and deploys it with:
- Client: Anvil Account 0 (`0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`)
- Beneficiary: Anvil Account 1 (`0x70997970C51812dc3A010C7d01b50e0d17dc79C8`)
- Agreed Amount: `0.01` test ETH (`10000000000000000` wei)

Copy the `ESCROW_ADDRESS` printed at the end (usually `0x5fbdb2315678afecb367f032d93f642f64180aa3` on a fresh Anvil node).

### Step 4 - Configure `.env.local`
Copy `.env.example` to `.env.local` and paste the deployed contract address:

Windows PowerShell:
```powershell
Copy-Item .env.example .env.local
```

macOS / Linux:
```bash
cp .env.example .env.local
```

Edit `.env.local` so it looks like this:
```dotenv
RPC_URL=http://127.0.0.1:8545
CHAIN_ID=31337
ESCROW_ADDRESS=0x5fbdb2315678afecb367f032d93f642f64180aa3
SQLITE_PATH=./data/escrow.db
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_ESCROW_ADDRESS=0x5fbdb2315678afecb367f032d93f642f64180aa3
```

Never commit `.env.local` (it is ignored by `.gitignore`).

### Step 5 - Configure MetaMask for Local Anvil
1. Open MetaMask -> Networks -> Add a custom network:
   - Network name: `Local Anvil`
   - Default RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency symbol: `ETH`
2. Select `Local Anvil` as your active network in MetaMask.
3. Import Anvil Account 0 (Client) using Private Key `(0)` printed in Terminal 1. You should see `10000 ETH` (local fake test ETH).
4. Optional: import Anvil Account 1 (Beneficiary) using Private Key `(1)` if you want to verify the read-only Beneficiary view and watch its balance increase by `0.01` test ETH after release.

### Step 6 - Start the Next.js application (Terminal 2)
```bash
npm run dev
```

Open `http://127.0.0.1:3000` in your browser.

---

## 3. Live Verification Checklist (Scenarios A to E)

Run through these checks in order to confirm everything works end to end:

1. **Initial Load (`Created`)**:
   - The page displays `Created`, agreed amount `0.01 test ETH`, contract balance `0 test ETH`, Client address, Beneficiary address, Chain `31337`, and Block number.
   - Click `Connect MetaMask` and select Account 0 (`Client`).
   - Verify the `Fund 0.01 test ETH` button appears.

2. **Scenario B - Wallet Cancellation Recovery (Test before confirming)**:
   - Click `Fund 0.01 test ETH`, then click **Reject / Cancel** in MetaMask.
   - Expected: Amber banner shows `"Fund cancelled. No transaction was submitted. You can try again."` State stays `Created`, and no row is added to the history table.

3. **Scenario A (Part 1) - Fund the Milestone**:
   - Click `Fund 0.01 test ETH` and **Confirm** in MetaMask.
   - Expected: Banner shows `Pending` with the transaction hash, then updates to `Funded`. Contract balance becomes `0.01 test ETH`, a `Fund / Success` receipt appears in the SQLite Transaction Receipt History table, and the `Release 0.01 test ETH` button appears.

4. **Scenario B (Part 2) - Cancel Release Recovery**:
   - Click `Release 0.01 test ETH`, then click **Reject / Cancel** in MetaMask.
   - Expected: Amber banner shows `"Release cancelled. No transaction was submitted. You can try again."` State stays `Funded`.

5. **Scenario C - Beneficiary Read-Only Check (Optional)**:
   - Switch MetaMask to Account 1 (`Beneficiary`).
   - Expected: UI shows `Beneficiary (read-only)` and hides the `Release` button. Switch back to Account 0 (`Client`).

6. **Scenario D - Wrong Network Check**:
   - Switch MetaMask to Ethereum Mainnet or Sepolia.
   - Expected: Red banner shows `"Wrong network detected. Switch MetaMask to Local Anvil (Chain ID 31337)."` and action buttons are hidden. Switch back to `Local Anvil`.

7. **Scenario A (Part 2) - Release the Payment**:
   - With Account 0 on `Local Anvil`, click `Release 0.01 test ETH` and **Confirm** in MetaMask.
   - Expected: State updates to `Released`, contract balance returns to `0 test ETH`, Account 1 balance increases by `0.01` test ETH, and the `Release / Success` receipt is saved in the SQLite History table.

8. **Scenario E - Anvil Offline Recovery (`HTTP 503`)**:
   - Stop Anvil in Terminal 1 (`Ctrl + C`).
   - Click `Refresh` on the page.
   - Expected: Stale escrow controls disappear and a red banner shows `"Escrow read unavailable"` with a `Retry` button.
   - Restart Anvil (and redeploy if needed), then click `Retry` to recover.

---

## 4. Running Automated Tests

With Anvil running in Terminal 1 and the contract deployed:

Windows PowerShell:
```powershell
$env:RPC_URL="http://127.0.0.1:8545"
$env:CHAIN_ID="31337"
$env:ESCROW_ADDRESS="0x5fbdb2315678afecb367f032d93f642f64180aa3"
$env:RUN_ANVIL_API_TEST="1"
npm test
```

Expected: `11` tests pass, `0` failed, `0` skipped.

---

## 5. Common Troubleshooting

- **MetaMask says "Nonce too high" after restarting Anvil**:
  Because restarting Anvil resets the local blockchain to block 0 while MetaMask remembers previous nonces, open MetaMask -> Settings -> Advanced -> **Clear activity tab data** (or Reset account activity), then retry.
- **Page says "Escrow read unavailable"**:
  Check that Anvil is running in Terminal 1 (`anvil --chain-id 31337`) and that `.env.local` has the current `ESCROW_ADDRESS` from `npm run contract:deploy`.
- **Fresh demo reset**:
  Stop Anvil, delete `./data/escrow.db` if you want an empty SQLite history table, restart Anvil, run `npm run contract:deploy`, update `.env.local` if the address changed, and clear MetaMask activity tab data.
- **A transaction stays "Pending" after restarting Anvil**:
  MetaMask reuses the nonce cached from the previous run. After every Anvil restart, clear the MetaMask activity data (or re-import Account 0) before signing.
- **Receipts are not saved after restarting Anvil**:
  A restarted Anvil replays the same transaction hashes and the `tx_history` table refuses duplicates. After every Anvil restart, move the old database aside, for example `mv data/escrow.db data/escrow-old.db`.
