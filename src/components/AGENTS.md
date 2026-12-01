# Components Folder Context (Pair B - Dev 3 and Dev 4)

Owner: Pair B (Frontend UI and MetaMask Wallet)

## UI and Wallet Rules

- Display client address, beneficiary address, agreed amount in test ETH, current state (Created, Funded, Released), chain ID, and block number.
- Show Fund button only when state is Created and connected wallet matches client.
- Show Release button only when state is Funded and connected wallet matches client.
- On Connect, call requestAddresses() via viem wallet client with custom(window.ethereum). If window.ethereum is missing, display a clear message asking the user to enable MetaMask.
- Check connected account and chain ID 31337 before every write.
- Show Pending with the transaction hash while waiting for waitForTransactionReceipt.
- After confirmation, reread GET /api/escrow?block=<receipt.blockNumber> and save the receipt via POST /api/history.
- On wallet cancellation, show "Fund cancelled" or "Release cancelled" and keep the last confirmed state visible.
