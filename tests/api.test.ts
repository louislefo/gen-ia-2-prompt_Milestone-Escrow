import test from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encodeFunctionResult, type Address } from "viem";
import { ESCROW_ABI } from "../contracts/abi";
import { GET as getEscrow } from "../src/app/api/escrow/route";
import { GET as getHistory, POST as postHistory } from "../src/app/api/history/route";
import { insertTxHistory, listTxHistory, type NewTxHistoryEntry } from "../src/lib/db/sqlite";

const payer: Address = "0x1111111111111111111111111111111111111111";
const beneficiary: Address = "0x2222222222222222222222222222222222222222";
const address: Address = "0x3333333333333333333333333333333333333333";
const amount = 10000000000000000n;

function escrowRequest(query = "") {
  return new Request(`http://localhost/api/escrow${query}`);
}
function historyRequest(body: unknown) {
  return new Request("http://localhost/api/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function withEnv<T>(values: Record<string, string>, run: () => Promise<T>): Promise<T> {
  const previous = Object.entries(values).map(([key, value]) => {
    const old = process.env[key];
    process.env[key] = value;
    return [key, old] as const;
  });
  try { return await run(); }
  finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function listen(server: Server, port = 0): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.removeListener("error", reject);
      const bound = server.address();
      if (bound && typeof bound !== "string") resolve(bound.port);
      else reject(new Error("No RPC listening address"));
    });
  });
}
function close(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  });
}

// A deterministic JSON-RPC fixture tests the real viem client and route without Anvil.
// This is not a deployed smart contract and is not proof of on-chain execution.
test("GET escrow: exact block, lossless JSON, wrong chain, offline and retry", async () => {
  let chainId = "0x7a69"; // 31337
  const calls: { method: string; params?: unknown[] }[] = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const rpc = JSON.parse(body) as { id: number; method: string; params?: unknown[] };
    calls.push({ method: rpc.method, params: rpc.params });
    let result: string;
    switch (rpc.method) {
      case "eth_chainId": result = chainId; break;
      case "eth_blockNumber": result = "0x7"; break;
      case "eth_call":
        result = encodeFunctionResult({
          abi: ESCROW_ABI, functionName: "snapshot",
          result: [payer, beneficiary, amount, 1],
        });
        break;
      case "eth_getBalance": result = `0x${amount.toString(16)}`; break;
      default:
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, error: { code: -32601, message: "Unsupported fixture method" } }));
        return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ jsonrpc: "2.0", id: rpc.id, result }));
  });
  const port = await listen(server);
  try {
    await withEnv({ RPC_URL: `http://127.0.0.1:${port}`, CHAIN_ID: "31337", ESCROW_ADDRESS: address }, async () => {
      const response = await getEscrow(escrowRequest());
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), {
        chainId: 31337, address, block: "7", client: payer, beneficiary,
        amountWei: amount.toString(), escrowBalanceWei: amount.toString(), stateCode: 1, state: "Funded",
      });
      assert.ok(calls.some((call) => call.method === "eth_blockNumber"));
      for (const call of calls.filter((entry) => ["eth_call", "eth_getBalance"].includes(entry.method))) {
        assert.equal(call.params?.[1], "0x7");
      }

      calls.length = 0;
      const historical = await getEscrow(escrowRequest("?block=5"));
      assert.equal(historical.status, 200);
      assert.equal((await historical.json()).block, "5");
      assert.ok(!calls.some((call) => call.method === "eth_blockNumber"));
      assert.equal(calls.filter((call) => call.method === "eth_call").length, 1);
      assert.equal(calls.filter((call) => call.method === "eth_getBalance").length, 1);
      for (const call of calls.filter((entry) => ["eth_call", "eth_getBalance"].includes(entry.method))) {
        assert.equal(call.params?.[1], "0x5");
      }

      calls.length = 0;
      chainId = "0x1";
      const wrongChain = await getEscrow(escrowRequest());
      assert.equal(wrongChain.status, 503);
      assert.deepEqual(await wrongChain.json(), { error: "Escrow read unavailable" });
      assert.ok(!calls.some((call) => call.method === "eth_call"));
      chainId = "0x7a69";

      await close(server);
      const offline = await getEscrow(escrowRequest());
      assert.equal(offline.status, 503);
      assert.deepEqual(await offline.json(), { error: "Escrow read unavailable" });
      await listen(server, port);
      const retry = await getEscrow(escrowRequest());
      assert.equal(retry.status, 200);
      assert.equal((await retry.json()).block, "7");
    });
  } finally {
    if (server.listening) await close(server);
  }
});

test("GET escrow rejects invalid block parameters before RPC", async () => {
  const invalid = ["", "0", "-1", "1.5", "1e3", "0x10", "%20", "01", "1&block=2", "9".repeat(79), ((1n << 256n)).toString()];
  for (const block of invalid) {
    const response = await getEscrow(escrowRequest(`?block=${block}`));
    assert.equal(response.status, 400, `Invalid block: ${block}`);
    assert.equal(typeof (await response.json()).error, "string");
  }
});

test("SQLite and history API: persistence, validation, exact wei, duplicate retry", async () => {
  const directory = mkdtempSync(join(tmpdir(), "escrow-api-test-"));
  const path = join(directory, "nested", "test.db");
  const entry: NewTxHistoryEntry = {
    action: "fund", txHash: `0x${"a".repeat(64)}`, blockNumber: "7",
    status: "success", signer: payer, amountWei: amount.toString(),
  };
  try {
    await withEnv({ SQLITE_PATH: path }, async () => {
      assert.deepEqual(listTxHistory(), []);
      assert.ok(existsSync(path));
      const first = insertTxHistory(entry);
      assert.equal(first.amountWei, "10000000000000000");
      assert.equal(first.txHash, entry.txHash);
      assert.ok(!Number.isNaN(Date.parse(first.createdAt)));
      assert.deepEqual(listTxHistory(), [first]);

      const duplicate = await postHistory(historyRequest(entry));
      assert.equal(duplicate.status, 200);
      assert.deepEqual((await duplicate.json()).item, { ...first });
      const conflict = await postHistory(historyRequest({ ...entry, status: "reverted" }));
      assert.equal(conflict.status, 409);

      const second = await postHistory(historyRequest({ ...entry, action: "release", txHash: `0x${"b".repeat(64)}`, blockNumber: "8", status: "reverted" }));
      assert.equal(second.status, 200);
      const secondItem = (await second.json()).item;
      const response = await getHistory();
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { items: [secondItem, { ...first }] });

      for (const invalid of [null, [], {}, { ...entry, action: "withdraw" }, { ...entry, txHash: "0x123" },
        { ...entry, status: "pending" }, { ...entry, signer: "invalid" }, { ...entry, blockNumber: "-1" },
        { ...entry, amountWei: 1e16 }, { ...entry, amountWei: "1.5" }, { ...entry, amountWei: (1n << 256n).toString() }]) {
        const rejected = await postHistory(historyRequest(invalid));
        assert.equal(rejected.status, 400);
      }
      const malformed = await postHistory(new Request("http://localhost/api/history", { method: "POST", body: "{" }));
      assert.equal(malformed.status, 400);
      assert.equal(listTxHistory().length, 2);
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Live Anvil: read a deployed escrow and reread the same block", {
  skip: process.env.RUN_ANVIL_API_TEST !== "1" ? "Set RUN_ANVIL_API_TEST=1 and load .env.local after deployment" : false,
}, async () => {
  const response = await getEscrow(escrowRequest());
  assert.equal(response.status, 200);
  const snapshot = await response.json();
  assert.equal(snapshot.chainId, 31337);
  assert.equal(snapshot.address.toLowerCase(), process.env.ESCROW_ADDRESS?.toLowerCase());
  assert.equal(snapshot.amountWei, amount.toString());
  assert.match(snapshot.escrowBalanceWei, /^\d+$/);
  assert.ok(["Created", "Funded", "Released"].includes(snapshot.state));
  const same = await getEscrow(escrowRequest(`?block=${snapshot.block}`));
  assert.equal(same.status, 200);
  assert.deepEqual(await same.json(), snapshot);
});
