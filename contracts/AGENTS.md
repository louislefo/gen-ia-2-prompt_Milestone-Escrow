# Contracts Folder Context (Role 1 - Smart Contract and Anvil)

Owner: Role 1 (Smart Contract and Anvil)

## Rules for Solidity Development

- Compiler version: pragma solidity 0.8.24;
- Constructor must validate:
  - client is not address(0)
  - beneficiary is not address(0)
  - client is different from beneficiary
  - amount is strictly greater than 0
  - initial state is State.Created (0)
- fund() must be payable, require msg.sender == client, require state == State.Created, require msg.value == amount, and set state = State.Funded (1).
- release() must require msg.sender == client, require state == State.Funded, set state = State.Released (2) BEFORE sending ETH, then pay with payable(beneficiary).call{value: amount}("") and require(success).
- snapshot() returns (client, beneficiary, amount, uint8(state)) so the API can read all fields in one call at one block.
- Keep contracts/abi.ts synchronized with MilestoneEscrow.sol.
