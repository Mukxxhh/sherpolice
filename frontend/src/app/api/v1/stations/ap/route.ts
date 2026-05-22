import { NextResponse } from "next/server";

const STATIONS = [
  { id: "00000000-0000-0000-0000-000000000002", code: "NTR-01", name: "One Town", district: "NTR" },
  { id: "00000000-0000-0000-0000-000000000003", code: "NTR-02", name: "Patamata", district: "NTR" },
  { id: "00000000-0000-0000-0000-000000000004", code: "NTR-03", name: "Benz Circle", district: "NTR" },
  { id: "00000000-0000-0000-0000-000000000005", code: "KSH-01", name: "Governorpet", district: "Krishna" },
  { id: "00000000-0000-0000-0000-000000000006", code: "KSH-02", name: "Labbipet", district: "Krishna" },
  { id: "00000000-0000-0000-0000-000000000007", code: "GTR-01", name: "Guntur Town", district: "Guntur" },
];

export async function GET() {
  return NextResponse.json({ items: STATIONS, total: STATIONS.length });
}
