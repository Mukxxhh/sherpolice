import { NextRequest, NextResponse } from "next/server";

const DEMO_CASES: Record<string, object> = {
  "c1000000-0000-0000-0000-000000000001": {
    id: "c1000000-0000-0000-0000-000000000001",
    fir_number: "FIR/NTR/2026/001",
    case_number: "CR/NTR/2026/001",
    station_id: "00000000-0000-0000-0000-000000000002",
    title: "Vehicle Theft — Patamata Ring Road",
    incident_date: "2026-05-20",
    law_applicable: "BNS 303",
    sections_charged: ["BNS_303"],
    category: "theft",
    priority_score: 91,
    priority_level: "critical",
    status: "open",
    location: "Patamata Ring Road, NTR District",
    is_pocso: false,
    charge_sheet_deadline: "2026-07-19",
    charge_sheet_status: "pending",
    transfer_history: [],
  },
  "c1000000-0000-0000-0000-000000000002": {
    id: "c1000000-0000-0000-0000-000000000002",
    fir_number: "FIR/NTR/2026/002",
    case_number: "CR/NTR/2026/002",
    station_id: "00000000-0000-0000-0000-000000000002",
    title: "House Burglary — Gandhi Nagar",
    incident_date: "2026-05-18",
    law_applicable: "BNS 305",
    sections_charged: ["BNS_305"],
    category: "theft",
    priority_score: 74,
    priority_level: "high",
    status: "under_investigation",
    location: "Gandhi Nagar, NTR District",
    is_pocso: false,
    charge_sheet_deadline: "2026-07-17",
    charge_sheet_status: "pending",
    transfer_history: [],
  },
  "c1000000-0000-0000-0000-000000000003": {
    id: "c1000000-0000-0000-0000-000000000003",
    fir_number: "FIR/NTR/2026/003",
    case_number: "CR/NTR/2026/003",
    station_id: "00000000-0000-0000-0000-000000000002",
    title: "Assault — Benz Circle",
    incident_date: "2026-05-21",
    law_applicable: "BNS 115",
    sections_charged: ["BNS_115"],
    category: "assault",
    priority_score: 88,
    priority_level: "critical",
    status: "open",
    location: "Benz Circle, NTR District",
    is_pocso: false,
    charge_sheet_deadline: "2026-07-20",
    charge_sheet_status: "pending",
    transfer_history: [],
  },
};

const DEFAULT_CASE = {
  fir_number: null,
  case_number: null,
  station_id: "00000000-0000-0000-0000-000000000002",
  title: "Demo Case",
  incident_date: new Date().toISOString().slice(0, 10),
  law_applicable: "BNS",
  sections_charged: [],
  category: "other",
  priority_score: 50,
  priority_level: "medium",
  status: "open",
  location: null,
  is_pocso: false,
  charge_sheet_deadline: null,
  charge_sheet_status: null,
  transfer_history: [],
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const demo = DEMO_CASES[id];
  if (demo) return NextResponse.json(demo);
  return NextResponse.json({ id, ...DEFAULT_CASE });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const base = DEMO_CASES[id] ?? { id, ...DEFAULT_CASE };
  return NextResponse.json({ ...base, ...body, updated_at: new Date().toISOString() });
}
