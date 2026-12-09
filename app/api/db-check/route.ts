import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function GET() {
  try {
    const pool = await getPool();
    const result = await pool.request().query(
      "SELECT name FROM sys.tables ORDER BY name"
    );
    return NextResponse.json({
      ok: true,
      tables: result.recordset.map((r) => r.name),
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 500 }
    );
  }
}