"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  ExternalLink,
  FileArchive,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";

interface AdminTourRow {
  id: string;
  slug: string;
  number: string;
  title: string;
  location: string;
  zone: string;
  thumbnailUrl: string;
  tourSourceType: "EXTERNAL_URL" | "ZIP_PACKAGE";
  tourEntryUrl: string;
  ttsAudioUrl: string | null;
  status: "DRAFT" | "PUBLISHED";
}

export default function AdminToursPage() {
  const [tours, setTours] = useState<AdminTourRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/tours")
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) setError(d?.error || "Không thể tải danh sách Tour 360°.");
        else setTours(d.tours || []);
      })
      .catch(() => setError("Lỗi kết nối máy chủ."))
      .finally(() => setLoading(false));
  }, []);

  const toggleStatus = async (t: AdminTourRow) => {
    setBusyId(t.id);
    const nextStatus = t.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await fetch(`/api/admin/tours/${t.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setTours((prev) =>
          prev.map((row) =>
            row.id === t.id ? { ...row, status: nextStatus } : row
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (t: AdminTourRow) => {
    if (!confirm(`Xóa điểm chạm Tour 360° "${t.title}"?`)) return;
    setBusyId(t.id);
    try {
      const res = await fetch(`/api/admin/tours/${t.id}`, { method: "DELETE" });
      if (res.ok) {
        setTours((prev) => prev.filter((row) => row.id !== t.id));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="gv-ey mb-2">QUẢN TRỊ TOUR 360° HYBRID</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Điểm chạm Tour 360° Cần Thơ
            </h1>
          </div>
          <Link href="/admin/tours/new" className="gv-btn-pri text-sm">
            <Plus className="h-4 w-4" />
            <span>Thêm điểm chạm 360°</span>
          </Link>
        </div>

        {error && (
          <div
            className="rounded-[14px] border p-4 text-xs font-semibold"
            style={{
              background: "rgba(178,67,44,0.08)",
              borderColor: "var(--danger)",
              color: "var(--danger)",
            }}
          >
            {error}
          </div>
        )}

        <div
          className="rounded-[20px] border overflow-hidden"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm" style={{ color: "var(--muted)" }}>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang tải danh sách Tour 360°...</span>
            </div>
          ) : tours.length === 0 ? (
            <div className="p-10 text-center text-sm" style={{ color: "var(--muted)" }}>
              Chưa có điểm chạm 360° nào.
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
                    <th className="py-3 px-4">Điểm chạm</th>
                    <th className="py-3 px-4">Nguồn 360°</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--line)" }}>
                  {tours.map((t) => (
                    <tr key={t.id} className="hover:bg-[var(--surface-2)]/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-20 shrink-0 overflow-hidden rounded-[10px] bg-[var(--surface-2)]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={t.thumbnailUrl}
                              alt={t.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div>
                            <Link
                              href={`/admin/tours/${t.id}`}
                              className="font-bold hover:underline flex items-center gap-1.5"
                            >
                              <span className="font-mono-code text-xs text-[var(--green)]">
                                {t.number}
                              </span>
                              <span>{t.title}</span>
                            </Link>
                            <div className="text-xs" style={{ color: "var(--muted)" }}>
                              {t.zone} · {t.location}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                            style={
                              t.tourSourceType === "ZIP_PACKAGE"
                                ? {
                                    background: "var(--green-soft)",
                                    color: "var(--green-ink)",
                                  }
                                : {
                                    background: "var(--surface-2)",
                                    color: "var(--ink)",
                                  }
                            }
                          >
                            {t.tourSourceType === "ZIP_PACKAGE" ? (
                              <>
                                <FileArchive className="h-3 w-3" />
                                <span>Gói ZIP (Storage)</span>
                              </>
                            ) : (
                              <>
                                <Globe className="h-3 w-3" />
                                <span>URL ngoài</span>
                              </>
                            )}
                          </span>
                          {t.ttsAudioUrl && (
                            <span
                              className="rounded-full px-2 py-0.5"
                              style={{
                                background: "var(--green-soft)",
                                color: "var(--green-ink)",
                              }}
                            >
                              MP3 Cached ✓
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => toggleStatus(t)}
                          className="rounded-full px-3 py-1 text-xs font-bold cursor-pointer"
                          style={
                            t.status === "PUBLISHED"
                              ? {
                                  background: "var(--green-soft)",
                                  color: "var(--green-ink)",
                                }
                              : {
                                  background: "var(--surface-2)",
                                  color: "var(--muted)",
                                }
                          }
                        >
                          {t.status === "PUBLISHED" ? "Đã đăng" : "Bản nháp"}
                        </button>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/trai-nghiem-360/${t.slug}`}
                            target="_blank"
                            title="Xem trang công khai"
                            className="flex h-8 w-8 items-center justify-center rounded-[10px] border hover:opacity-75"
                            style={{ borderColor: "var(--line-2)" }}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={`/admin/tours/${t.id}`}
                            title="Chỉnh sửa"
                            className="flex h-8 w-8 items-center justify-center rounded-[10px] border hover:opacity-75"
                            style={{
                              borderColor: "var(--line-2)",
                              color: "var(--green)",
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleDelete(t)}
                            title="Xóa điểm chạm"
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

        <div
          className="rounded-[14px] border p-3.5 flex items-center gap-2.5 text-xs"
          style={{
            background: "var(--surface)",
            borderColor: "var(--line)",
            color: "var(--muted)",
          }}
        >
          <Compass className="h-4 w-4 shrink-0 text-[var(--green)]" />
          <span>
            Mỗi điểm chạm hỗ trợ cả 2 chế độ: tải gói <strong>.zip HTML5</strong>{" "}
            (Pano2VR / krpano) giải nén lên R2/Local hoặc dán trực tiếp link URL.
          </span>
        </div>
      </div>
    </AdminShell>
  );
}
