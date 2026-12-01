import { NextResponse } from "next/server";
import { HistoryConflictError, HistoryValidationError, insertTxHistory, listTxHistory, validateTxHistory } from "../../../lib/db/sqlite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    return NextResponse.json({ items: listTxHistory() }, { headers });
  } catch {
    return NextResponse.json({ error: "History unavailable" }, { status: 503, headers });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400, headers });
  }
  try {
    const entry = validateTxHistory(body);
    const item = insertTxHistory(entry);
    return NextResponse.json({ item }, { status: 200, headers });
  } catch (error) {
    if (error instanceof HistoryValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400, headers });
    }
    if (error instanceof HistoryConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409, headers });
    }
    return NextResponse.json({ error: "History unavailable" }, { status: 503, headers });
  }
}
