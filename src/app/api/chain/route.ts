import { NextResponse } from "next/server";
import { readChainSnapshot } from "../../../lib/blockchain/explorer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const snapshot = await readChainSnapshot(12);
    return NextResponse.json(snapshot, { headers });
  } catch {
    return NextResponse.json(
      { error: "Chain read unavailable" },
      { status: 503, headers }
    );
  }
}
