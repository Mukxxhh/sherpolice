/**
 * Neon PostgreSQL connection helper for Next.js API routes.
 * Gracefully falls back to null if DATABASE_URL is not configured.
 */

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let _sql: NeonQueryFunction<false, false> | null = null;

function getSql(): NeonQueryFunction<false, false> | null {
  if (_sql) return _sql;
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  try {
    _sql = neon(url);
    return _sql;
  } catch {
    return null;
  }
}

/**
 * Run a raw SQL query against Neon.
 * Returns null when DATABASE_URL is not set (demo mode).
 *
 * Usage:
 *   const rows = await db`SELECT * FROM cases WHERE station_id = ${stationId}`
 *   if (rows === null) { ... demo fallback ... }
 */
export async function db<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[] | null> {
  const sql = getSql();
  if (!sql) return null;
  try {
    const result = await sql(strings, ...values);
    return result as T[];
  } catch (err) {
    console.error("[db] Query error:", err);
    return null;
  }
}

/** True when a real DATABASE_URL is configured */
export function isDbConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}
