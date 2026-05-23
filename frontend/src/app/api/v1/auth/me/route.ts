import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    return NextResponse.json({
      user: {
        id: user.user_id,
        badge_number: user.badge_number,
        full_name: user.full_name,
        rank: user.rank,
        rank_level: user.rank_level,
        station_id: user.station_id,
        station_name: user.station_name,
        district: user.district,
        assistant_name: user.assistant_name,
        preferred_language: user.preferred_language,
        role: user.role,
        mfa_enabled: false,
      },
      advisory: !process.env.DATABASE_URL
        ? "DEMO MODE — No real data. For authorised use only."
        : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { detail: (err as Error).message || "Unauthorized" },
      { status: 401 },
    );
  }
}
