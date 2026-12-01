// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract MilestoneEscrow {
    enum State {
        Created,
        Funded,
        Released
    }

    address public immutable client;
    address public immutable beneficiary;
    uint256 public immutable amount;
    State public state;

    event Funded(address indexed client, uint256 amount);
    event Released(address indexed beneficiary, uint256 amount);

    constructor(address _client, address _beneficiary, uint256 _amount) {
        require(_client != address(0), "Invalid client address");
        require(_beneficiary != address(0), "Invalid beneficiary address");
        require(_client != _beneficiary, "Client and beneficiary must differ");
        require(_amount > 0, "Amount must be positive");

        client = _client;
        beneficiary = _beneficiary;
        amount = _amount;
        state = State.Created;
    }

    function fund() external payable {
        require(msg.sender == client, "Only client can fund");
        require(state == State.Created, "Escrow is not in Created state");
        require(msg.value == amount, "Exact agreed amount required");

        state = State.Funded;
        emit Funded(msg.sender, msg.value);
    }

    function release() external {
        require(msg.sender == client, "Only client can release");
        require(state == State.Funded, "Escrow is not in Funded state");

        // Checks-Effects-Interactions: update state before external call
        state = State.Released;

        (bool success, ) = payable(beneficiary).call{value: amount}("");
        require(success, "Payout failed");

        emit Released(beneficiary, amount);
    }

    function snapshot()
        external
        view
        returns (address, address, uint256, uint8)
    {
        return (client, beneficiary, amount, uint8(state));
    }
}
