# Prompt P3 - Boundary and Recovery Testing

## Prompt and Project Task

- Model / Tool used: Codex (GPT-6), Node.js 24, viem, and Anvil.
- Task: Implement and verify the MetaMask wallet and QA assignment for Baptiste Julie in docs/TASKS.md.
- Exact follow-up prompt: “il faut que tu fasses la partie de Baptiste JULIE”

## Type or Strategy from Class

- Technique: Scenario-based verification checklist using scenarios A through F as acceptance criteria.
- The checklist pairs each action with a verifiable outcome: a receipt and its block, an unchanged balance or nonce, or an explicit recovery state.

## Output and Verification

- Wallet connection requests the selected account. Before submission, the wallet checks the chain ID and selected account.
- The UI displays the submitted hash while waiting for the receipt. The page integration receives the action, receipt hash, block number, status, signer, and amount in wei through the WalletControls onReceipt callback.
- Injecting a provider error with code 4001 verified that a rejected release produces no hash and leaves the transaction nonce, state, and balance unchanged.
- See ../verification-log.md for the live Anvil results and outstanding browser checks.

## Effect on the Application

- Kept the last confirmed escrow snapshot when signing is cancelled.
- Added read-only roles for beneficiary and observer accounts and blocked writes on the wrong network.
- Kept snapshot refresh and SQLite history persistence with the page integration assigned to Role 4.
