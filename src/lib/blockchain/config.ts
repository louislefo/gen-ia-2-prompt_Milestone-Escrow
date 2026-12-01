import { isAddress, type Address } from "viem";

export interface BlockchainConfig {
  rpcUrl: string;
  chainId: number;
  escrowAddress: Address;
}

export function getBlockchainConfig(): BlockchainConfig {
  const rpcUrl = process.env.RPC_URL;
  const chainIdRaw = process.env.CHAIN_ID;
  const escrowAddress = process.env.ESCROW_ADDRESS;

  if (!rpcUrl || !chainIdRaw || !escrowAddress || !isAddress(escrowAddress)) {
    throw new Error(
      "Missing or invalid RPC_URL, CHAIN_ID, or ESCROW_ADDRESS in environment variables"
    );
  }

  return {
    rpcUrl,
    chainId: Number(chainIdRaw),
    escrowAddress,
  };
}
