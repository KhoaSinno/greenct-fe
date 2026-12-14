"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Moon,
  Sun,
  QrCode,
  Menu,
  X,
  Compass,
  Box,
  Sparkles,
} from "lucide-react";
import { SITE_CONFIG } from "@/data/site";
import { QrCodeCard } from "./QrCodeCard";

export function Header() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("home");

  useEffect(() => {
    const isDark =
      document.documentElement.getAttribute("data-theme") === "dark";
    setDark(isDark);

    const onScroll = () => {
      if (pathname !== "/") return;
      const tourEl = document.getElementById("tour-360");
      const prodEl = document.getElementById("san-pham-3d");
      const y = window.scrollY + 140;
      if (prodEl && y >= prodEl.offsetTop) {
        setActiveHash("products");
      } else if (tourEl && y >= tourEl.offsetTop) {
        setActiveHash("tour360");
      } else {
        setActiveHash("home");
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("ctge-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("ctge-theme", "light");
    }
  };

  const navItems = [
    { id: "home", label: "Khám phá", href: "/#home", icon: Sparkles },
    { id: "tour360", label: "Tour 360° Cần Thơ", href: "/#tour-360", icon: Compass },
    { id: "products", label: "Sản phẩm 3D & AR", href: "/#san-pham-3d", icon: Box },
  ];

  const isNavActive = (id: string) => {
    if (pathname.startsWith("/san-pham")) return id === "products";
    if (pathname.startsWith("/trai-nghiem-360")) return id === "tour360";
    return activeHash === id;
  };

  return (
    <>
      <header
        className="sticky top-0 z-40 h-[61px] border-b transition-colors"
        style={{
          background: "var(--glass)",
          borderColor: "var(--line)",
          backdropFilter: "saturate(1.3) blur(14px)",
        }}
      >
        <div className="gv-wrap flex h-[60px] items-center justify-between gap-2">
          {/* Left: Brand Logo Plate */}
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-[42px] px-2 items-center justify-center rounded-[11px] shrink-0 border overflow-hidden"
              style={{
                background: "#F7F4EA",
                borderColor: "#EADFD1",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo_ct.webp"
                alt="CANTHO GREEN EXPO 2027 Logo"
                className="h-[34px] w-auto object-contain"
              />
            </div>
            <div className="hidden sm:flex flex-col leading-tight min-w-0">
              <span
                className="text-[13.5px] font-extrabold tracking-[0.6px] uppercase truncate"
                style={{ color: "var(--ink)" }}
              >
                {SITE_CONFIG.brandName}
              </span>
              <span
                className="font-cond text-[11px] font-semibold uppercase tracking-wider truncate"
                style={{ color: "var(--muted)" }}
              >
                Triển lãm Số 3D · AR · 360°
              </span>
            </div>
          </Link>

          {/* Center: Pill Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="rounded-full px-3.5 py-2 text-[14.5px] font-semibold transition-colors"
                  style={
                    active
                      ? { background: "var(--green)", color: "var(--on-green)" }
                      : { color: "var(--muted)" }
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Tools (Theme, QR, Expo Badge, Mobile Menu) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Đổi giao diện Sáng / Tối"
              title="Đổi giao diện Sáng / Tối"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-105 cursor-pointer"
              style={{ background: "var(--green-soft)", color: "var(--ink)" }}
            >
              {dark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Mở mã QR trên điện thoại"
              title="Quét QR mở trên điện thoại để xem AR"
              className="flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-105 cursor-pointer"
              style={{ background: "var(--green-soft)", color: "var(--ink)" }}
            >
              <QrCode className="h-4.5 w-4.5" />
            </button>

            <Link
              href="/#san-pham-3d"
              className="hidden lg:inline-flex h-10 items-center gap-2 rounded-full border pl-3 pr-1.5 text-[13px] font-bold transition-colors"
              style={{
                background: "var(--green-soft)",
                borderColor: "var(--line-2)",
                color: "var(--green-ink)",
              }}
            >
              <span>Trải nghiệm 3D/AR</span>
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold"
                style={{ background: "var(--cta)", color: "var(--cta-ink)" }}
              >
                3D
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Mở menu"
              className="flex md:hidden h-10 w-10 items-center justify-center rounded-full cursor-pointer"
              style={{ background: "var(--green-soft)", color: "var(--ink)" }}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-b px-4 py-3 flex flex-col gap-1.5"
            style={{
              background: "var(--glass-2)",
              borderColor: "var(--line)",
            }}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.id);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold"
                  style={
                    active
                      ? { background: "var(--green)", color: "var(--on-green)" }
                      : { color: "var(--ink)" }
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* QR Modal */}
      {qrOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setQrOpen(false)}
        >
          <div
            className="relative w-full max-w-[340px]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              aria-label="Đóng"
              className="absolute -top-3 -right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border shadow-md cursor-pointer"
              style={{
                background: "var(--surface)",
                borderColor: "var(--line-2)",
                color: "var(--ink)",
              }}
            >
              <X className="h-4 w-4" />
            </button>
            <QrCodeCard label="Mở CANTHO GREEN EXPO trên điện thoại" />
          </div>
        </div>
      )}
    </>
  );
}
