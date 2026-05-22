import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    items: [
      {
        id: "a1000000-0000-0000-0000-000000000001",
        title: "Bail deadline — Raju Kumar — 24 h remaining",
        severity: "high",
        is_read: false,
        created_at: new Date(Date.now() - 3600_000).toISOString(),
      },
      {
        id: "a1000000-0000-0000-0000-000000000002",
        title: "Court date tomorrow — Case FIR/NTR/2026/002",
        severity: "medium",
        is_read: false,
        created_at: new Date(Date.now() - 7200_000).toISOString(),
      },
    ],
  });
}
