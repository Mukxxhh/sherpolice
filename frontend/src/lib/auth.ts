/**
 * Auth helpers — JWT (jose) + demo bypass.
 *
 * DEMO MODE (no DATABASE_URL):
 *   getCurrentUser() always returns DEMO_USER — zero token checking.
 *   This lets every feature work out-of-the-box in development.
 *
 * PRODUCTION (DATABASE_URL set):
 *   getCurrentUser() verifies the JWT from Authorization header / cookie.
 */

import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import bcrypt from 'bcryptjs'

// ─── Payload shape ────────────────────────────────────────────────────────────

export interface UserPayload {
  user_id: string
  badge_number: string
  full_name: string
  rank: string
  rank_level: number
  station_id: string
  station_name: string
  district?: string
  assistant_name?: string
  preferred_language?: string
  role?: string
}

// ─── Demo user (returned when DATABASE_URL is not configured) ─────────────────

export const DEMO_USER: UserPayload = {
  user_id: 'demo-user-001',
  badge_number: 'AP000001',
  full_name: 'Inspector K. Raju',
  rank: 'Inspector',
  rank_level: 6,
  station_id: 'demo-station-001',
  station_name: '1 Town Police Station',
  district: 'NTR District, Vijayawada',
  assistant_name: 'SHER',
  preferred_language: 'en',
  role: 'officer',
}

// ─── JWT secret ───────────────────────────────────────────────────────────────

function getSecret(): Uint8Array {
  const s = process.env.JWT_SECRET || 'sher-dev-secret-32-chars-minimum!!'
  return new TextEncoder().encode(s)
}

// ─── Token creation ───────────────────────────────────────────────────────────

export async function createToken(payload: UserPayload): Promise<string> {
  return new SignJWT(payload as unknown as JWTPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(getSecret())
}

// ─── Token verification ───────────────────────────────────────────────────────

export async function verifyToken(token: string): Promise<UserPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    return payload as unknown as UserPayload
  } catch {
    return null
  }
}

// ─── Get current user from request ───────────────────────────────────────────
// DEMO MODE: if DATABASE_URL is absent, skip all token checking

export async function getCurrentUser(req: Request | { headers: { get(name: string): string | null } }): Promise<UserPayload> {
  // Demo mode — return the demo user without any token validation
  if (!process.env.DATABASE_URL) {
    return DEMO_USER
  }

  // Production — validate JWT
  const authHeader = req.headers.get('authorization')
  const cookieHeader = req.headers.get('cookie')

  const token =
    authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : cookieHeader?.match(/sher_token=([^;]+)/)?.[1]

  if (!token) throw new Error('No authentication token provided')

  const payload = await verifyToken(token)
  if (!payload) throw new Error('Invalid or expired token')

  return payload
}

// ─── requireAuth wrapper ──────────────────────────────────────────────────────

type Handler = (req: Request, user: UserPayload) => Promise<Response>

export function requireAuth(handler: Handler): Handler {
  return async (req: Request) => {
    try {
      const user = await getCurrentUser(req)
      return handler(req, user)
    } catch (err) {
      return Response.json(
        { detail: (err as Error).message || 'Unauthorized' },
        { status: 401 },
      )
    }
  }
}

// ─── Password helpers ─────────────────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash)
}

// ─── Bearer token extraction ──────────────────────────────────────────────────

export function extractBearerToken(header: string | null): string | null {
  if (!header?.startsWith('Bearer ')) return null
  return header.slice(7).trim() || null
}
