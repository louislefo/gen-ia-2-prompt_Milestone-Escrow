import { NextResponse } from "next/server";

// TODO (Pair A - Dev 2): Connect this route to readEscrowState from src/lib/blockchain/client.ts.
// Support optional ?block=<integer> query parameter.
// Return HTTP 503 with { error: "Escrow read unavailable" } when Anvil cannot be reached.
export async function GET() {
  return NextResponse.json(
    { error: "GET /api/escrow is not implemented yet" },
    { status: 501 }
  );
}
