import { NextRequest, NextResponse } from "next/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isResourcePath(pathname: string): boolean {
  const last = pathname.split("/").filter(Boolean).at(-1) ?? "";
  return UUID_RE.test(last);
}

function stubResource(id: string) {
  return {
    id,
    status: "demo",
    title: "Demo Record",
    detail: "Demo mode — no real data",
    items: [],
    total: 0,
    priority_level: "medium",
    priority_score: 50,
    law_applicable: "BNS",
    incident_date: new Date().toISOString().slice(0, 10),
    fir_number: null,
    case_number: null,
    station_id: "00000000-0000-0000-0000-000000000002",
    category: "other",
    location: null,
    is_pocso: false,
    charge_sheet_deadline: null,
    charge_sheet_status: null,
    transfer_history: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export async function GET(req: NextRequest) {
  const { pathname } = new URL(req.url);
  if (isResourcePath(pathname)) {
    const id = pathname.split("/").filter(Boolean).at(-1)!;
    return NextResponse.json(stubResource(id));
  }
  return NextResponse.json([]);
}

export async function POST(_req: NextRequest) {
  return NextResponse.json({
    id: "00000000-0000-0000-0000-000000000099",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
}

export async function PUT(_req: NextRequest) {
  return NextResponse.json({ updated: true, updated_at: new Date().toISOString() });
}

export async function PATCH(_req: NextRequest) {
  return NextResponse.json({ updated: true, updated_at: new Date().toISOString() });
}

export async function DELETE(_req: NextRequest) {
  return NextResponse.json({ deleted: true });
}
