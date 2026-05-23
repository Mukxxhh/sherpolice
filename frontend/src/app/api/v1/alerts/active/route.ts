import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/app/api/proxy";

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req, "/api/v1/alerts/active");
  if (proxied) return proxied;

  return NextResponse.json({
    items: [
      {
        id: "a1000000-0000-0000-0000-000000000001",
        title: "Charge sheet deadline in 3 days - FIR NTR/2025/0142",
        severity: "critical",
        is_read: false,
        created_at: new Date(Date.now() - 1800_000).toISOString(),
      },
      {
        id: "a1000000-0000-0000-0000-000000000002",
        title: "Spike in cyber fraud reports - 4 cases this week",
        severity: "high",
        is_read: false,
        created_at: new Date(Date.now() - 3600_000).toISOString(),
      },
      {
        id: "a1000000-0000-0000-0000-000000000003",
        title: "Missing minor alert - 48hr window closing",
        severity: "critical",
        is_read: false,
        created_at: new Date(Date.now() - 5400_000).toISOString(),
      },
      {
        id: "a1000000-0000-0000-0000-000000000004",
        title: "Court hearing tomorrow - State vs. Ramesh Kumar",
        severity: "medium",
        is_read: false,
        created_at: new Date(Date.now() - 7200_000).toISOString(),
      },
      {
        id: "a1000000-0000-0000-0000-000000000005",
        title: "Warrant execution overdue - accused Suresh Reddy",
        severity: "high",
        is_read: true,
        created_at: new Date(Date.now() - 14400_000).toISOString(),
      },
    ],
  });
}
