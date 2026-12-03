import { NextResponse } from "next/server";
import { simulateBoundaryCall } from "../../../lib/blockchain/explorer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

function isUint256String(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^(0|[1-9][0-9]{0,77})$/.test(value) &&
    BigInt(value) <= (1n << 256n) - 1n
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400, headers });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Expected a JSON object" }, { status: 400, headers });
  }

  const { action, caller, amountWei } = body as Record<string, unknown>;
  if (action !== "fund" && action !== "release") {
    return NextResponse.json(
      { error: "Action must be fund or release" },
      { status: 400, headers }
    );
  }
  if (caller !== "client" && caller !== "beneficiary") {
    return NextResponse.json(
      { error: "Caller must be client or beneficiary" },
      { status: 400, headers }
    );
  }
  if (action === "fund" && !isUint256String(amountWei)) {
    return NextResponse.json(
      { error: "amountWei must be a non-negative integer string" },
      { status: 400, headers }
    );
  }

  try {
    const result = await simulateBoundaryCall({
      action,
      caller,
      amountWei: action === "fund" ? (amountWei as string) : undefined,
    });
    return NextResponse.json(result, { status: 200, headers });
  } catch {
    return NextResponse.json(
      { error: "Simulation unavailable" },
      { status: 503, headers }
    );
  }
}
