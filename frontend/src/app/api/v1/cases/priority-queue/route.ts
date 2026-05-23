import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/app/api/proxy";

export async function GET(req: NextRequest) {
  const proxied = await proxyToBackend(req, `/api/v1/cases/priority-queue?${new URL(req.url).searchParams}`);
  if (proxied) return proxied;

  return NextResponse.json([
    {
      id: "c1000000-0000-0000-0000-000000000001",
      title: "Armed robbery at State Bank branch",
      priority_score: 92,
      priority_level: "critical",
      status: "under_investigation",
      law_applicable: "BNS",
      incident_date: "2025-05-15",
      fir_number: "NTR/2025/0142",
      io_name: "Insp. Demo",
      section: "BNS 309",
      days_pending: 8,
    },
    {
      id: "c1000000-0000-0000-0000-000000000002",
      title: "Missing minor from Governorpet",
      priority_score: 95,
      priority_level: "critical",
      status: "registered",
      law_applicable: "BNS",
      incident_date: "2025-05-18",
      fir_number: "NTR/2025/0143",
      io_name: null,
      section: "POCSO 4",
      days_pending: 5,
    },
    {
      id: "c1000000-0000-0000-0000-000000000003",
      title: "Cyber fraud via fake UPI app",
      priority_score: 78,
      priority_level: "high",
      status: "under_investigation",
      law_applicable: "BNS",
      incident_date: "2025-05-19",
      fir_number: "NTR/2025/0144",
      io_name: "Insp. Demo",
      section: "IT 66C",
      days_pending: 4,
    },
    {
      id: "c1000000-0000-0000-0000-000000000004",
      title: "Domestic violence complaint - Patamata",
      priority_score: 65,
      priority_level: "medium",
      status: "registered",
      law_applicable: "BNS",
      incident_date: "2025-05-20",
      fir_number: "NTR/2025/0145",
      io_name: null,
      section: "BNS 85",
      days_pending: 3,
    },
    {
      id: "c1000000-0000-0000-0000-000000000005",
      title: "Chain snatching near Benz Circle",
      priority_score: 82,
      priority_level: "high",
      status: "under_investigation",
      law_applicable: "BNS",
      incident_date: "2025-05-21",
      fir_number: "NTR/2025/0146",
      io_name: "Insp. Demo",
      section: "BNS 304",
      days_pending: 2,
    },
  ]);
}
