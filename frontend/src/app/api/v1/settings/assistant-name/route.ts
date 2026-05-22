import { NextRequest, NextResponse } from "next/server";

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({})) as Record<string, string>;
  return NextResponse.json({
    id: "00000000-0000-0000-0000-000000000001",
    badge_number: "AP000001",
    full_name: "Demo Officer",
    rank: "Sub-Inspector",
    rank_level: 5,
    station_id: "00000000-0000-0000-0000-000000000002",
    assistant_name: body.assistant_name ?? "ASSIST",
    preferred_language: "en",
    mfa_enabled: false,
  });
}
