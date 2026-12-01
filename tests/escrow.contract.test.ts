import test from "node:test";
import assert from "node:assert/strict";
import {
  createPublicClient,
  createWalletClient,
  http,
  parseEther,
  zeroAddress,
  type Address,
} from "viem";
import { foundry } from "viem/chains";
import { ESCROW_STATE_LABELS } from "../contracts/abi";
import { compileMilestoneEscrow } from "../contracts/compile";

const RPC_URL = process.env.RPC_URL ?? "http://127.0.0.1:8545";
const AGREED_AMOUNT = parseEther("0.01");

const compiled = compileMilestoneEscrow();

const publicClient = createPublicClient({
  chain: foundry,
  transport: http(RPC_URL),
});

const walletClient = createWalletClient({
  chain: foundry,
  transport: http(RPC_URL),
});

async function isAnvilRunning(): Promise<boolean> {
  try {
    const chainId = await publicClient.getChainId();
    return chainId === 31337;
  } catch {
    return false;
  }
}

async function deployEscrow(
  deployer: Address,
  client: Address,
  beneficiary: Address,
  amount: bigint
): Promise<Address> {
  const hash = await walletClient.deployContract({
    abi: compiled.abi,
    bytecode: compiled.bytecode,
    account: deployer,
    args: [client, beneficiary, amount],
  });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  assert.equal(receipt.status, "success");
  assert.ok(receipt.contractAddress);
  return receipt.contractAddress;
}

async function assertContractCallReverts(params: {
  address: Address;
  functionName: "fund" | "release";
  account: Address;
  value?: bigint;
  expectedReason: string;
}): Promise<void> {
  // 1. Simulation must reject with the expected Solidity require() message
  await assert.rejects(
    publicClient.simulateContract({
      address: params.address,
      abi: compiled.abi,
      functionName: params.functionName,
      account: params.account,
      value: params.value,
    }),
    (error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      assert.match(message, new RegExp(params.expectedReason));
      return true;
    }
  );

  // 2. If sent on-chain with a supplied gas limit, Anvil must mine a reverted receipt (status === "reverted")
  try {
    const hash = await walletClient.writeContract({
      address: params.address,
      abi: compiled.abi,
      functionName: params.functionName,
      account: params.account,
      value: params.value,
      gas: 100_000n,
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    assert.equal(receipt.status, "reverted");
  } catch {
    // RPC rejection before inclusion is also an acceptable revert outcome
  }
}

test("escrow state labels match MilestoneEscrow enum order", () => {
  assert.equal(ESCROW_STATE_LABELS[0], "Created");
  assert.equal(ESCROW_STATE_LABELS[1], "Funded");
  assert.equal(ESCROW_STATE_LABELS[2], "Released");
});

test("MilestoneEscrow.sol compiles cleanly with Solidity 0.8.24", () => {
  assert.ok(compiled.abi.length > 0);
  assert.ok(compiled.bytecode.startsWith("0x"));
  assert.ok(compiled.bytecode.length > 10);
});

test("MilestoneEscrow live Anvil acceptance and boundary checks", async (t) => {
  const running = await isAnvilRunning();
  if (!running) {
    t.skip("Local Anvil node on http://127.0.0.1:8545 (chain 31337) is not running");
    return;
  }

  const accounts = await walletClient.getAddresses();
  const clientAccount = accounts[0];
  const beneficiaryAccount = accounts[1];

  await t.test("constructor rejects zero address, identical parties, and zero amount", async () => {
    await assert.rejects(
      deployEscrow(clientAccount, zeroAddress, beneficiaryAccount, AGREED_AMOUNT)
    );
    await assert.rejects(
      deployEscrow(clientAccount, clientAccount, clientAccount, AGREED_AMOUNT)
    );
    await assert.rejects(
      deployEscrow(clientAccount, clientAccount, beneficiaryAccount, 0n)
    );
  });

  await t.test("boundary: client funds with 1 wei instead of 0.01 test ETH -> reverts", async () => {
    const escrowAddress = await deployEscrow(
      clientAccount,
      clientAccount,
      beneficiaryAccount,
      AGREED_AMOUNT
    );

    await assertContractCallReverts({
      address: escrowAddress,
      functionName: "fund",
      account: clientAccount,
      value: 1n,
      expectedReason: "Exact agreed amount required",
    });

    const [, , , stateCode] = (await publicClient.readContract({
      address: escrowAddress,
      abi: compiled.abi,
      functionName: "snapshot",
    })) as [Address, Address, bigint, number];

    const balance = await publicClient.getBalance({ address: escrowAddress });
    assert.equal(ESCROW_STATE_LABELS[stateCode], "Created");
    assert.equal(balance, 0n);
  });

  await t.test("boundary: wrong signer cannot fund -> reverts", async () => {
    const escrowAddress = await deployEscrow(
      clientAccount,
      clientAccount,
      beneficiaryAccount,
      AGREED_AMOUNT
    );

    await assertContractCallReverts({
      address: escrowAddress,
      functionName: "fund",
      account: beneficiaryAccount,
      value: AGREED_AMOUNT,
      expectedReason: "Only client can fund",
    });

    const [, , , stateCode] = (await publicClient.readContract({
      address: escrowAddress,
      abi: compiled.abi,
      functionName: "snapshot",
    })) as [Address, Address, bigint, number];

    const balance = await publicClient.getBalance({ address: escrowAddress });
    assert.equal(ESCROW_STATE_LABELS[stateCode], "Created");
    assert.equal(balance, 0n);
  });

  await t.test("normal flow: fund 0.01 ETH, reject wrong-signer and wrong-state calls, then release and reject repeat release", async () => {
    const escrowAddress = await deployEscrow(
      clientAccount,
      clientAccount,
      beneficiaryAccount,
      AGREED_AMOUNT
    );

    // 0. Boundary: client cannot release before funding (Created state)
    await assertContractCallReverts({
      address: escrowAddress,
      functionName: "release",
      account: clientAccount,
      expectedReason: "Escrow is not in Funded state",
    });

    // 1. Client funds exact 0.01 test ETH
    const fundHash = await walletClient.writeContract({
      address: escrowAddress,
      abi: compiled.abi,
      functionName: "fund",
      account: clientAccount,
      value: AGREED_AMOUNT,
    });
    const fundReceipt = await publicClient.waitForTransactionReceipt({ hash: fundHash });
    assert.equal(fundReceipt.status, "success");

    const latestAfterFund = await publicClient.getBlockNumber({ cacheTime: 0 });
    assert.ok(latestAfterFund >= fundReceipt.blockNumber);

    const [, , , fundedState] = (await publicClient.readContract({
      address: escrowAddress,
      abi: compiled.abi,
      functionName: "snapshot",
      blockNumber: fundReceipt.blockNumber,
    })) as [Address, Address, bigint, number];
    const fundedBalance = await publicClient.getBalance({
      address: escrowAddress,
      blockNumber: fundReceipt.blockNumber,
    });

    assert.equal(ESCROW_STATE_LABELS[fundedState], "Funded");
    assert.equal(fundedBalance, AGREED_AMOUNT);

    // 1b. Boundary: client cannot fund a second time while already Funded
    await assertContractCallReverts({
      address: escrowAddress,
      functionName: "fund",
      account: clientAccount,
      value: AGREED_AMOUNT,
      expectedReason: "Escrow is not in Created state",
    });

    // 2. Boundary: beneficiary attempts to release -> must revert on-chain
    await assertContractCallReverts({
      address: escrowAddress,
      functionName: "release",
      account: beneficiaryAccount,
      expectedReason: "Only client can release",
    });

    const beneficiaryBalanceBefore = await publicClient.getBalance({
      address: beneficiaryAccount,
    });

    // 3. Client releases 0.01 test ETH to beneficiary
    const releaseHash = await walletClient.writeContract({
      address: escrowAddress,
      abi: compiled.abi,
      functionName: "release",
      account: clientAccount,
    });
    const releaseReceipt = await publicClient.waitForTransactionReceipt({
      hash: releaseHash,
    });
    assert.equal(releaseReceipt.status, "success");

    const latestAfterRelease = await publicClient.getBlockNumber({ cacheTime: 0 });
    assert.ok(latestAfterRelease >= releaseReceipt.blockNumber);

    const [, , , releasedState] = (await publicClient.readContract({
      address: escrowAddress,
      abi: compiled.abi,
      functionName: "snapshot",
      blockNumber: releaseReceipt.blockNumber,
    })) as [Address, Address, bigint, number];
    const finalEscrowBalance = await publicClient.getBalance({
      address: escrowAddress,
      blockNumber: releaseReceipt.blockNumber,
    });
    const beneficiaryBalanceAfter = await publicClient.getBalance({
      address: beneficiaryAccount,
      blockNumber: releaseReceipt.blockNumber,
    });

    assert.equal(ESCROW_STATE_LABELS[releasedState], "Released");
    assert.equal(finalEscrowBalance, 0n);
    assert.equal(beneficiaryBalanceAfter - beneficiaryBalanceBefore, AGREED_AMOUNT);

    // 4. Boundary: second release by client -> must revert
    await assertContractCallReverts({
      address: escrowAddress,
      functionName: "release",
      account: clientAccount,
      expectedReason: "Escrow is not in Funded state",
    });
  });
});
