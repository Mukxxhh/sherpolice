/**
 * Backend proxy utility for Next.js API routes.
 *
 * When BACKEND_URL is set (e.g. https://sher-api.railway.app),
 * requests are forwarded to the real FastAPI backend.
 * When BACKEND_URL is empty, routes return demo/stub data.
 */

import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL?.replace(/\/$/, "") ?? "";

/**
 * Forward a request to the FastAPI backend.
 * Returns null if no backend is configured (caller should return demo data).
 */
export async function proxyToBackend(
  req: NextRequest,
  path: string,
  options?: { method?: string; body?: string | null },
): Promise<NextResponse | null> {
  if (!BACKEND_URL) return null;

  const url = `${BACKEND_URL}${path}`;
  const headers = new Headers();

  // Forward auth header
  const auth = req.headers.get("authorization");
  if (auth) headers.set("Authorization", auth);

  // Forward content type
  const ct = req.headers.get("content-type");
  if (ct) headers.set("Content-Type", ct);

  headers.set("Accept", "application/json");

  try {
    const res = await fetch(url, {
      method: options?.method ?? req.method,
      headers,
      body: options?.body ?? (req.method !== "GET" && req.method !== "HEAD" ? await req.text() : null),
    });

    const data = await res.text();
    return new NextResponse(data, {
      status: res.status,
      headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
  } catch (err) {
    console.error(`[proxy] ${path} failed:`, err);
    // Fall through — caller returns demo data
    return null;
  }
}

/**
 * Quick check if backend is configured.
 */
export function hasBackend(): boolean {
  return !!BACKEND_URL;
}
