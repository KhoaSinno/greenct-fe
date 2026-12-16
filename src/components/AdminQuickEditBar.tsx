"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, ShieldCheck } from "lucide-react";

interface AdminQuickEditBarProps {
  editHref?: string;
  editLabel?: string;
}

/**
 * Invisible to public visitors.
 * Renders a subtle floating quick-edit pill ONLY when an authenticated Admin
 * session cookie (`ctge_admin_session`) is active in the current browser.
 */
export function AdminQuickEditBar({
  editHref = "/admin",
  editLabel = "Vào trang Quản trị",
}: AdminQuickEditBarProps) {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.authenticated && data?.admin?.email) {
          setAdminEmail(data.admin.email);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!adminEmail) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40">
      <div
        className="inline-flex items-center gap-2.5 rounded-full border px-3.5 py-2 text-xs font-bold shadow-lg"
        style={{
          background: "rgba(0, 42, 21, 0.94)",
          borderColor: "rgba(198, 234, 143, 0.45)",
          color: "#ECF3EA",
          backdropFilter: "blur(8px)",
        }}
      >
        <ShieldCheck className="h-4 w-4 text-[#C6EA8F]" />
        <span className="hidden sm:inline opacity-85">Admin</span>
        <Link
          href={editHref}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-transform hover:scale-105"
          style={{ background: "#FFCF82", color: "#2A1D03" }}
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>{editLabel}</span>
        </Link>
      </div>
    </div>
  );
}
