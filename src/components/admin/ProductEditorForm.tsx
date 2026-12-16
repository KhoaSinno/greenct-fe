"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Box,
  FileText,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import {
  inspectGlbFile,
  inspectUsdzFile,
  type GlbHealthReport,
  type HealthCheckItem,
} from "@/lib/glb-health-check";
import { GlbHealthPanel } from "./GlbHealthPanel";
import { EdgeTtsPlayer } from "@/components/EdgeTtsPlayer";

export interface AdminProductFormData {
  id?: string;
  slug: string;
  name: string;
  category: string;
  origin: string;
  verified: boolean;
  verifiedLabel: string;
  summary: string;
  story: string;
  producer: string;
  moq: string;
  certification: string;
  traceabilityCode: string;
  traceabilitySteps: { step: string; detail: string }[];
  posterUrl: string;
  glbUrl: string;
  glbMobileUrl: string;
  usdzUrl: string;
  glbMeta: {
    triangles?: string | number;
    dimensions?: string;
    format?: string;
    fileSizeMB?: number;
    maxTexturePx?: number | null;
    hasDraco?: boolean;
  };
  ttsScript: string;
  ttsAudioUrl?: string;
  status: "DRAFT" | "PUBLISHED";
  sortOrder: number;
}

const DEFAULT_FORM: AdminProductFormData = {
  slug: "",
  name: "",
  category: "craft",
  origin: "TP. Cần Thơ",
  verified: true,
  verifiedLabel: "Đã xác minh OCOP",
  summary: "",
  story: "",
  producer: "",
  moq: "",
  certification: "",
  traceabilityCode: "CTGE-2027-",
  traceabilitySteps: [
    { step: "Vùng nguyên liệu", detail: "" },
    { step: "Chế tác & Kiểm định", detail: "" },
  ],
  posterUrl: "/images/prod-den-tre.jpg",
  glbUrl: "",
  glbMobileUrl: "",
  usdzUrl: "",
  glbMeta: {},
  ttsScript: "",
  ttsAudioUrl: "",
  status: "PUBLISHED",
  sortOrder: 0,
};

type EditorTab = "general" | "assets" | "traceability" | "tts";

interface ProductEditorFormProps {
  initialData?: Partial<AdminProductFormData>;
  mode: "create" | "edit";
}

function uploadWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        try {
          const parsed = JSON.parse(xhr.responseText);
          reject(new Error(parsed?.error || `Upload lỗi (${xhr.status})`));
        } catch {
          reject(new Error(`Upload lỗi (${xhr.status})`));
        }
      }
    };
    xhr.onerror = () => reject(new Error("Lỗi mạng khi upload file."));
    xhr.send(file);
  });
}

export function ProductEditorForm({
  initialData,
  mode,
}: ProductEditorFormProps) {
  const router = useRouter();
  const [tab, setTab] = useState<EditorTab>("general");
  const [form, setForm] = useState<AdminProductFormData>({
    ...DEFAULT_FORM,
    ...initialData,
    traceabilitySteps:
      initialData?.traceabilitySteps && initialData.traceabilitySteps.length > 0
        ? initialData.traceabilitySteps
        : DEFAULT_FORM.traceabilitySteps,
    glbMeta: initialData?.glbMeta ?? {},
  });

  const [glbReport, setGlbReport] = useState<GlbHealthReport | null>(null);
  const [usdzCheck, setUsdzCheck] = useState<HealthCheckItem | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [generatingTts, setGeneratingTts] = useState(false);
  const [autoGround, setAutoGround] = useState(true);
  const [convertJob, setConvertJob] = useState<{
    id: string;
    status: "QUEUED" | "PROCESSING" | "DONE" | "FAILED";
    warnings?: string[];
    errorLog?: string | null;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const updateField = <K extends keyof AdminProductFormData>(
    key: K,
    value: AdminProductFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleUploadAsset = async (
    file: File,
    slot: "glb" | "glbMobile" | "usdz" | "poster" | "audio"
  ) => {
    setFeedback(null);

    // Run 3D Health Check before uploading original file
    if (slot === "glb" || slot === "glbMobile") {
      const report = await inspectGlbFile(file, Boolean(form.usdzUrl));
      setGlbReport(report);
      if (!report.valid) {
        setFeedback({
          type: "error",
          message:
            "File .glb không hợp lệ (sai định dạng glTF 2.0) — đã chặn upload. Kiểm tra bảng 3D Health Check bên dưới.",
        });
        return;
      }
      if (slot === "glb") {
        const blobUrl = URL.createObjectURL(file);
        setLocalPreviewUrl(blobUrl);
        updateField("glbMeta", {
          ...form.glbMeta,
          triangles: report.triangles ?? form.glbMeta.triangles,
          dimensions: report.dimensions ?? form.glbMeta.dimensions,
          fileSizeMB: report.fileSizeMB,
          maxTexturePx: report.maxTexturePx,
          hasDraco: report.hasDraco,
          format: form.usdzUrl
            ? "GLB (Android/Web) + USDZ (iOS)"
            : "GLB (Android/Web)",
        });
      }
    }

    if (slot === "usdz") {
      const check = await inspectUsdzFile(file);
      setUsdzCheck(check);
      if (check.severity === "error") {
        setFeedback({ type: "error", message: check.message });
        return;
      }
    }

    // Request Presigned URL (R2 or Local Disk fallback) and upload directly
    setUploadingSlot(slot);
    setUploadProgress(5);
    try {
      const presignRes = await fetch("/api/admin/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          slug: form.slug || form.name || "product",
          prefix:
            slot === "glb"
              ? "desktop"
              : slot === "glbMobile"
                ? "mobile"
                : slot === "usdz"
                  ? "ios"
                  : slot === "audio"
                    ? "voice"
                    : "poster",
          sizeBytes: file.size,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok) {
        throw new Error(presign?.error || "Không thể khởi tạo upload.");
      }

      await uploadWithProgress(
        presign.uploadUrl,
        file,
        presign.headers || {},
        setUploadProgress
      );

      // Register R2 presigned uploads into MediaAsset table
      if (presign.driver === "r2") {
        await fetch("/api/admin/media/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            storageKey: presign.storageKey,
            publicUrl: presign.publicUrl,
            mimeType: presign.headers?.["Content-Type"] || file.type,
            sizeBytes: file.size,
          }),
        }).catch(() => {});
      }

      if (slot === "glb") updateField("glbUrl", presign.publicUrl);
      if (slot === "glbMobile") updateField("glbMobileUrl", presign.publicUrl);
      if (slot === "usdz") updateField("usdzUrl", presign.publicUrl);
      if (slot === "poster") updateField("posterUrl", presign.publicUrl);
      if (slot === "audio") updateField("ttsAudioUrl", presign.publicUrl);

      setFeedback({
        type: "success",
        message: `Đã tải lên thành công (${presign.driver === "r2" ? "Cloudflare R2" : "Local Disk"}): ${presign.publicUrl}`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Upload thất bại, thử lại sau.",
      });
    } finally {
      setUploadingSlot(null);
      setUploadProgress(0);
    }
  };

  const handleAutoConvertRaw = async (file: File) => {
    if (!form.id) {
      setFeedback({
        type: "error",
        message:
          "Vui lòng bấm 'Lưu sản phẩm' tạo bản ghi trước khi chạy Auto-Convert từ .fbx / .obj / .zip.",
      });
      return;
    }

    setFeedback(null);
    setUploadingSlot("raw-convert");
    setUploadProgress(5);
    try {
      const presignRes = await fetch("/api/admin/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          slug: form.slug || form.name || "product",
          prefix: "raw",
          sizeBytes: file.size,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok) {
        throw new Error(presign?.error || "Không thể khởi tạo upload file raw.");
      }

      await uploadWithProgress(
        presign.uploadUrl,
        file,
        presign.headers || {},
        setUploadProgress
      );

      const jobRes = await fetch("/api/admin/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: form.id,
          sourceKey: presign.storageKey,
          autoGround,
        }),
      });
      const jobData = await jobRes.json();
      if (!jobRes.ok) {
        throw new Error(jobData?.error || "Không thể đẩy job vào hàng đợi.");
      }

      const jobId = jobData.job.id as string;
      setConvertJob({ id: jobId, status: "QUEUED" });
      setUploadingSlot(null);
      setUploadProgress(0);

      // Poll worker status every 2.5s (up to 90s)
      const started = Date.now();
      const poll = async () => {
        if (Date.now() - started > 95_000) {
          setConvertJob((prev) =>
            prev
              ? {
                  ...prev,
                  status: "FAILED",
                  errorLog:
                    "Hết thời gian chờ worker. Hãy kiểm tra container `worker` (Blender) đang chạy.",
                }
              : null
          );
          return;
        }
        const pollRes = await fetch(`/api/admin/convert/${jobId}`);
        const pollData = await pollRes.json();
        if (!pollRes.ok || !pollData?.job) return;

        const j = pollData.job;
        const warnings = Array.isArray(j.diagnosticsJson?.warnings)
          ? (j.diagnosticsJson.warnings as string[])
          : [];

        setConvertJob({
          id: j.id,
          status: j.status,
          warnings,
          errorLog: j.errorLog,
        });

        if (j.status === "DONE") {
          if (j.outputGlbUrl) updateField("glbUrl", j.outputGlbUrl);
          if (j.outputUsdzUrl) updateField("usdzUrl", j.outputUsdzUrl);
          updateField("status", "DRAFT");
          setFeedback({
            type: "success",
            message:
              "Đã chuyển đổi xong sang .glb + .usdz (lưu ở Bản nháp). Vui lòng kiểm tra kỹ màu sắc, texture và tỷ lệ trên khung xem trước 3D trước khi bấm Xuất bản!",
          });
          router.refresh();
          return;
        }
        if (j.status === "FAILED") {
          setFeedback({
            type: "error",
            message: j.errorLog || "Chuyển đổi 3D thất bại.",
          });
          return;
        }
        setTimeout(poll, 2500);
      };
      setTimeout(poll, 2000);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Lỗi upload file Auto-Convert.",
      });
      setUploadingSlot(null);
      setUploadProgress(0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!form.name.trim()) {
      setFeedback({ type: "error", message: "Vui lòng nhập tên sản phẩm." });
      setTab("general");
      return;
    }

    setSaving(true);
    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${form.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Không thể lưu sản phẩm.");
      }

      setFeedback({
        type: "success",
        message:
          mode === "create"
            ? "Đã tạo sản phẩm 3D mới thành công!"
            : "Đã lưu thay đổi và cập nhật trang công khai!",
      });

      if (mode === "create" && data?.product?.id) {
        router.replace(`/admin/products/${data.product.id}`);
      } else {
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Lỗi khi lưu sản phẩm.",
      });
    } finally {
      setSaving(false);
    }
  };

  const TABS: { id: EditorTab; label: string; icon: typeof FileText }[] = [
    { id: "general", label: "1. Thông tin & Câu chuyện", icon: FileText },
    { id: "assets", label: "2. Tài nguyên 3D & AR", icon: Box },
    { id: "traceability", label: "3. Truy xuất & B2B", icon: ShieldCheck },
    { id: "tts", label: "4. Thuyết minh Edge TTS", icon: Volume2 },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="gv-btn-ghost !py-2 !px-3.5 text-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Danh sách</span>
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">
              {mode === "create"
                ? "Thêm sản phẩm 3D mới"
                : `Chỉnh sửa: ${form.name || "Sản phẩm"}`}
            </h1>
            {form.slug && (
              <p className="text-xs font-mono-code" style={{ color: "var(--muted)" }}>
                /san-pham/{form.slug}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={form.status}
            onChange={(e) =>
              updateField("status", e.target.value as "DRAFT" | "PUBLISHED")
            }
            className="rounded-full border px-3.5 py-2 text-xs font-bold outline-none"
            style={{
              background: "var(--surface)",
              borderColor: "var(--line-2)",
              color: "var(--ink)",
            }}
          >
            <option value="PUBLISHED">Đã xuất bản (Hiển thị)</option>
            <option value="DRAFT">Bản nháp (Ẩn)</option>
          </select>

          <button
            type="submit"
            disabled={saving || Boolean(uploadingSlot)}
            className="gv-btn-pri text-sm !py-2.5 disabled:opacity-65"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Lưu sản phẩm</span>
              </>
            )}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className="rounded-[14px] border px-4 py-3 text-xs font-semibold"
          style={
            feedback.type === "error"
              ? {
                  background: "rgba(178, 67, 44, 0.08)",
                  borderColor: "var(--danger)",
                  color: "var(--danger)",
                }
              : {
                  background: "var(--green-soft)",
                  borderColor: "var(--ok)",
                  color: "var(--green-ink)",
                }
          }
        >
          {feedback.message}
        </div>
      )}

      {/* 4 Editor Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
              style={
                active
                  ? {
                      background: "var(--green)",
                      color: "var(--on-green)",
                      borderColor: "var(--green)",
                    }
                  : {
                      background: "var(--surface)",
                      color: "var(--ink)",
                      borderColor: "var(--line-2)",
                    }
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GENERAL & STORY */}
      {tab === "general" && (
        <div
          className="rounded-[20px] border p-5 sm:p-6 space-y-4"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Tên sản phẩm *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Vd: Đèn Tre Đan Sinh Thái Tây Đô"
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Đường dẫn Slug (tự sinh nếu để trống)
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => updateField("slug", e.target.value)}
                placeholder="den-tre-dan-sinh-thai-tay-do"
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm font-mono-code outline-none focus:border-[var(--green)]"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Danh mục
              </label>
              <select
                value={form.category}
                onChange={(e) => updateField("category", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              >
                <option value="craft">Thủ công mỹ nghệ</option>
                <option value="heritage">Mô hình Di sản</option>
                <option value="eco">Kiến trúc &amp; Nội thất xanh</option>
                <option value="agri">Nông sản &amp; OCOP</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Xuất xứ / Địa phương
              </label>
              <input
                type="text"
                value={form.origin}
                onChange={(e) => updateField("origin", e.target.value)}
                placeholder="Quận Bình Thủy, TP. Cần Thơ"
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Nhãn xác minh
              </label>
              <input
                type="text"
                value={form.verifiedLabel}
                onChange={(e) => updateField("verifiedLabel", e.target.value)}
                placeholder="Đã xác minh OCOP 4★"
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Thứ tự hiển thị (nhỏ xếp trước)
              </label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => updateField("sortOrder", Number(e.target.value))}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              Mô tả ngắn (Summary)
            </label>
            <textarea
              rows={2}
              value={form.summary}
              onChange={(e) => updateField("summary", e.target.value)}
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              Câu chuyện sản phẩm (Story)
            </label>
            <textarea
              rows={5}
              value={form.story}
              onChange={(e) => updateField("story", e.target.value)}
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>
        </div>
      )}

      {/* TAB 2: 3D & AR ASSETS + 3D HEALTH CHECK + LIVE PREVIEW */}
      {tab === "assets" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div
            className="lg:col-span-6 rounded-[20px] border p-5 space-y-5"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            {uploadingSlot && (
              <div
                className="rounded-[12px] border p-3 space-y-2"
                style={{
                  background: "var(--green-soft)",
                  borderColor: "var(--green)",
                }}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Đang tải file ({uploadingSlot})...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden bg-white/70">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${uploadProgress}%`,
                      background: "var(--green)",
                    }}
                  />
                </div>
              </div>
            )}

            {/* Desktop GLB Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase">
                  File 3D chính (.glb — Web &amp; Android AR) *
                </label>
                <label className="gv-btn-soft !py-1.5 !px-3 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Chọn file .glb</span>
                  <input
                    type="file"
                    accept=".glb"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadAsset(f, "glb");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={form.glbUrl}
                onChange={(e) => updateField("glbUrl", e.target.value)}
                placeholder="https://cdn.../model.glb hoặc /uploads/models/..."
                className="w-full rounded-[12px] border px-3 py-2 text-xs font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            {/* iOS USDZ Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase">
                  File iOS AR Quick Look (.usdz — iPhone/iPad)
                </label>
                <label className="gv-btn-soft !py-1.5 !px-3 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Chọn file .usdz</span>
                  <input
                    type="file"
                    accept=".usdz"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadAsset(f, "usdz");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={form.usdzUrl}
                onChange={(e) => updateField("usdzUrl", e.target.value)}
                placeholder="https://cdn.../model.usdz hoặc /uploads/models/..."
                className="w-full rounded-[12px] border px-3 py-2 text-xs font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            {/* Optional Mobile GLB Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                  File 3D bản nhẹ Mobile (.glb — Tùy chọn)
                </label>
                <label className="gv-btn-ghost !py-1.5 !px-3 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Chọn .glb nhẹ</span>
                  <input
                    type="file"
                    accept=".glb"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadAsset(f, "glbMobile");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={form.glbMobileUrl}
                onChange={(e) => updateField("glbMobileUrl", e.target.value)}
                placeholder="Để trống nếu dùng chung bản Desktop"
                className="w-full rounded-[12px] border px-3 py-2 text-xs font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            {/* Poster Image Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase">
                  Ảnh đại diện sản phẩm (.webp / .jpg / .png)
                </label>
                <label className="gv-btn-ghost !py-1.5 !px-3 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Chọn ảnh</span>
                  <input
                    type="file"
                    accept=".webp,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadAsset(f, "poster");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={form.posterUrl}
                onChange={(e) => updateField("posterUrl", e.target.value)}
                className="w-full rounded-[12px] border px-3 py-2 text-xs font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            {/* Phase 3: Optional .fbx / .obj / .zip Auto-Convert via Blender Headless Worker */}
            <div
              className="rounded-[16px] border p-4 space-y-3"
              style={{
                background: "var(--surface-2)",
                borderColor: "var(--line-2)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold uppercase">
                    Import .fbx / .obj / .zip (Auto-Convert Blender)
                  </div>
                  <p className="text-[11.5px] mt-0.5" style={{ color: "var(--muted)" }}>
                    Tự chuyển đổi sang .glb + .usdz qua container Blender Headless
                    (luôn lưu Bản nháp để kiểm tra trước khi xuất bản).
                  </p>
                </div>
                <label className="gv-btn-soft !py-1.5 !px-3 text-xs cursor-pointer shrink-0">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Chọn .fbx / .obj / .zip</span>
                  <input
                    type="file"
                    accept=".fbx,.obj,.zip"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAutoConvertRaw(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGround}
                  onChange={(e) => setAutoGround(e.target.checked)}
                />
                <span>
                  Tự căn tâm X/Y &amp; đặt đáy chạm sàn (minZ = 0) cho AR
                </span>
              </label>

              {convertJob && (
                <div
                  className="rounded-[12px] border p-3 text-xs space-y-1"
                  style={{
                    background: "var(--surface)",
                    borderColor:
                      convertJob.status === "FAILED"
                        ? "var(--danger)"
                        : convertJob.status === "DONE"
                          ? "var(--warn)"
                          : "var(--green)",
                  }}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>Trạng thái Auto-Convert:</span>
                    <span className="font-mono-code uppercase">
                      {convertJob.status}
                    </span>
                  </div>
                  {convertJob.status === "DONE" && (
                    <p style={{ color: "var(--warn)" }}>
                      Đã chuyển tự động từ .fbx/.obj. Vui lòng xoay kiểm tra vật
                      liệu, texture và kích thước AR ở khung 3D bên phải trước khi
                      chuyển sang &ldquo;Đã xuất bản&rdquo;.
                    </p>
                  )}
                  {convertJob.warnings && convertJob.warnings.length > 0 && (
                    <ul className="list-disc pl-4 text-[11px]" style={{ color: "var(--warn)" }}>
                      {convertJob.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  )}
                  {convertJob.errorLog && (
                    <p className="text-[11px]" style={{ color: "var(--danger)" }}>
                      {convertJob.errorLog}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Live <model-viewer> Preview + 6-point Health Check */}
          <div className="lg:col-span-6">
            <GlbHealthPanel
              report={glbReport}
              usdzCheck={usdzCheck}
              previewUrl={localPreviewUrl || form.glbUrl || null}
              usdzUrl={form.usdzUrl || null}
              posterUrl={form.posterUrl || null}
            />
          </div>
        </div>
      )}

      {/* TAB 3: TRACEABILITY & B2B */}
      {tab === "traceability" && (
        <div
          className="rounded-[20px] border p-5 sm:p-6 space-y-5"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Đơn vị sản xuất / trưng bày
              </label>
              <input
                type="text"
                value={form.producer}
                onChange={(e) => updateField("producer", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Tiêu chuẩn &amp; Chứng nhận
              </label>
              <input
                type="text"
                value={form.certification}
                onChange={(e) => updateField("certification", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Số lượng đặt tối thiểu (MOQ)
              </label>
              <input
                type="text"
                value={form.moq}
                onChange={(e) => updateField("moq", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Mã truy xuất nguồn gốc
              </label>
              <input
                type="text"
                value={form.traceabilityCode}
                onChange={(e) => updateField("traceabilityCode", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t" style={{ borderColor: "var(--line)" }}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                Các bước Truy xuất nguồn gốc
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateField("traceabilitySteps", [
                    ...form.traceabilitySteps,
                    { step: "", detail: "" },
                  ])
                }
                className="gv-btn-soft !py-1.5 !px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm bước</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {form.traceabilitySteps.map((st, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-2 items-center"
                >
                  <input
                    type="text"
                    value={st.step}
                    placeholder={`Bước 0${idx + 1}`}
                    onChange={(e) => {
                      const next = [...form.traceabilitySteps];
                      next[idx] = { ...next[idx], step: e.target.value };
                      updateField("traceabilitySteps", next);
                    }}
                    className="rounded-[10px] border px-3 py-2 text-xs font-bold outline-none"
                    style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
                  />
                  <input
                    type="text"
                    value={st.detail}
                    placeholder="Mô tả chi tiết công đoạn..."
                    onChange={(e) => {
                      const next = [...form.traceabilitySteps];
                      next[idx] = { ...next[idx], detail: e.target.value };
                      updateField("traceabilitySteps", next);
                    }}
                    className="rounded-[10px] border px-3 py-2 text-xs outline-none"
                    style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        "traceabilitySteps",
                        form.traceabilitySteps.filter((_, i) => i !== idx)
                      )
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-[10px] border cursor-pointer hover:opacity-75"
                    style={{ borderColor: "var(--line-2)", color: "var(--danger)" }}
                    aria-label="Xóa bước"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EDGE TTS NARRATION */}
      {tab === "tts" && (
        <div
          className="rounded-[20px] border p-5 sm:p-6 space-y-4"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              Kịch bản thuyết minh tiếng Việt (Edge TTS)
            </label>
            <textarea
              rows={6}
              value={form.ttsScript}
              onChange={(e) => updateField("ttsScript", e.target.value)}
              placeholder="Nhập đoạn văn bản tiếng Việt tự nhiên để hệ thống đọc thuyết minh cho khách tham quan..."
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>

          {form.ttsScript.trim() && (
            <EdgeTtsPlayer
              text={form.ttsScript}
              productName={form.name || "Sản phẩm"}
              cachedAudioUrl={form.ttsAudioUrl || null}
            />
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={generatingTts || !form.ttsScript.trim()}
              onClick={async () => {
                setFeedback(null);
                setGeneratingTts(true);
                try {
                  const res = await fetch("/api/admin/tts/generate", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      entityType: "product",
                      entityId: form.id || "",
                      slug: form.slug || form.name || "product",
                      text: form.ttsScript,
                      voice: "vi-VN-HoaiMyNeural",
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data?.error || "Sinh Edge TTS thất bại.");
                  updateField("ttsAudioUrl", data.ttsAudioUrl);
                  setFeedback({
                    type: "success",
                    message: `Đã lưu MP3 Edge TTS: ${data.ttsAudioUrl}`,
                  });
                } catch (err) {
                  setFeedback({
                    type: "error",
                    message:
                      err instanceof Error ? err.message : "Không thể sinh Edge TTS.",
                  });
                } finally {
                  setGeneratingTts(false);
                }
              }}
              className="gv-btn-pri text-xs !py-2.5 disabled:opacity-60"
            >
              {generatingTts ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang sinh MP3...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Sinh &amp; Cache MP3 (Edge TTS)</span>
                </>
              )}
            </button>

            <label className="gv-btn-soft text-xs !py-2.5 cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>
                {uploadingSlot === "audio"
                  ? "Đang tải .mp3..."
                  : "Hoặc tải file .mp3 thu âm sẵn"}
              </span>
              <input
                type="file"
                accept=".mp3"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadAsset(f, "audio");
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {form.ttsAudioUrl && (
            <div
              className="rounded-[10px] px-3 py-2 text-xs font-mono-code truncate"
              style={{ background: "var(--surface-2)", color: "var(--green-ink)" }}
            >
              MP3 đã gắn: {form.ttsAudioUrl}
            </div>
          )}
        </div>
      )}
    </form>
  );
}
