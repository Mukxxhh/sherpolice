import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createToken, verifyPassword } from "@/lib/auth";

interface UserRow {
  id: string;
  badge_number: string;
  full_name: string;
  rank: string;
  station_id: string;
  role: string;
  password_hash: string;
  assistant_name: string | null;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({})) as Record<string, string>;
  const { badge_number, password } = body;

  if (!badge_number || !password) {
    return NextResponse.json({ detail: "Badge number and password required" }, { status: 400 });
  }

  // ── Try real Neon database ──────────────────────────────────────────────
  const rows = await db<UserRow>`
    SELECT id, badge_number, full_name, rank, station_id, role, password_hash, assistant_name
    FROM officers
    WHERE badge_number = ${badge_number}
    LIMIT 1
  `;

  if (rows !== null) {
    // Neon is connected
    const user = rows[0];
    if (!user) {
      return NextResponse.json({ detail: "Invalid badge number or password" }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ detail: "Invalid badge number or password" }, { status: 401 });
    }

    const token = await createToken({
      user_id: user.id,
      badge_number: user.badge_number,
      full_name: user.full_name,
      rank: user.rank,
      rank_level: 5,
      station_id: user.station_id,
      station_name: "Police Station",
      role: user.role,
    });

    return NextResponse.json({
      access_token: token ?? `demo.${user.badge_number}`,
      token_type: "bearer",
      user: {
        id: user.id,
        badge_number: user.badge_number,
        full_name: user.full_name,
        rank: user.rank,
        station_id: user.station_id,
        role: user.role,
        assistant_name: user.assistant_name ?? "ASSISTANT",
      },
    });
  }

  // ── Demo fallback (no DATABASE_URL configured) ──────────────────────────
  const DEMO_USERS: Record<string, { password: string; name: string; rank: string; role: string }> = {
    AP000001: { password: "ChangeMe#12345", name: "Demo Inspector", rank: "Inspector", role: "officer" },
    AP000002: { password: "Admin@123", name: "Station Admin", rank: "SI", role: "admin" },
  };

  const demo = DEMO_USERS[badge_number];
  if (!demo || password !== demo.password) {
    return NextResponse.json({ detail: "Invalid badge number or password" }, { status: 401 });
  }

  const token = await createToken({
    user_id: `demo-${badge_number}`,
    badge_number,
    full_name: demo.name,
    rank: demo.rank,
    rank_level: demo.rank === "Inspector" ? 6 : 5,
    station_id: "demo-station-001",
    station_name: "1 Town Police Station",
    district: "NTR District, Vijayawada",
    assistant_name: "SHER",
    role: demo.role,
  });

  return NextResponse.json({
    access_token: token ?? `demo.access.${badge_number}`,
    token_type: "bearer",
    user: {
      id: `demo-${badge_number}`,
      badge_number,
      full_name: demo.name,
      rank: demo.rank,
      station_id: "demo-station",
      role: demo.role,
      assistant_name: "ASSISTANT",
    },
  });
}
