/**
 * GET /api/v1/search?q=...&limit=10
 *
 * Searches cases, law sections, warrants, and persons.
 * When Neon is configured, queries the real database.
 * Falls back to demo stubs when DATABASE_URL is absent.
 */

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

interface CaseRow {
  id: string;
  case_number: string | null;
  fir_number: string | null;
  title: string;
  status: string;
  priority_score: number;
}

interface SectionRow {
  id: string;
  section_number: string;
  section_name: string;
  law_type: string;
}

interface WarrantRow {
  id: string;
  accused_name: string;
  warrant_type: string;
  status: string;
}

interface PersonRow {
  id: string;
  subject_name: string | null;
  full_name: string | null;
  category: string | null;
  current_status: string | null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "6"), 20);

  if (!q) {
    return NextResponse.json({ cases: [], sections: [], warrants: [], persons: [] });
  }

  const pattern = `%${q}%`;

  // ── Try Neon ────────────────────────────────────────────────────────────
  const [caseRows, sectionRows, warrantRows, personRows] = await Promise.all([
    db<CaseRow>`
      SELECT id, case_number, fir_number, title, status, priority_score
      FROM cases
      WHERE title ILIKE ${pattern}
         OR fir_number ILIKE ${pattern}
         OR case_number ILIKE ${pattern}
      ORDER BY priority_score DESC
      LIMIT ${limit}
    `,
    db<SectionRow>`
      SELECT id, section_number, section_name, law_type
      FROM law_sections
      WHERE section_number ILIKE ${pattern}
         OR section_name ILIKE ${pattern}
         OR law_type ILIKE ${pattern}
      LIMIT ${limit}
    `,
    db<WarrantRow>`
      SELECT id, accused_name, warrant_type, status
      FROM warrants
      WHERE accused_name ILIKE ${pattern}
         OR warrant_type ILIKE ${pattern}
      LIMIT ${limit}
    `,
    db<PersonRow>`
      SELECT id, subject_name, full_name, category, current_status
      FROM (
        SELECT id, subject_name, NULL::text AS full_name, category, current_status FROM missing_persons
        UNION ALL
        SELECT id, NULL::text AS subject_name, full_name, 'history_sheet' AS category, 'active' AS current_status FROM history_sheets
      ) p
      WHERE subject_name ILIKE ${pattern}
         OR full_name ILIKE ${pattern}
      LIMIT ${limit}
    `,
  ]);

  // If Neon returned real data (not null), use it
  if (caseRows !== null) {
    return NextResponse.json({
      cases: caseRows,
      sections: sectionRows ?? [],
      warrants: warrantRows ?? [],
      persons: personRows ?? [],
    });
  }

  // ── Demo fallback ───────────────────────────────────────────────────────
  const qLower = q.toLowerCase();

  const demoCases: CaseRow[] = [
    { id: "case-001", case_number: "NTR/2024/001", fir_number: "FIR-001", title: "Murder at Governorpet", status: "open", priority_score: 95 },
    { id: "case-002", case_number: "NTR/2024/002", fir_number: "FIR-002", title: "Robbery at Benz Circle", status: "under_investigation", priority_score: 72 },
    { id: "case-003", case_number: "NTR/2024/003", fir_number: "FIR-003", title: "UPI Fraud Case", status: "open", priority_score: 65 },
    { id: "case-004", case_number: "NTR/2024/004", fir_number: "FIR-004", title: "POCSO - Child Protection", status: "open", priority_score: 100 },
    { id: "case-005", case_number: "NTR/2024/005", fir_number: "FIR-005", title: "Missing Person - Latha", status: "open", priority_score: 75 },
  ].filter(
    (c) =>
      c.title.toLowerCase().includes(qLower) ||
      (c.fir_number ?? "").toLowerCase().includes(qLower) ||
      (c.case_number ?? "").toLowerCase().includes(qLower),
  );

  const demoSections: SectionRow[] = [
    { id: "s-001", section_number: "103", section_name: "Murder", law_type: "BNS" },
    { id: "s-002", section_number: "309", section_name: "Attempt to murder", law_type: "BNS" },
    { id: "s-003", section_number: "317", section_name: "Hurt", law_type: "BNS" },
    { id: "s-004", section_number: "302", section_name: "Murder", law_type: "IPC" },
    { id: "s-005", section_number: "376", section_name: "Rape", law_type: "IPC" },
    { id: "s-006", section_number: "66C", section_name: "Identity theft", law_type: "IT Act" },
    { id: "s-007", section_number: "420", section_name: "Cheating", law_type: "IPC" },
    { id: "s-008", section_number: "354", section_name: "Assault on woman", law_type: "IPC" },
  ].filter(
    (s) =>
      s.section_number.toLowerCase().includes(qLower) ||
      s.section_name.toLowerCase().includes(qLower) ||
      s.law_type.toLowerCase().includes(qLower),
  );

  const demoWarrants: WarrantRow[] = [
    { id: "w-001", accused_name: "Ravi Kumar", warrant_type: "NBW", status: "pending" },
    { id: "w-002", accused_name: "Suresh Babu", warrant_type: "arrest", status: "executed" },
    { id: "w-003", accused_name: "Anand Reddy", warrant_type: "NBW", status: "pending" },
  ].filter(
    (w) =>
      w.accused_name.toLowerCase().includes(qLower) ||
      w.warrant_type.toLowerCase().includes(qLower),
  );

  const demoPersons: PersonRow[] = [
    { id: "p-001", subject_name: "Kavitha Devi", full_name: null, category: "missing_person", current_status: "missing" },
    { id: "p-002", subject_name: "Arjun Rao", full_name: null, category: "history_sheet", current_status: "active" },
  ].filter(
    (p) =>
      (p.subject_name ?? "").toLowerCase().includes(qLower) ||
      (p.full_name ?? "").toLowerCase().includes(qLower),
  );

  return NextResponse.json({
    cases: demoCases.slice(0, limit),
    sections: demoSections.slice(0, limit),
    warrants: demoWarrants.slice(0, limit),
    persons: demoPersons.slice(0, limit),
  });
}
