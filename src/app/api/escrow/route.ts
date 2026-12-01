import { NextResponse } from "next/server";
import { readEscrowState } from "../../../lib/blockchain/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const blocks = new URL(request.url).searchParams.getAll("block");
  let blockNumber: bigint | undefined;
  if (blocks.length > 0) {
    const raw = blocks[0];
    // Reject empty, repeated, negative, fractional and non-decimal values.
    if (blocks.length !== 1 || !/^[1-9][0-9]{0,77}$/.test(raw)) {
      return NextResponse.json({ error: "Block must be a positive integer" }, { status: 400, headers });
    }
    blockNumber = BigInt(raw);
    if (blockNumber > (1n << 256n) - 1n) {
      return NextResponse.json({ error: "Block is out of range" }, { status: 400, headers });
    }
  }

  try {
    const snapshot = await readEscrowState(blockNumber);
    return NextResponse.json(snapshot, { headers });
  } catch {
    // Do not leak RPC credentials or internal node error details.
    return NextResponse.json({ error: "Escrow read unavailable" }, { status: 503, headers });
  }
}
