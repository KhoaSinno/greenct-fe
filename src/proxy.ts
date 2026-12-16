import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const ADMIN_COOKIE_NAME = "ctge_admin_session";
const ADMIN_JWT_AUDIENCE = "admin";

function getSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "cantho-green-expo-2027-dev-fallback-secret-change-in-prod";
  return new TextEncoder().encode(secret);
}

async function hasValidAdminCookie(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      audience: ADMIN_JWT_AUDIENCE,
    });
    return payload.role === "ADMIN" && typeof payload.sub === "string";
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const adminHostname = (process.env.ADMIN_HOSTNAME || "").trim().toLowerCase();

  // Optional production subdomain isolation (e.g., ADMIN_HOSTNAME=admin.canthoexpo.vn)
  if (adminHostname) {
    const isAdminHost = host === adminHostname;

    // On public domain, hide /admin* completely with 404
    if (!isAdminHost && pathname.startsWith("/admin")) {
      return new NextResponse("Not Found", { status: 404 });
    }

    // On admin subdomain, rewrite root "/" or non-prefixed paths cleanly to /admin/*
    if (
      isAdminHost &&
      !pathname.startsWith("/admin") &&
      !pathname.startsWith("/api/") &&
      !pathname.startsWith("/_next/") &&
      !pathname.includes(".")
    ) {
      const targetPath = pathname === "/" ? "/admin" : `/admin${pathname}`;
      const rewriteUrl = new URL(targetPath, request.url);
      rewriteUrl.search = request.nextUrl.search;
      return NextResponse.rewrite(rewriteUrl);
    }
  }

  // Only enforce admin auth on /admin/* and /api/admin/*
  const isAdminRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (!isAdminRoute) {
    return NextResponse.next();
  }

  // Allow login page and auth login/logout/me endpoints
  if (
    pathname === "/admin/login" ||
    pathname === "/api/admin/auth/login" ||
    pathname === "/api/admin/auth/logout" ||
    pathname === "/api/admin/auth/me"
  ) {
    return NextResponse.next();
  }

  const authenticated = await hasValidAdminCookie(request);

  if (!authenticated) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json(
        { error: "Unauthorized — vui lòng đăng nhập Admin." },
        { status: 401 }
      );
    }

    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico|woff2|glb|usdz|mp3)$).*)",
  ],
};
