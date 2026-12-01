# Scenarios and Visual UI Specification - Subject 5: Milestone Escrow

This document defines every user scenario required by the course guide and the visual interface design so the application is clear, intuitive, and easy to demonstrate live.

---

## 1. All Application Scenarios

### Scenario A - Main Happy Path (Client Funds then Releases)
1. Escrow is deployed on Anvil (`Chain ID 31337`) in state `Created` with agreed amount `0.01` test ETH (`client` = Anvil Account 0, `beneficiary` = Anvil Account 1).
2. Client opens the app, sees state `Created`, agreed amount `0.01 test ETH`, contract balance `0.00 test ETH`, and connects MetaMask with Account 0.
3. Because the connected wallet matches `client` and state is `Created`, the `Fund 0.01 test ETH` button is visible.
4. Client clicks `Fund 0.01 test ETH` and approves in MetaMask.
5. UI immediately displays a `Pending` banner with the transaction hash.
6. Once included, `waitForTransactionReceipt` returns `status: success` and `receipt.blockNumber`.
7. Frontend rereads `GET /api/escrow?block=<receipt.blockNumber>` and logs the receipt via `POST /api/history`.
8. UI updates to `Funded`, contract balance shows `0.01 test ETH`, receipt appears in the SQLite History table, and the `Release 0.01 test ETH` button becomes visible.
9. After reviewing the freelancer work, Client clicks `Release 0.01 test ETH` and approves in MetaMask.
10. UI displays `Pending`, then updates to `Released`, contract balance returns to `0.00 test ETH`, beneficiary receives `0.01 test ETH`, and the second receipt is saved in SQLite.

### Scenario B - Recovery: Wallet Cancellation Before Signing
1. Escrow is in state `Funded` (or `Created`).
2. Client clicks `Release 0.01 test ETH` (or `Fund 0.01 test ETH`).
3. Client clicks Reject / Cancel in MetaMask (EIP-1193 error code `4001`).
4. UI displays a clear amber warning banner: `"Release cancelled. No transaction was submitted. You can try again."`
5. No transaction hash is created, no SQLite entry is added, and the last confirmed state (`Funded`) stays visible.

### Scenario C - Beneficiary or Unrelated Account Connected (Read-Only Role)
1. User connects MetaMask with Anvil Account 1 (`beneficiary`) or Account 2.
2. UI shows a role badge (`Role: Beneficiary (Read-only)` or `Role: Observer (Read-only)`).
3. Neither `Fund` nor `Release` button is displayed.
4. Even if someone bypasses the UI and calls the contract directly, `MilestoneEscrow.sol` enforces `require(msg.sender == client)` on-chain and reverts.

### Scenario D - Wrong Network in MetaMask
1. User connects MetaMask while selected on Ethereum Mainnet or another chain instead of Anvil (`31337`).
2. UI shows an error banner: `"Wrong network detected. Switch MetaMask to Local Anvil (Chain ID 31337)."`
3. Action buttons (`Fund` / `Release`) are disabled until the chain ID is `31337`.

### Scenario E - Recovery: Local Anvil Node Unavailable
1. Anvil is stopped or unreachable.
2. User loads the page or clicks `Refresh`.
3. `GET /api/escrow` returns HTTP `503` with `{ error: "Escrow read unavailable" }`.
4. UI clears stale action controls, shows a red recovery banner `"Escrow read unavailable. Start Anvil on port 8545 and click Retry."`, and offers a `Retry` button.
5. When Anvil is restarted and the user clicks `Retry`, the verified on-chain state loads again.

### Scenario F - Contract Boundary Checks (Automated on Anvil)
1. Client attempts `fund()` with `1` wei instead of `0.01` test ETH -> contract reverts (`"Exact agreed amount required"`), state stays `Created`, balance stays `0`.
2. Wrong signer attempts `fund()` or `release()` -> contract reverts (`"Only client can fund"` / `"Only client can release"`), state and balance stay unchanged.
3. Client attempts a second `release()` after `Released` -> contract reverts (`"Escrow is not in Funded state"`).

---

## 2. Visual UI Layout Wireframe

Keep the interface clean, visual, and readable on a single page (desktop and laptop friendly for the live demo):

```text
+------------------------------------------------------------------------------+
|  MILESTONE ESCROW                               [Network: Anvil 31337]       |
|  Local DeFi Payment Protection                  [Connect MetaMask / 0xf3..22]|
+------------------------------------------------------------------------------+

+------------------------------------------------------------------------------+
|  [STATUS BANNER - Only visible when loading, pending, cancelled, or error]   |
|  Example: "Release cancelled. Escrow remains Funded. You can try again."     |
+------------------------------------------------------------------------------+

+------------------------------------------------------------------------------+
|  ESCROW PROGRESS                                          [ Badge: FUNDED ]  |
|                                                                              |
|   (1) Created  ================>  (2) Funded  ---------------->  (3) Released|
|    Done                            Active                         Waiting    |
|                                                                              |
|  +---------------------------+  +---------------------------+                |
|  | Agreed Milestone Amount   |  | Current Contract Balance  |                |
|  | 0.01 test ETH             |  | 0.01 test ETH             |                |
|  +---------------------------+  +---------------------------+                |
|                                                                              |
|  Client (Payer):         0xf39F...2266   [You - Client]                      |
|  Beneficiary (Payee):    0x7099...79C8                                       |
|  Contract Address:       0x5FbD...aa3                                        |
|  Verified Snapshot:      Chain 31337  |  Block #4  |  [Refresh State]        |
+------------------------------------------------------------------------------+

+------------------------------------------------------------------------------+
|  ACTIONS (Role-Aware Panel)                                                  |
|  Connected as Client (0xf39F...2266)                                         |
|                                                                              |
|  [ Release 0.01 test ETH to Beneficiary ]                                    |
|  Note: Releasing sends 0.01 test ETH on-chain. Gas is paid separately.       |
+------------------------------------------------------------------------------+

+------------------------------------------------------------------------------+
|  TRANSACTION RECEIPT HISTORY (Local SQLite)                                  |
|  Action   | Status   | Tx Hash         | Block | Amount        | Time        |
|  ---------+----------+-----------------+-------+---------------+-----------  |
|  FUND     | Success  | 0x8a4c...91fe   | #4    | 0.01 test ETH | 10:15:22    |
+------------------------------------------------------------------------------+
```

---

## 3. Visual States and Color Guide (Tailwind CSS)

| Element / State | Visual Style (Tailwind) | Meaning |
| :--- | :--- | :--- |
| State `Created` | Amber badge (`bg-amber-100 text-amber-800 border-amber-300`) | Milestone configured, awaiting client deposit. |
| State `Funded` | Blue badge (`bg-blue-100 text-blue-800 border-blue-300`) | `0.01` test ETH locked safely in contract. |
| State `Released` | Emerald badge (`bg-emerald-100 text-emerald-800 border-emerald-300`) | Payout completed to beneficiary; escrow closed. |
| Banner `Pending` | Indigo box (`bg-indigo-50 border-indigo-300 text-indigo-900`) + spinner | Transaction submitted; waiting for `waitForTransactionReceipt` (shows tx hash). |
| Banner `Cancelled` | Amber box (`bg-amber-50 border-amber-300 text-amber-900`) | User rejected wallet prompt; last confirmed state preserved. |
| Banner `Error / Offline` | Red box (`bg-red-50 border-red-300 text-red-900`) + `Retry` button | Node unreachable (503), wrong network, or reverted tx. |
| Banner `Success` | Emerald box (`bg-emerald-50 border-emerald-300 text-emerald-900`) | Action confirmed at `receipt.blockNumber` and logged in SQLite. |

---

## 4. Action Button Visibility Matrix

| Contract State | Connected Wallet | Visible Button | Message Shown |
| :--- | :--- | :--- | :--- |
| Any | Not connected | `Connect MetaMask` | Connect your Anvil test wallet to interact. |
| Any | Wrong chain (!= 31337) | None (disabled) | Switch MetaMask to Local Anvil (Chain ID 31337). |
| `Created` | `client` | `Fund 0.01 test ETH` | Deposit the exact agreed milestone amount into escrow. |
| `Funded` | `client` | `Release 0.01 test ETH` | Approve the milestone and release funds to the beneficiary. |
| `Created` or `Funded` | `beneficiary` | None | Connected as Beneficiary (read-only). Only the client can fund or release. |
| `Created` or `Funded` | Other address | None | Connected as Observer (read-only). |
| `Released` | Any | None | Milestone completed. No further actions are allowed. |
