import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "./db";

export const ADMIN_COOKIE_NAME = "ctge_admin_session";
const ADMIN_JWT_AUDIENCE = "admin";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionPayload {
  sub: string;
  email: string;
  role: "ADMIN";
  aud: "admin";
}

function getJwtSecretBytes(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "cantho-green-expo-2027-dev-fallback-secret-change-in-prod";
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(payload: {
  id: string;
  email: string;
}): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: "ADMIN",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.id)
    .setAudience(ADMIN_JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecretBytes());
}

export async function verifyAdminToken(
  token: string | undefined | null
): Promise<AdminSessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      audience: ADMIN_JWT_AUDIENCE,
    });
    if (
      payload.role !== "ADMIN" ||
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      role: "ADMIN",
      aud: "admin",
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

/**
 * Defense-in-depth helper for every /api/admin/* route handler.
 */
export async function requireAdmin(): Promise<
  | { ok: true; session: AdminSessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized — vui lòng đăng nhập Admin." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}

export function attachAdminSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearAdminSessionCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * In-memory login rate limiter: max 5 failed attempts per 15 minutes per IP.
 */
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

export function checkLoginRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now > record.resetAt) {
    return { allowed: true };
  }
  if (record.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((record.resetAt - now) / 1000),
    };
  }
  return { allowed: true };
}

export function recordFailedLogin(ip: string) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now > record.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    record.count += 1;
  }
}

export function clearFailedLogins(ip: string) {
  loginAttempts.delete(ip);
}

/**
 * Verify admin credentials against PostgreSQL AdminUser first,
 * with safe fallback to .env credentials if DB is not yet seeded.
 */
export async function authenticateAdmin(
  emailInput: string,
  passwordInput: string
): Promise<{ id: string; email: string } | null> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !passwordInput) return null;

  if (isDatabaseConfigured()) {
    try {
      const user = await prisma.adminUser.findUnique({ where: { email } });
      if (user && user.isActive && user.role === "ADMIN") {
        const match = await bcrypt.compare(passwordInput, user.passwordHash);
        if (match) {
          await prisma.adminUser
            .update({
              where: { id: user.id },
              data: { lastLoginAt: new Date() },
            })
            .catch(() => {});
          return { id: user.id, email: user.email };
        }
        return null;
      }
    } catch {
      // Fall through to env check if DB is temporarily unreachable
    }
  }

  const envEmail = (process.env.ADMIN_EMAIL || "admin@canthoexpo.vn")
    .trim()
    .toLowerCase();
  if (email !== envEmail) return null;

  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (envHash && envHash.startsWith("$2")) {
    const ok = await bcrypt.compare(passwordInput, envHash);
    return ok ? { id: "env-admin", email: envEmail } : null;
  }

  const envPlain = process.env.ADMIN_PASSWORD || "ChangeMeExpo2027!";
  if (passwordInput === envPlain) {
    return { id: "env-admin", email: envEmail };
  }

  return null;
}
