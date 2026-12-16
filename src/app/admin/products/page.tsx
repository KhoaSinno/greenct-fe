"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Box,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";

interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  categoryLabel: string;
  origin: string;
  posterUrl: string;
  glbUrl: string;
  usdzUrl: string | null;
  ttsScript: string;
  status: "DRAFT" | "PUBLISHED";
  sortOrder: number;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/products");
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Không thể tải danh sách sản phẩm.");
        setProducts([]);
      } else {
        setProducts(data.products || []);
      }
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const toggleStatus = async (p: AdminProductRow) => {
    setBusyId(p.id);
    const nextStatus = p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setProducts((prev) =>
          prev.map((row) =>
            row.id === p.id ? { ...row, status: nextStatus } : row
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: AdminProductRow) => {
    if (!confirm(`Bạn chắc chắn muốn xóa sản phẩm "${p.name}"?`)) return;
    setBusyId(p.id);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((row) => row.id !== p.id));
      }
    } finally {
      setBusyId(null);
    }
  };

  const filtered = products.filter((p) => {
    const matchStatus = statusFilter === "ALL" || p.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.categoryLabel.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="gv-ey mb-2">QUẢN TRỊ TÀI NGUYÊN 3D · AR</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Sản phẩm trưng bày 3D Cần Thơ
            </h1>
          </div>
          <Link href="/admin/products/new" className="gv-btn-pri text-sm">
            <Plus className="h-4 w-4" />
            <span>Thêm sản phẩm 3D</span>
          </Link>
        </div>

        {/* Search & Filter Bar */}
        <div
          className="rounded-[18px] border p-3.5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: "var(--muted)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên, slug, danh mục..."
              className="w-full rounded-[12px] border py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--green)]"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(["ALL", "PUBLISHED", "DRAFT"] as const).map((st) => (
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
                  : st === "PUBLISHED"
                    ? "Đã đăng"
                    : "Bản nháp"}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            className="rounded-[16px] border p-4 flex items-start gap-3 text-sm"
            style={{
              background: "rgba(166, 101, 13, 0.08)",
              borderColor: "var(--warn)",
              color: "var(--warn)",
            }}
          >
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">Chưa tải được dữ liệu PostgreSQL</div>
              <p className="text-xs mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Table */}
        <div
          className="rounded-[20px] border overflow-hidden"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm" style={{ color: "var(--muted)" }}>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang tải danh sách sản phẩm...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm" style={{ color: "var(--muted)" }}>
              Chưa có sản phẩm nào phù hợp.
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
                    <th className="py-3 px-4">Sản phẩm</th>
                    <th className="py-3 px-4">Tài nguyên 3D / AR</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--line)" }}>
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--surface-2)]/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-[10px] bg-[var(--surface-2)]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.posterUrl}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${p.id}`}
                              className="font-bold hover:underline line-clamp-1"
                            >
                              {p.name}
                            </Link>
                            <div className="text-xs" style={{ color: "var(--muted)" }}>
                              {p.categoryLabel} · {p.origin}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5"
                            style={
                              p.glbUrl
                                ? {
                                    background: "var(--green-soft)",
                                    color: "var(--green-ink)",
                                  }
                                : {
                                    background: "rgba(178,67,44,0.1)",
                                    color: "var(--danger)",
                                  }
                            }
                          >
                            <Box className="h-3 w-3" />
                            {p.glbUrl ? "GLB ✓" : "Thiếu GLB"}
                          </span>

                          <span
                            className="rounded-full px-2 py-0.5"
                            style={
                              p.usdzUrl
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
                            {p.usdzUrl ? "USDZ ✓" : "Thiếu USDZ"}
                          </span>

                          <span
                            className="rounded-full px-2 py-0.5"
                            style={{
                              background: "var(--surface-2)",
                              color: "var(--muted)",
                            }}
                          >
                            {p.ttsScript ? "TTS ✓" : "Chưa có TTS"}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => toggleStatus(p)}
                          className="rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition-opacity hover:opacity-80"
                          style={
                            p.status === "PUBLISHED"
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
                          {p.status === "PUBLISHED" ? "Đã đăng" : "Bản nháp"}
                        </button>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/san-pham/${p.slug}`}
                            target="_blank"
                            title="Xem trang công khai"
                            className="flex h-8 w-8 items-center justify-center rounded-[10px] border hover:opacity-75"
                            style={{ borderColor: "var(--line-2)" }}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={`/admin/products/${p.id}`}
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
                            disabled={busyId === p.id}
                            onClick={() => handleDelete(p)}
                            title="Xóa sản phẩm"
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
