import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json([
    {
      id: "c1000000-0000-0000-0000-000000000001",
      title: "Vehicle Theft — Patamata Ring Road",
      priority_score: 91,
      priority_level: "critical",
      status: "open",
      law_applicable: "BNS 303",
      incident_date: "2026-05-20",
      fir_number: "FIR/NTR/2026/001",
    },
    {
      id: "c1000000-0000-0000-0000-000000000002",
      title: "House Burglary — Gandhi Nagar",
      priority_score: 74,
      priority_level: "high",
      status: "under_investigation",
      law_applicable: "BNS 305",
      incident_date: "2026-05-18",
      fir_number: "FIR/NTR/2026/002",
    },
    {
      id: "c1000000-0000-0000-0000-000000000003",
      title: "Assault — Benz Circle",
      priority_score: 88,
      priority_level: "critical",
      status: "open",
      law_applicable: "BNS 115",
      incident_date: "2026-05-21",
      fir_number: "FIR/NTR/2026/003",
    },
    {
      id: "c1000000-0000-0000-0000-000000000004",
      title: "NDPS Possession — Autonagar",
      priority_score: 68,
      priority_level: "high",
      status: "chargesheeted",
      law_applicable: "NDPS 20",
      incident_date: "2026-05-15",
      fir_number: "FIR/NTR/2026/004",
    },
  ]);
}
