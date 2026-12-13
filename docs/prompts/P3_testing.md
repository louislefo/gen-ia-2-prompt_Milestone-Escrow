# Prompt P3 - MetaMask Wallet Integration and Recovery Testing

## Prompt and Project Task

- Model / Tool used: OpenAI ChatGPT (GPT-6.2) with Node.js 24, viem, and local Anvil.
- Task: Implement the MetaMask wallet flow and recovery verification for Subject 5 (Role 3: `src/lib/wallet/metaMask.ts` and `src/components/WalletControls.tsx`).
- Exact prompt:
  "Implement Role 3 from docs/TASKS.md and docs/SCENARIOS_AND_UI.md using task decomposition in three steps: (1) connect MetaMask with viem custom(window.ethereum) and verify Chain ID 31337 and the selected account before any write; (2) implement fundEscrow and releaseEscrow with waitForTransactionReceipt and a pending transaction hash callback; (3) handle EIP-1193 error code 4001 so cancelling in MetaMask shows Fund cancelled or Release cancelled while preserving the last confirmed escrow state, and verify all scenarios against local Anvil."

## Type or Strategy from Class

- Technique: Task decomposition combined with a scenario-based verification checklist (Scenarios A through F from docs/SCENARIOS_AND_UI.md).
- Why it suited the task: Separating wallet approval, transaction inclusion, and state refresh prevented false UI updates and paired each action with a verifiable outcome (receipt status and block number, unchanged nonce on cancellation, or explicit recovery message).

## Output and Verification

- Wallet connection calls `requestAddresses()` and verifies Chain ID `31337` and the selected account before submission.
- The UI displays the submitted hash while waiting for `waitForTransactionReceipt` and forwards the confirmed action, hash, block number, status, signer, and amount in wei through the `WalletControls` `onReceipt` callback.
- Injecting a provider error with code `4001` verified that a rejected release produces no transaction hash and leaves the nonce, state, and balance unchanged.
- See `../verification-log.md` for the live Anvil results and remaining browser screenshots.

## Effect on the Application

- Preserved the last confirmed escrow snapshot when signing is cancelled.
- Enforced read-only roles for beneficiary and observer accounts and blocked writes on the wrong network.
- Kept snapshot refresh and SQLite history persistence cleanly separated for Role 4 (`src/app/page.tsx`).
