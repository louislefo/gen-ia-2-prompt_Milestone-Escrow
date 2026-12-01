# Claude Context - tests/ (Shared by Role 1 and Role 2)

Branch naming: feat/tests-<task>
Never push directly to main. Always open a Pull Request for review.

## Responsibilities

- Run tests with: npm test (uses node --import tsx --test tests/*.test.ts).
- tests/escrow.contract.test.ts (Role 1): automate normal fund/release, 1 wei revert, wrong signer revert, and second release revert against local Anvil.
- tests/api.test.ts (Role 2): automate GET /api/escrow valid read, invalid block parameter, HTTP 503 recovery when node is unreachable, and SQLite history persistence.
- Never hardcode personal private keys. Only use Anvil local development accounts when running local tests against 127.0.0.1:8545.
