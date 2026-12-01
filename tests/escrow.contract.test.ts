import test from "node:test";
import assert from "node:assert/strict";
import { ESCROW_STATE_LABELS } from "../contracts/abi";

// TODO (Pair A - Dev 1): Add live Anvil contract tests covering:
// 1. Fund 0.01 test ETH then release (Created -> Funded -> Released)
// 2. Client funds with 1 wei -> revert
// 3. Wrong signer calls fund() or release() -> revert
// 4. Second release() call -> revert

test("escrow state labels match MilestoneEscrow enum order", () => {
  assert.equal(ESCROW_STATE_LABELS[0], "Created");
  assert.equal(ESCROW_STATE_LABELS[1], "Funded");
  assert.equal(ESCROW_STATE_LABELS[2], "Released");
});
