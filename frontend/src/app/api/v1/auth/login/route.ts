import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({})) as Record<string, string>;
  const { badge_number, password } = body;

  if (badge_number === "AP000001" && password === "ChangeMe#12345") {
    return NextResponse.json({
      access_token: "demo.access.AP000001",
      token_type: "bearer",
    });
  }

  return NextResponse.json(
    { detail: "Invalid badge number or password" },
    { status: 401 },
  );
}
