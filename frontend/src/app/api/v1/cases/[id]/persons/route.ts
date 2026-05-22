import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json([]);
}

export async function POST() {
  return NextResponse.json({
    id: "00000000-0000-0000-0000-000000000099",
    created_at: new Date().toISOString(),
  });
}
