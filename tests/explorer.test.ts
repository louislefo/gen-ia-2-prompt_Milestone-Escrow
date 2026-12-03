import test from "node:test";
import assert from "node:assert/strict";
import { parseEther } from "viem";
import { GET as getChain } from "../src/app/api/chain/route";
import { POST as postBoundary } from "../src/app/api/boundary/route";

function boundaryRequest(body: unknown) {
  return new Request("http://localhost:3000/api/boundary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("POST /api/boundary rejects invalid payloads with HTTP 400", async () => {
  const invalidPayloads = [
    null,
    [],
    {},
    { action: "withdraw", caller: "client" },
    { action: "fund", caller: "observer", amountWei: "1" },
    { action: "fund", caller: "client", amountWei: "-1" },
    { action: "fund", caller: "client", amountWei: "0.01" },
    { action: "fund", caller: "client" },
  ];

  for (const payload of invalidPayloads) {
    const response = await postBoundary(boundaryRequest(payload));
    assert.equal(response.status, 400);
    const json = await response.json();
    assert.equal(typeof json.error, "string");
  }

  const malformed = await postBoundary(
    new Request("http://localhost:3000/api/boundary", {
      method: "POST",
      body: "{",
    })
  );
  assert.equal(malformed.status, 400);
});

test("Live Anvil: GET /api/chain and POST /api/boundary verify blocks, balances, and revert reasons", {
  skip:
    process.env.RUN_ANVIL_API_TEST !== "1"
      ? "Set RUN_ANVIL_API_TEST=1 after deploying MilestoneEscrow on Anvil"
      : false,
}, async () => {
  // 1. Chain Explorer snapshot
  const chainRes = await getChain();
  assert.equal(chainRes.status, 200);
  const chain = await chainRes.json();
  assert.equal(chain.chainId, 31337);
  assert.ok(Array.isArray(chain.blocks) && chain.blocks.length >= 2);
  assert.equal(chain.blocks[0].parentHash, chain.blocks[1].hash);
  assert.match(chain.balances.client.balanceWei, /^\d+$/);
  assert.match(chain.balances.escrow.balanceWei, /^\d+$/);
  assert.match(chain.balances.beneficiary.balanceWei, /^\d+$/);

  // 2. Boundary: 1 wei fund must revert with exact Solidity reason
  const oneWeiRes = await postBoundary(
    boundaryRequest({ action: "fund", caller: "client", amountWei: "1" })
  );
  assert.equal(oneWeiRes.status, 200);
  const oneWei = await oneWeiRes.json();
  assert.equal(oneWei.ok, false);
  assert.match(oneWei.reason, /Exact agreed amount required/i);

  // 3. Boundary: beneficiary calling fund must revert
  const wrongSignerRes = await postBoundary(
    boundaryRequest({
      action: "fund",
      caller: "beneficiary",
      amountWei: parseEther("0.01").toString(),
    })
  );
  assert.equal(wrongSignerRes.status, 200);
  const wrongSigner = await wrongSignerRes.json();
  assert.equal(wrongSigner.ok, false);
  assert.match(wrongSigner.reason, /Only client can fund/i);

  // 4. Exact 0.01 ETH by client in Created state would succeed
  const exactRes = await postBoundary(
    boundaryRequest({
      action: "fund",
      caller: "client",
      amountWei: parseEther("0.01").toString(),
    })
  );
  assert.equal(exactRes.status, 200);
  const exact = await exactRes.json();
  assert.equal(exact.ok, true);
});
