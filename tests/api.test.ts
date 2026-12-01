import test from "node:test";
import assert from "node:assert/strict";
import { listTxHistory } from "../src/lib/db/sqlite";

// TODO (Pair A - Dev 2): Add automated tests for:
// 1. GET /api/escrow valid read against Anvil
// 2. GET /api/escrow recovery response (HTTP 503) when node is unavailable
// 3. POST /api/history and GET /api/history persistence with node:sqlite

test("listTxHistory returns an array", () => {
  const items = listTxHistory();
  assert.ok(Array.isArray(items));
});
