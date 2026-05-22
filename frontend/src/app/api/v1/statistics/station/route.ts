import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    total_cases: 42,
    critical_cases: 3,
    open_tasks: 8,
    unread_alerts: 2,
    gd_entries: 156,
  });
}
