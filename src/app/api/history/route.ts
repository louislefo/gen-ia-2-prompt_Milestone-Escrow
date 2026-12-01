import { NextResponse } from "next/server";
import { listTxHistory } from "@/lib/db/sqlite";

// TODO (Pair A - Dev 2): Connect GET and POST to src/lib/db/sqlite.ts with input validation.
export async function GET() {
  return NextResponse.json({ items: listTxHistory() });
}

export async function POST() {
  return NextResponse.json(
    { error: "POST /api/history is not implemented yet" },
    { status: 501 }
  );
}
