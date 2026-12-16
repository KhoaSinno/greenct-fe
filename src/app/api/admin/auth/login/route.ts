import { NextRequest, NextResponse } from "next/server";
import {
  attachAdminSessionCookie,
  authenticateAdmin,
  checkLoginRateLimit,
  clearFailedLogins,
  recordFailedLogin,
  signAdminToken,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const rateCheck = checkLoginRateLimit(ip);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Quá nhiều lần đăng nhập sai. Vui lòng thử lại sau ${Math.ceil(
          (rateCheck.retryAfterSeconds ?? 60) / 60
        )} phút.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";

    const admin = await authenticateAdmin(email, password);
    if (!admin) {
      recordFailedLogin(ip);
      return NextResponse.json(
        { error: "Email hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    clearFailedLogins(ip);
    const token = await signAdminToken(admin);

    const res = NextResponse.json({
      ok: true,
      admin: { id: admin.id, email: admin.email, role: "ADMIN" },
    });
    attachAdminSessionCookie(res, token);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu đăng nhập không hợp lệ." },
      { status: 400 }
    );
  }
}
