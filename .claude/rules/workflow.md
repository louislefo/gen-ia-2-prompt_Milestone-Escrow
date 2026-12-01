# Claude Workflow Rules

1. Check which pair owns the files you are about to modify (Pair A: contracts, blockchain, db, api; Pair B: frontend, components, wallet).
2. Respect the shared contract ABI in contracts/abi.ts. Do not change function signatures without updating both Pair A and Pair B.
3. For Solidity edits, enforce Checks-Effects-Interactions in release(): set State.Released before calling payable(beneficiary).call{value: amount}("").
4. For API routes, validate Chain ID 31337, handle BigInt serialization as decimal strings, and return HTTP 503 with a clear error message if Anvil is unreachable.
5. For frontend wallet actions, always check the connected account and chain ID 31337 before calling writeContract.
6. Never commit .env.local or ./data/escrow.db.
