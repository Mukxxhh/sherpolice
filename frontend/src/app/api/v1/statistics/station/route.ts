import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/app/api/proxy";

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req, "/api/v1/statistics/station");
  if (proxied) return proxied;

  return NextResponse.json({
    total_cases: 42,
    critical_cases: 3,
    open_tasks: 8,
    unread_alerts: 5,
    gd_entries: 156,
    pending_firs: 12,
    ipc_count: 4,
    bns_count: 8,
    court_dates_7d: 6,
    arrests_30d: 14,
    cs_rate: 72,
  });
}
