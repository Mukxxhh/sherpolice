/**
 * /api/v1/cases
 * GET  — list cases (filtered by station, status, priority)
 * POST — create new FIR / case
 *
 * Full priority score engine included.
 * Connects to Neon when DATABASE_URL is set; falls back to demo stubs.
 */

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

// ─────────────────────────────────────────────────────────────────────────────
//  Priority Score Engine
// ─────────────────────────────────────────────────────────────────────────────

const LAW_CUTOFF = new Date("2024-07-01");

function detectLaw(incidentDate: string): "BNS" | "IPC" {
  const d = new Date(incidentDate);
  return isNaN(d.getTime()) || d >= LAW_CUTOFF ? "BNS" : "IPC";
}

interface PriorityInput {
  category: string;
  is_pocso?: boolean;
  incident_date?: string;
  sections_charged?: string[];
  victim_count?: number;
  media_attention?: boolean;
}

interface PriorityResult {
  score: number;
  level: "critical" | "high" | "medium" | "low";
  charge_sheet_deadline: string;
}

const BASE_SCORES: Record<string, number> = {
  murder: 95,
  rape: 95,
  pocso: 100,
  kidnapping: 85,
  missing: 75,
  dacoity: 88,
  robbery: 78,
  assault: 72,
  cybercrime: 65,
  ndps: 70,
  fraud: 60,
  theft: 55,
  "property-damage": 40,
  other: 50,
};

function calcPriority(input: PriorityInput): PriorityResult {
  let score = BASE_SCORES[input.category?.toLowerCase()] ?? 50;

  // POCSO always critical
  if (input.is_pocso) score = 100;

  // Extra victims bumps score
  const victims = input.victim_count ?? 1;
  if (victims > 5) score = Math.min(score + 10, 100);
  else if (victims > 1) score = Math.min(score + 5, 100);

  // Media attention bump
  if (input.media_attention) score = Math.min(score + 8, 100);

  // High-severity BNS/IPC sections bump score
  const severeKeywords = ["302", "376", "103", "309", "363", "364"];
  if ((input.sections_charged ?? []).some((s) => severeKeywords.some((k) => s.includes(k)))) {
    score = Math.min(score + 5, 100);
  }

  const level: PriorityResult["level"] =
    score >= 90 ? "critical" : score >= 70 ? "high" : score >= 50 ? "medium" : "low";

  // Charge-sheet deadline: POCSO=60d, serious=90d, others=180d
  const base = new Date(input.incident_date ?? new Date().toISOString());
  const days = score >= 90 ? 60 : score >= 70 ? 90 : 180;
  const deadline = new Date(base.getTime() + days * 86400000).toISOString().slice(0, 10);

  return { score, level, charge_sheet_deadline: deadline };
}

// ─────────────────────────────────────────────────────────────────────────────
//  GET /api/v1/cases
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "50"), 100);
  const offset = parseInt(searchParams.get("offset") ?? "0");

  // Attempt auth to get station_id (never throws — undefined on failure)
  const user = await getCurrentUser(req).catch(() => null);
  const stationId = searchParams.get("station_id") ?? user?.station_id;

  // ── Neon ──────────────────────────────────────────────────────────────
  const rows = await db`
    SELECT
      id, fir_number, case_number, station_id, title,
      incident_date, law_applicable, sections_charged, category,
      priority_score, priority_level, status, location,
      is_pocso, charge_sheet_deadline, charge_sheet_status,
      created_at, updated_at
    FROM cases
    WHERE (${stationId} IS NULL OR station_id = ${stationId ?? null})
      AND (${status} IS NULL OR status = ${status ?? null})
    ORDER BY priority_score DESC, created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;

  if (rows !== null) {
    return NextResponse.json(rows);
  }

  // ── Demo fallback ──────────────────────────────────────────────────────
  const demoCases = [
    {
      id: "case-001",
      fir_number: "FIR-001",
      case_number: "NTR/2024/001",
      station_id: "demo-station",
      title: "Murder at Governorpet",
      incident_date: "2024-11-01",
      law_applicable: "BNS",
      sections_charged: ["103 BNS"],
      category: "murder",
      priority_score: 95,
      priority_level: "critical",
      status: "open",
      location: "Governorpet, Vijayawada",
      is_pocso: false,
      charge_sheet_deadline: "2025-01-01",
      charge_sheet_status: "pending",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "case-002",
      fir_number: "FIR-002",
      case_number: "NTR/2024/002",
      station_id: "demo-station",
      title: "POCSO Case — Child Protection",
      incident_date: "2024-11-10",
      law_applicable: "BNS",
      sections_charged: ["POCSO Act"],
      category: "pocso",
      priority_score: 100,
      priority_level: "critical",
      status: "open",
      location: "Benz Circle, Vijayawada",
      is_pocso: true,
      charge_sheet_deadline: "2025-01-10",
      charge_sheet_status: "pending",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "case-003",
      fir_number: "FIR-003",
      case_number: "NTR/2024/003",
      station_id: "demo-station",
      title: "UPI Fraud — Rs 4.5 Lakh",
      incident_date: "2024-11-15",
      law_applicable: "BNS",
      sections_charged: ["IT Act 66C", "419 IPC"],
      category: "cybercrime",
      priority_score: 65,
      priority_level: "medium",
      status: "under_investigation",
      location: "Labbipet, Vijayawada",
      is_pocso: false,
      charge_sheet_deadline: "2025-04-15",
      charge_sheet_status: "pending",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "case-004",
      fir_number: "FIR-004",
      case_number: "NTR/2024/004",
      station_id: "demo-station",
      title: "Missing Person — Kavitha Devi",
      incident_date: "2024-11-20",
      law_applicable: "BNS",
      sections_charged: [],
      category: "missing",
      priority_score: 75,
      priority_level: "high",
      status: "open",
      location: "Patamata, Vijayawada",
      is_pocso: false,
      charge_sheet_deadline: "2025-02-20",
      charge_sheet_status: "pending",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "case-005",
      fir_number: "FIR-005",
      case_number: "NTR/2024/005",
      station_id: "demo-station",
      title: "NDPS — Ganja Seizure 5 kg",
      incident_date: "2024-11-22",
      law_applicable: "BNS",
      sections_charged: ["NDPS Act 20(b)"],
      category: "ndps",
      priority_score: 70,
      priority_level: "high",
      status: "open",
      location: "Auto Nagar, Vijayawada",
      is_pocso: false,
      charge_sheet_deadline: "2025-02-22",
      charge_sheet_status: "pending",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  let filtered = demoCases;
  if (status) filtered = filtered.filter((c) => c.status === status);

  return NextResponse.json(filtered.slice(offset, offset + limit));
}

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/v1/cases — register new FIR
// ─────────────────────────────────────────────────────────────────────────────

interface CaseInput {
  title?: string;
  fir_number?: string | null;
  incident_date?: string;
  category?: string;
  location?: string | null;
  sections_charged?: string[];
  is_pocso?: boolean;
  victim_count?: number;
  media_attention?: boolean;
  description?: string | null;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({})) as CaseInput;

  // In demo mode (no DATABASE_URL) getCurrentUser returns DEMO_USER — never throws
  const user = await getCurrentUser(req).catch(() => null);

  const now = new Date().toISOString();
  const incidentDate = body.incident_date ?? now.slice(0, 10);
  const category = (body.category ?? "other").toLowerCase();
  const isPocso = body.is_pocso ?? false;
  const law = detectLaw(incidentDate);
  const { score, level, charge_sheet_deadline } = calcPriority({
    category,
    is_pocso: isPocso,
    incident_date: incidentDate,
    sections_charged: body.sections_charged,
    victim_count: body.victim_count,
    media_attention: body.media_attention,
  });

  const stationId = user?.station_id ?? "demo-station-001";
  const id = crypto.randomUUID();

  // ── Neon insert ────────────────────────────────────────────────────────
  const sectionsJson = JSON.stringify(body.sections_charged ?? []);

  const rows = await db`
    INSERT INTO cases (
      id, station_id, title, fir_number, incident_date,
      law_applicable, sections_charged, category,
      priority_score, priority_level, status, location,
      is_pocso, charge_sheet_deadline, charge_sheet_status,
      description, created_at, updated_at
    ) VALUES (
      ${id}, ${stationId},
      ${body.title ?? "New Case"},
      ${body.fir_number ?? null},
      ${incidentDate},
      ${law},
      ${sectionsJson}::jsonb,
      ${category},
      ${score}, ${level},
      'open',
      ${body.location ?? null},
      ${isPocso},
      ${charge_sheet_deadline},
      'pending',
      ${body.description ?? null},
      ${now}, ${now}
    )
    RETURNING *
  `;

  if (rows !== null && rows[0]) {
    return NextResponse.json(rows[0], { status: 201 });
  }

  // ── Demo fallback ──────────────────────────────────────────────────────
  const caseObj = {
    id,
    fir_number: body.fir_number ?? null,
    case_number: null,
    station_id: stationId,
    title: body.title ?? "New Case",
    incident_date: incidentDate,
    law_applicable: law,
    sections_charged: body.sections_charged ?? [],
    category,
    priority_score: score,
    priority_level: level,
    status: "open",
    location: body.location ?? null,
    is_pocso: isPocso,
    charge_sheet_deadline,
    charge_sheet_status: "pending",
    description: body.description ?? null,
    created_at: now,
    updated_at: now,
  };

  return NextResponse.json(caseObj, { status: 201 });
}
