"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Box,
  Compass,
  ExternalLink,
  FolderOpen,
  LayoutDashboard,
  LogOut,
} from "lucide-react";

interface AdminShellProps {
  children: React.ReactNode;
  adminEmail?: string;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Sản phẩm 3D & AR", icon: Box, exact: false },
  {
    href: "#phase2-tours",
    label: "Tour 360°",
    icon: Compass,
    exact: false,
    soon: "Phase 2",
  },
  {
    href: "#phase2-media",
    label: "Thư viện Media",
    icon: FolderOpen,
    exact: false,
    soon: "Phase 2",
  },
];

export function AdminShell({ children, adminEmail }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ background: "var(--bg)" }}>
      {/* Left Sidebar */}
      <aside
        className="w-full lg:w-[260px] shrink-0 border-b lg:border-b-0 lg:border-r flex flex-col justify-between p-4"
        style={{
          background: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div className="space-y-6">
          {/* Brand */}
          <Link href="/admin" className="flex items-center gap-2.5">
            <div
              className="flex h-10 px-2 items-center justify-center rounded-[10px] border shrink-0"
              style={{ background: "#F7F4EA", borderColor: "#EADFD1" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo_ct.webp"
                alt="Logo"
                className="h-7 w-auto object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wide truncate">
                CANTHO EXPO 2027
              </div>
              <div
                className="font-cond text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--green)" }}
              >
                Admin CMS · Phase 1
              </div>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : !item.soon && pathname.startsWith(item.href);

              if (item.soon) {
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-[12px] px-3 py-2.5 text-sm font-semibold opacity-55 cursor-not-allowed shrink-0"
                    style={{ color: "var(--muted)" }}
                    title="Sẽ triển khai ở Phase 2"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        background: "var(--surface-2)",
                        color: "var(--muted)",
                      }}
                    >
                      {item.soon}
                    </span>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-sm font-bold transition-colors shrink-0"
                  style={
                    isActive
                      ? { background: "var(--green)", color: "var(--on-green)" }
                      : { color: "var(--ink)" }
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div
          className="mt-4 lg:mt-8 pt-4 border-t flex flex-row lg:flex-col gap-2 items-center lg:items-stretch justify-between"
          style={{ borderColor: "var(--line)" }}
        >
          {adminEmail && (
            <div
              className="hidden lg:block truncate rounded-[10px] px-3 py-2 text-xs font-medium"
              style={{ background: "var(--surface-2)", color: "var(--muted)" }}
              title={adminEmail}
            >
              {adminEmail}
            </div>
          )}
          <Link
            href="/"
            target="_blank"
            className="gv-btn-soft text-xs !py-2 !px-3"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Xem trang khách</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="gv-btn-ghost text-xs !py-2 !px-3"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
        {children}
      </div>
    </div>
  );
}
