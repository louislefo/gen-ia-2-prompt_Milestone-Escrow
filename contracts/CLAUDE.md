# Claude Context - contracts/ (Role 1: Louis Le Forestier)

Branch naming: feat/contract-<task>
Never push directly to main. Always open a Pull Request for review.

## Responsibilities

- Maintain MilestoneEscrow.sol (Solidity 0.8.24).
- Maintain contracts/abi.ts so Role 2 and Role 3 can import the exact ABI.
- Verify deployment on local Anvil (Chain ID 31337) using Remix IDE.
- Verify all contract boundary conditions:
  1. Constructor rejects zero addresses, identical client/beneficiary, or amount equal to 0.
  2. fund() reverts if caller is not client, state is not Created, or msg.value is not exact amount (e.g. 1 wei).
  3. release() reverts if caller is not client or state is not Funded.
  4. release() updates state to Released BEFORE sending ETH (Checks-Effects-Interactions).
  5. Second call to release() reverts.
