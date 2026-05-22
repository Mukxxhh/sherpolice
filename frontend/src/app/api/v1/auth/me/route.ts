import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer demo.")) {
    return NextResponse.json({ detail: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: "00000000-0000-0000-0000-000000000001",
      badge_number: "AP000001",
      full_name: "Demo Officer",
      rank: "Sub-Inspector",
      rank_level: 5,
      station_id: "00000000-0000-0000-0000-000000000002",
      assistant_name: "ASSIST",
      preferred_language: "en",
      mfa_enabled: false,
    },
    advisory: "DEMO MODE — No real data. For authorised use only.",
  });
}
