"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("admin@canthoexpo.vn");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Đăng nhập thất bại.");
        setLoading(false);
        return;
      }
      router.replace(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4"
      style={{ background: "var(--bg)" }}
    >
      <div
        className="w-full max-w-[420px] rounded-[24px] border p-6 sm:p-8 space-y-6"
        style={{
          background: "var(--surface)",
          borderColor: "var(--line)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        <div className="flex flex-col items-center text-center gap-3">
          <div
            className="flex h-14 px-3.5 items-center justify-center rounded-[14px] border"
            style={{ background: "#F7F4EA", borderColor: "#EADFD1" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo_ct.webp"
              alt="CANTHO GREEN EXPO 2027"
              className="h-10 w-auto object-contain"
            />
          </div>
          <div>
            <span className="gv-ey !text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>CỔNG QUẢN TRỊ NỘI DUNG</span>
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
              Đăng nhập Admin
            </h1>
            <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              CANTHO GREEN EXPO 2027 · Quản trị tài nguyên 3D, AR &amp; 360°
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--muted)" }}
            >
              Email quản trị
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4"
                style={{ color: "var(--muted)" }}
              />
              <input
                id="admin-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[14px] border py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[var(--green)]"
                style={{
                  background: "var(--bg)",
                  borderColor: "var(--line-2)",
                  color: "var(--ink)",
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--muted)" }}
            >
              Mật khẩu
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4"
                style={{ color: "var(--muted)" }}
              />
              <input
                id="admin-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu Admin..."
                className="w-full rounded-[14px] border py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[var(--green)]"
                style={{
                  background: "var(--bg)",
                  borderColor: "var(--line-2)",
                  color: "var(--ink)",
                }}
              />
            </div>
          </div>

          {error && (
            <div
              className="rounded-[12px] border px-3.5 py-2.5 text-xs font-semibold"
              style={{
                background: "rgba(178, 67, 44, 0.08)",
                borderColor: "var(--danger)",
                color: "var(--danger)",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="gv-btn-pri w-full text-sm !py-3 disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <span>Đăng nhập Quản trị</span>
            )}
          </button>
        </form>

        <div
          className="pt-4 border-t flex items-center justify-between text-xs"
          style={{ borderColor: "var(--line)", color: "var(--muted)" }}
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-semibold hover:underline"
            style={{ color: "var(--green)" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Về trang triển lãm</span>
          </Link>
          <span>HttpOnly JWT · Rate-Limited</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormInner />
    </Suspense>
  );
}
