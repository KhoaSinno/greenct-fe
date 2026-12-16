"use client";

import { useEffect, useState } from "react";
import {
  ExternalLink,
  FolderOpen,
  HardDrive,
  Loader2,
  Trash2,
  Sparkles,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";

interface MediaRow {
  id: string;
  storageKey: string;
  publicUrl: string;
  kind: string;
  mimeType: string;
  sizeBytes: number;
  status: "ACTIVE" | "ORPHAN";
  createdAt: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const KIND_LABELS: Record<string, string> = {
  GLB_DESKTOP: "3D GLB (Desktop)",
  GLB_MOBILE: "3D GLB (Mobile)",
  USDZ: "iOS AR (.usdz)",
  IMAGE: "Ảnh Poster",
  TOUR_ZIP: "Gói Tour 360°",
  TTS_AUDIO: "Audio TTS (.mp3)",
  RAW_3D: "3D Raw",
};

export default function AdminMediaPage() {
  const [assets, setAssets] = useState<MediaRow[]>([]);
  const [driver, setDriver] = useState("local");
  const [summary, setSummary] = useState({
    totalCount: 0,
    totalBytes: 0,
    orphanCount: 0,
    orphanBytes: 0,
  });
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "ORPHAN">("ALL");
  const [kindFilter, setKindFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const loadMedia = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (kindFilter !== "ALL") qs.set("kind", kindFilter);
      const res = await fetch(`/api/admin/media?${qs.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setAssets(data.assets || []);
        setDriver(data.driver || "local");
        setSummary(
          data.summary || {
            totalCount: 0,
            totalBytes: 0,
            orphanCount: 0,
            orphanBytes: 0,
          }
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, kindFilter]);

  const handleDeleteOne = async (row: MediaRow) => {
    if (
      !confirm(
        `Xóa vĩnh viễn "${row.storageKey}" khỏi Storage (${driver.toUpperCase()})?`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/admin/media/${row.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setNotice(`Đã xóa: ${row.storageKey}`);
        await loadMedia();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCleanup = async (forceAll: boolean) => {
    if (
      !confirm(
        forceAll
          ? "Xóa ngay TOÀN BỘ file trạng thái Mồ côi (ORPHAN) khỏi Storage?"
          : "Xóa các file Mồ côi (ORPHAN) đã quá 24 giờ khỏi Storage?"
      )
    ) {
      return;
    }
    setCleaning(true);
    setNotice("");
    try {
      const res = await fetch("/api/admin/media/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceAll }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(
          `Đã dọn ${data.deletedCount} tài nguyên mồ côi, giải phóng ${formatBytes(
            data.freedBytes || 0
          )}.`
        );
        await loadMedia();
      }
    } finally {
      setCleaning(false);
    }
  };

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="gv-ey mb-2">LƯU TRỮ &amp; DỌN DẸP TÀI NGUYÊN</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Thư viện Media ({driver === "r2" ? "Cloudflare R2" : "Local Disk"})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={cleaning || summary.orphanCount === 0}
              onClick={() => handleCleanup(false)}
              className="gv-btn-soft text-xs !py-2.5 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              <span>Dọn mồ côi (&gt;24h)</span>
            </button>
            <button
              type="button"
              disabled={cleaning || summary.orphanCount === 0}
              onClick={() => handleCleanup(true)}
              className="gv-btn-pri text-xs !py-2.5 disabled:opacity-50"
            >
              {cleaning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span>Dọn toàn bộ mồ côi ({summary.orphanCount})</span>
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            className="rounded-[18px] border p-4"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              <span>Tổng tài nguyên</span>
              <FolderOpen className="h-4 w-4 text-[var(--green)]" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold" style={{ color: "var(--green)" }}>
              {summary.totalCount} mục
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
              Tổng dung lượng: {formatBytes(summary.totalBytes)}
            </div>
          </div>

          <div
            className="rounded-[18px] border p-4"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              <span>File mồ côi (ORPHAN)</span>
              <Trash2 className="h-4 w-4 text-[var(--warn)]" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold" style={{ color: "var(--warn)" }}>
              {summary.orphanCount} mục
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
              Có thể giải phóng: {formatBytes(summary.orphanBytes)}
            </div>
          </div>

          <div
            className="rounded-[18px] border p-4"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              <span>Storage Driver</span>
              <HardDrive className="h-4 w-4 text-[var(--green)]" />
            </div>
            <div className="mt-1.5 text-xl font-extrabold uppercase font-mono-code">
              {driver}
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
              Hỗ trợ xóa đơn lẻ &amp; xóa nguyên thư mục Tour 360°
            </div>
          </div>
        </div>

        {notice && (
          <div
            className="rounded-[14px] border px-4 py-3 text-xs font-semibold"
            style={{
              background: "var(--green-soft)",
              borderColor: "var(--ok)",
              color: "var(--green-ink)",
            }}
          >
            {notice}
          </div>
        )}

        {/* Filters */}
        <div
          className="rounded-[16px] border p-3.5 flex flex-wrap items-center justify-between gap-3"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="flex items-center gap-1.5">
            {(["ALL", "ACTIVE", "ORPHAN"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className="rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer"
                style={
                  statusFilter === st
                    ? { background: "var(--green)", color: "var(--on-green)" }
                    : { background: "var(--surface-2)", color: "var(--muted)" }
                }
              >
                {st === "ALL"
                  ? "Tất cả"
                  : st === "ACTIVE"
                    ? "Đang sử dụng"
                    : "Mồ côi (ORPHAN)"}
              </button>
            ))}
          </div>

          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className="rounded-full border px-3.5 py-1.5 text-xs font-bold outline-none"
            style={{
              background: "var(--bg)",
              borderColor: "var(--line-2)",
              color: "var(--ink)",
            }}
          >
            <option value="ALL">Tất cả loại file</option>
            {Object.entries(KIND_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Media Table */}
        <div
          className="rounded-[20px] border overflow-hidden"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm" style={{ color: "var(--muted)" }}>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang tải thư viện Media...</span>
            </div>
          ) : assets.length === 0 ? (
            <div className="p-10 text-center text-sm" style={{ color: "var(--muted)" }}>
              Chưa có tài nguyên Media nào được upload qua Admin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr
                    className="border-b text-xs uppercase font-bold"
                    style={{
                      background: "var(--surface-2)",
                      borderColor: "var(--line)",
                      color: "var(--muted)",
                    }}
                  >
                    <th className="py-3 px-4">Storage Key</th>
                    <th className="py-3 px-4">Loại</th>
                    <th className="py-3 px-4">Dung lượng</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--line)" }}>
                  {assets.map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--surface-2)]/50">
                      <td className="py-3 px-4 max-w-[340px]">
                        <div
                          className="font-mono-code text-xs font-bold truncate"
                          title={row.storageKey}
                        >
                          {row.storageKey}
                        </div>
                        <div
                          className="text-[11px] truncate"
                          style={{ color: "var(--muted)" }}
                        >
                          {row.publicUrl}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-bold">
                        {KIND_LABELS[row.kind] || row.kind}
                      </td>
                      <td className="py-3 px-4 font-mono-code text-xs">
                        {formatBytes(row.sizeBytes)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={
                            row.status === "ACTIVE"
                              ? {
                                  background: "var(--green-soft)",
                                  color: "var(--green-ink)",
                                }
                              : {
                                  background: "rgba(166,101,13,0.12)",
                                  color: "var(--warn)",
                                }
                          }
                        >
                          {row.status === "ACTIVE" ? "Đang dùng" : "Mồ côi"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={row.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Mở file"
                            className="flex h-8 w-8 items-center justify-center rounded-[10px] border hover:opacity-75"
                            style={{ borderColor: "var(--line-2)" }}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleDeleteOne(row)}
                            title="Xóa khỏi Storage"
                            className="flex h-8 w-8 items-center justify-center rounded-[10px] border cursor-pointer hover:opacity-75"
                            style={{
                              borderColor: "var(--line-2)",
                              color: "var(--danger)",
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
