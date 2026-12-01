# Product Verification Log (Subject 5: Milestone Escrow)

| Case Type | Input or Event | Expected Result | Observed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| Normal | Fund 0.01 test ETH, then release | State moves Created -> Funded -> Released. Beneficiary receives 0.01 test ETH. | [Fill after test] | Pending |
| Boundary | Wrong signer or second release | Contract reverts. State and escrow balance stay unchanged. | [Fill after test] | Pending |
| Recovery | Cancel wallet request before signing | Show cancellation message. No tx submitted; last confirmed state stays visible. | [Fill after test] | Pending |
| Invalid | Client funds with 1 wei instead of 0.01 test ETH | Contract reverts. State stays Created and escrow balance stays 0. | [Fill after test] | Pending |
| Unavailable | Stop Anvil and click refresh | API returns HTTP 503; UI shows read unavailable and retry action. | [Fill after test] | Pending |

## Correction and Retest Record

- Failure observed: [Describe one bug caught during testing]
- Fix applied: [Describe code or prompt fix]
- Retest result: [Describe passing retest]
