import {
  createPublicClient,
  createWalletClient,
  formatEther,
  http,
  parseEther,
} from "viem";
import { foundry } from "viem/chains";
import { compileMilestoneEscrow } from "./compile";
import { ESCROW_STATE_LABELS } from "./abi";

const RPC_URL = process.env.RPC_URL ?? "http://127.0.0.1:8545";
const EXPECTED_CHAIN_ID = Number(process.env.CHAIN_ID ?? "31337");
const AGREED_AMOUNT_ETH = "0.01";

async function main() {
  const { abi, bytecode } = compileMilestoneEscrow();

  const publicClient = createPublicClient({
    chain: foundry,
    transport: http(RPC_URL),
  });

  const chainId = await publicClient.getChainId();
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(
      `Wrong network: expected chain ID ${EXPECTED_CHAIN_ID}, got ${chainId}`
    );
  }

  const walletClient = createWalletClient({
    chain: foundry,
    transport: http(RPC_URL),
  });

  // Use Anvil local unlocked development accounts (no private keys in code)
  const accounts = await walletClient.getAddresses();
  if (accounts.length < 2) {
    throw new Error("Anvil must provide at least 2 accounts (client and beneficiary)");
  }

  const clientAddress = accounts[0];
  const beneficiaryAddress = accounts[1];
  const amountWei = parseEther(AGREED_AMOUNT_ETH);

  const txHash = await walletClient.deployContract({
    abi,
    bytecode,
    account: clientAddress,
    args: [clientAddress, beneficiaryAddress, amountWei],
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success" || !receipt.contractAddress) {
    throw new Error("MilestoneEscrow deployment failed");
  }

  const [storedClient, storedBeneficiary, storedAmount, storedState] =
    (await publicClient.readContract({
      address: receipt.contractAddress,
      abi,
      functionName: "snapshot",
      blockNumber: receipt.blockNumber,
    })) as [string, string, bigint, number];

  console.log("MilestoneEscrow deployed successfully on local Anvil");
  console.log(`Chain ID:         ${chainId}`);
  console.log(`Contract Address: ${receipt.contractAddress}`);
  console.log(`Deploy Tx Hash:   ${txHash}`);
  console.log(`Block Number:     ${receipt.blockNumber.toString()}`);
  console.log(`Client:           ${storedClient}`);
  console.log(`Beneficiary:      ${storedBeneficiary}`);
  console.log(`Agreed Amount:    ${formatEther(storedAmount)} test ETH (${storedAmount.toString()} wei)`);
  console.log(`Initial State:    ${ESCROW_STATE_LABELS[storedState]} (${storedState})`);
  console.log("");
  console.log("Copy this address into your local .env.local:");
  console.log(`ESCROW_ADDRESS=${receipt.contractAddress}`);
  console.log(`NEXT_PUBLIC_ESCROW_ADDRESS=${receipt.contractAddress}`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("fetch failed") || message.includes("HTTP request failed")) {
    console.error(
      `Cannot reach local Anvil at ${RPC_URL}. Start Anvil in another terminal with: anvil --chain-id ${EXPECTED_CHAIN_ID}`
    );
  } else {
    console.error(message);
  }
  process.exit(1);
});
