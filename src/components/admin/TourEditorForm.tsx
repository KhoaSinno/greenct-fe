"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Compass,
  FileArchive,
  FileText,
  Globe,
  Layers,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { EdgeTtsPlayer } from "@/components/EdgeTtsPlayer";

export interface AdminTourFormData {
  id?: string;
  slug: string;
  number: string;
  title: string;
  tagline: string;
  location: string;
  zone: string;
  zoneColor: string;
  thumbnailUrl: string;
  tourSourceType: "EXTERNAL_URL" | "ZIP_PACKAGE";
  tourEntryUrl: string;
  tourStoragePrefix: string;
  description: string;
  intro: string;
  storyLead: string;
  storyBlocks: { heading: string; body: string }[];
  steps: { index: number; title: string; detail: string; nodeHash: string }[];
  metrics: { value: string; label: string }[];
  ttsScript: string;
  ttsAudioUrl: string;
  status: "DRAFT" | "PUBLISHED";
  sortOrder: number;
  linkedProductIds: string[];
}

interface ProductOption {
  id: string;
  name: string;
  slug: string;
}

const DEFAULT_TOUR: AdminTourFormData = {
  slug: "",
  number: "05",
  title: "",
  tagline: "",
  location: "TP. Cần Thơ",
  zone: "Di sản sông nước",
  zoneColor: "var(--forest)",
  thumbnailUrl: "/images/tour-cantho-360.jpg",
  tourSourceType: "EXTERNAL_URL",
  tourEntryUrl: "https://vtour.cloud/0cdw87ml/stve3ty6/",
  tourStoragePrefix: "",
  description: "",
  intro: "",
  storyLead: "",
  storyBlocks: [{ heading: "Bối cảnh & ý tưởng", body: "" }],
  steps: [
    { index: 1, title: "Điểm nổi bật 1", detail: "", nodeHash: "#node1" },
  ],
  metrics: [{ value: "360° HD", label: "Ảnh toàn cảnh đa điểm" }],
  ttsScript: "",
  ttsAudioUrl: "",
  status: "PUBLISHED",
  sortOrder: 0,
  linkedProductIds: [],
};

type TourTab = "general" | "source" | "hotspots" | "tts";

interface TourEditorFormProps {
  mode: "create" | "edit";
  initialData?: Partial<AdminTourFormData>;
  availableProducts: ProductOption[];
}

export function TourEditorForm({
  mode,
  initialData,
  availableProducts,
}: TourEditorFormProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TourTab>("general");
  const [form, setForm] = useState<AdminTourFormData>({
    ...DEFAULT_TOUR,
    ...initialData,
    storyBlocks:
      initialData?.storyBlocks && initialData.storyBlocks.length > 0
        ? initialData.storyBlocks
        : DEFAULT_TOUR.storyBlocks,
    steps:
      initialData?.steps && initialData.steps.length > 0
        ? initialData.steps
        : DEFAULT_TOUR.steps,
    metrics:
      initialData?.metrics && initialData.metrics.length > 0
        ? initialData.metrics
        : DEFAULT_TOUR.metrics,
    linkedProductIds: initialData?.linkedProductIds ?? [],
  });

  const [saving, setSaving] = useState(false);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);
  const [generatingTts, setGeneratingTts] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const updateField = <K extends keyof AdminTourFormData>(
    key: K,
    value: AdminTourFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleUploadPresignedFile = async (
    file: File,
    target: "thumbnail" | "audio"
  ) => {
    setFeedback(null);
    setUploadingFile(target);
    try {
      const presignRes = await fetch("/api/admin/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          slug: form.slug || form.title || "tour",
          prefix: target === "thumbnail" ? "thumb" : "voice",
          sizeBytes: file.size,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok) throw new Error(presign?.error || "Presign lỗi.");

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: presign.headers || {},
        body: file,
      });
      if (!putRes.ok) throw new Error("Upload file thất bại.");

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

      if (target === "thumbnail") updateField("thumbnailUrl", presign.publicUrl);
      if (target === "audio") updateField("ttsAudioUrl", presign.publicUrl);

      setFeedback({
        type: "success",
        message: `Đã tải lên thành công: ${presign.publicUrl}`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Upload thất bại.",
      });
    } finally {
      setUploadingFile(null);
    }
  };

  const handleUploadZip = async (file: File) => {
    if (!form.id) {
      setFeedback({
        type: "error",
        message:
          "Vui lòng bấm 'Lưu điểm chạm' tạo bản ghi trước, sau đó upload gói .zip Tour 360°.",
      });
      return;
    }

    setFeedback(null);
    setUploadingZip(true);
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch(`/api/admin/tours/${form.id}/upload-zip`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Giải nén gói .zip thất bại.");
      }

      updateField("tourSourceType", "ZIP_PACKAGE");
      updateField("tourEntryUrl", data.extracted.tourEntryUrl);
      updateField("tourStoragePrefix", data.extracted.tourStoragePrefix);

      setFeedback({
        type: "success",
        message: `Đã giải nén & tải lên ${data.extracted.fileCount} file (${(
          data.extracted.totalBytes /
          (1024 * 1024)
        ).toFixed(2)} MB) → ${data.extracted.tourEntryUrl}`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Lỗi xử lý gói .zip Tour 360°.",
      });
    } finally {
      setUploadingZip(false);
    }
  };

  const handleGenerateTts = async () => {
    if (!form.ttsScript.trim()) {
      setFeedback({
        type: "error",
        message: "Vui lòng nhập kịch bản thuyết minh trước khi tạo âm thanh.",
      });
      return;
    }
    setFeedback(null);
    setGeneratingTts(true);
    try {
      const res = await fetch("/api/admin/tts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: "tour",
          entityId: form.id || "",
          slug: form.slug || form.title || "tour",
          text: form.ttsScript,
          voice: "vi-VN-HoaiMyNeural",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Không thể sinh Edge TTS.");
      updateField("ttsAudioUrl", data.ttsAudioUrl);
      setFeedback({
        type: "success",
        message: data.cached
          ? `Đã dùng lại bản cache Edge TTS: ${data.ttsAudioUrl}`
          : `Đã sinh và lưu file MP3 Edge TTS thành công: ${data.ttsAudioUrl}`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Lỗi khi sinh âm thanh Edge TTS.",
      });
    } finally {
      setGeneratingTts(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!form.title.trim()) {
      setFeedback({
        type: "error",
        message: "Vui lòng nhập tiêu đề điểm chạm 360°.",
      });
      setTab("general");
      return;
    }

    setSaving(true);
    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/tours"
          : `/api/admin/tours/${form.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Không thể lưu điểm chạm.");

      setFeedback({
        type: "success",
        message:
          mode === "create"
            ? "Đã tạo điểm chạm 360° mới! Bạn có thể upload gói .zip ở Tab 2."
            : "Đã lưu thay đổi và cập nhật trang công khai!",
      });

      if (mode === "create" && data?.tour?.id) {
        router.replace(`/admin/tours/${data.tour.id}`);
      } else {
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Lỗi khi lưu.",
      });
    } finally {
      setSaving(false);
    }
  };

  const TABS: { id: TourTab; label: string; icon: typeof FileText }[] = [
    { id: "general", label: "1. Thông tin & Câu chuyện", icon: FileText },
    { id: "source", label: "2. Nguồn 360° (ZIP / URL)", icon: Compass },
    { id: "hotspots", label: "3. Hotspot & Sản phẩm 3D", icon: Layers },
    { id: "tts", label: "4. Thuyết minh & Audio", icon: Volume2 },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/tours"
            className="gv-btn-ghost !py-2 !px-3.5 text-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Danh sách Tour</span>
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">
              {mode === "create"
                ? "Thêm điểm chạm Tour 360° mới"
                : `Chỉnh sửa: ${form.title || "Tour 360°"}`}
            </h1>
            {form.slug && (
              <p className="text-xs font-mono-code" style={{ color: "var(--muted)" }}>
                /trai-nghiem-360/{form.slug}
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
            disabled={saving || uploadingZip}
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
                <span>Lưu điểm chạm</span>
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

      {/* Tabs */}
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
                Tiêu đề điểm chạm 360° *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Vd: Chợ Nổi Cái Răng bình minh"
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Slug (tự sinh nếu để trống)
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => updateField("slug", e.target.value)}
                placeholder="cho-noi-cai-rang"
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Số thứ tự thẻ (01, 02...)
              </label>
              <input
                type="text"
                value={form.number}
                onChange={(e) => updateField("number", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Địa điểm
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => updateField("location", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                Phân khu (Zone)
              </label>
              <input
                type="text"
                value={form.zone}
                onChange={(e) => updateField("zone", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                  Ảnh bìa Thumbnail
                </label>
                <label className="gv-btn-soft !py-1 !px-2.5 text-[11px] cursor-pointer">
                  <Upload className="h-3 w-3" />
                  <span>{uploadingFile === "thumbnail" ? "Đang tải..." : "Tải ảnh"}</span>
                  <input
                    type="file"
                    accept=".webp,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadPresignedFile(f, "thumbnail");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={form.thumbnailUrl}
                onChange={(e) => updateField("thumbnailUrl", e.target.value)}
                className="w-full rounded-[12px] border px-3.5 py-2.5 text-xs font-mono-code outline-none"
                style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              Tagline nổi bật (màu vàng hổ phách)
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => updateField("tagline", e.target.value)}
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              Mô tả ngắn (trên thanh bar Tour 360°)
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              Giới thiệu chi tiết
            </label>
            <textarea
              rows={3}
              value={form.intro}
              onChange={(e) => updateField("intro", e.target.value)}
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              Câu dẫn câu chuyện (Story Lead)
            </label>
            <input
              type="text"
              value={form.storyLead}
              onChange={(e) => updateField("storyLead", e.target.value)}
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>
        </div>
      )}

      {/* TAB 2: HYBRID 360° SOURCE (ZIP UPLOAD vs EXTERNAL URL) + LIVE IFRAME PREVIEW */}
      {tab === "source" && (
        <div className="space-y-5">
          <div
            className="rounded-[20px] border p-5 space-y-4"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            {/* Mode Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateField("tourSourceType", "ZIP_PACKAGE")}
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold cursor-pointer"
                style={
                  form.tourSourceType === "ZIP_PACKAGE"
                    ? {
                        background: "var(--green)",
                        color: "var(--on-green)",
                        borderColor: "var(--green)",
                      }
                    : {
                        background: "var(--bg)",
                        color: "var(--ink)",
                        borderColor: "var(--line-2)",
                      }
                }
              >
                <FileArchive className="h-4 w-4" />
                <span>Chế độ 1: Upload gói .zip HTML5 (lưu R2/Local)</span>
              </button>

              <button
                type="button"
                onClick={() => updateField("tourSourceType", "EXTERNAL_URL")}
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold cursor-pointer"
                style={
                  form.tourSourceType === "EXTERNAL_URL"
                    ? {
                        background: "var(--green)",
                        color: "var(--on-green)",
                        borderColor: "var(--green)",
                      }
                    : {
                        background: "var(--bg)",
                        color: "var(--ink)",
                        borderColor: "var(--line-2)",
                      }
                }
              >
                <Globe className="h-4 w-4" />
                <span>Chế độ 2: Dán link URL Tour 360° có sẵn</span>
              </button>
            </div>

            {form.tourSourceType === "ZIP_PACKAGE" ? (
              <div
                className="rounded-[16px] border-2 border-dashed p-6 text-center space-y-3"
                style={{
                  borderColor: "var(--line-2)",
                  background: "var(--surface-2)",
                }}
              >
                <FileArchive
                  className="mx-auto h-9 w-9"
                  style={{ color: "var(--green)" }}
                />
                <div>
                  <div className="text-sm font-extrabold">
                    Tải lên gói .zip xuất từ Pano2VR / krpano / 3DVista
                  </div>
                  <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                    Hệ thống tự động kiểm tra an toàn chống Zip-Slip, lọc định dạng
                    hợp lệ, tìm <code className="font-mono-code">index.html</code>{" "}
                    và giải nén lên Storage.
                  </p>
                </div>

                {!form.id ? (
                  <p className="text-xs font-bold" style={{ color: "var(--warn)" }}>
                    Hãy bấm &ldquo;Lưu điểm chạm&rdquo; ở góc trên trước để tạo ID, sau đó chọn file .zip!
                  </p>
                ) : (
                  <label className="gv-btn-pri inline-flex text-xs !py-2.5 !px-5 cursor-pointer">
                    {uploadingZip ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Đang giải nén &amp; tải lên Storage...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        <span>Chọn file .zip Tour 360°</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept=".zip"
                      disabled={uploadingZip}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadZip(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}

                {form.tourStoragePrefix && (
                  <div className="text-[11px] font-mono-code" style={{ color: "var(--green-ink)" }}>
                    Prefix đang dùng: {form.tourStoragePrefix}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                  URL nhúng Tour 360° (vd: https://vtour.cloud/... hoặc /tour360/index.html)
                </label>
                <input
                  type="text"
                  value={form.tourEntryUrl}
                  onChange={(e) => updateField("tourEntryUrl", e.target.value)}
                  placeholder="https://vtour.cloud/0cdw87ml/stve3ty6/#node1"
                  className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm font-mono-code outline-none focus:border-[var(--green)]"
                  style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
                />
              </div>
            )}
          </div>

          {/* Live 360° Iframe Preview */}
          <div
            className="overflow-hidden rounded-[20px] border bg-[#00150A]"
            style={{ borderColor: "var(--line-2)" }}
          >
            <div
              className="flex items-center justify-between px-4 py-2.5 text-xs font-bold text-white"
              style={{ background: "var(--deep)" }}
            >
              <span>Xem trước trực tiếp Tour 360°</span>
              <span className="font-mono-code text-[11px] text-[#C6EA8F] truncate max-w-[60%]">
                {form.tourEntryUrl || "(Chưa có URL)"}
              </span>
            </div>
            {form.tourEntryUrl ? (
              <iframe
                key={form.tourEntryUrl}
                src={form.tourEntryUrl}
                title="Xem trước Tour 360°"
                className="h-[380px] w-full border-0"
                allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer"
              />
            ) : (
              <div className="h-[240px] flex items-center justify-center text-xs text-white/60">
                Nhập URL hoặc upload gói .zip để xem trước tại đây.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: HOTSPOTS, METRICS & LINKED 3D PRODUCTS */}
      {tab === "hotspots" && (
        <div className="space-y-5">
          {/* Hotspots */}
          <div
            className="rounded-[20px] border p-5 space-y-3"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                Các điểm nổi bật / Hotspot (01, 02, 03...)
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateField("steps", [
                    ...form.steps,
                    {
                      index: form.steps.length + 1,
                      title: "",
                      detail: "",
                      nodeHash: `#node${form.steps.length + 1}`,
                    },
                  ])
                }
                className="gv-btn-soft !py-1.5 !px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm hotspot</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {form.steps.map((st, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 md:grid-cols-[110px_200px_1fr_auto] gap-2 items-center"
                >
                  <input
                    type="text"
                    value={st.nodeHash}
                    placeholder="#node1"
                    onChange={(e) => {
                      const next = [...form.steps];
                      next[idx] = { ...next[idx], nodeHash: e.target.value };
                      updateField("steps", next);
                    }}
                    className="rounded-[10px] border px-2.5 py-2 text-xs font-mono-code outline-none"
                    style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
                  />
                  <input
                    type="text"
                    value={st.title}
                    placeholder="Tiêu đề điểm chạm"
                    onChange={(e) => {
                      const next = [...form.steps];
                      next[idx] = { ...next[idx], title: e.target.value };
                      updateField("steps", next);
                    }}
                    className="rounded-[10px] border px-3 py-2 text-xs font-bold outline-none"
                    style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
                  />
                  <input
                    type="text"
                    value={st.detail}
                    placeholder="Mô tả hiển thị khi khách bấm vào hotspot..."
                    onChange={(e) => {
                      const next = [...form.steps];
                      next[idx] = { ...next[idx], detail: e.target.value };
                      updateField("steps", next);
                    }}
                    className="rounded-[10px] border px-3 py-2 text-xs outline-none"
                    style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        "steps",
                        form.steps
                          .filter((_, i) => i !== idx)
                          .map((item, i) => ({ ...item, index: i + 1 }))
                      )
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-[10px] border cursor-pointer"
                    style={{ borderColor: "var(--line-2)", color: "var(--danger)" }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Linked 3D Products */}
          <div
            className="rounded-[20px] border p-5 space-y-3"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <h3 className="text-sm font-extrabold">
              Sản phẩm 3D · AR hiển thị dưới điểm chạm này
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {availableProducts.map((prod) => {
                const checked = form.linkedProductIds.includes(prod.id);
                return (
                  <label
                    key={prod.id}
                    className="flex items-center gap-2.5 rounded-[12px] border px-3.5 py-2.5 text-sm cursor-pointer"
                    style={{
                      background: checked ? "var(--green-soft)" : "var(--bg)",
                      borderColor: checked ? "var(--green)" : "var(--line-2)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          updateField("linkedProductIds", [
                            ...form.linkedProductIds,
                            prod.id,
                          ]);
                        } else {
                          updateField(
                            "linkedProductIds",
                            form.linkedProductIds.filter((x) => x !== prod.id)
                          );
                        }
                      }}
                    />
                    <span className="font-bold text-xs">{prod.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EDGE TTS CACHE + MANUAL MP3 UPLOAD */}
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
              rows={5}
              value={form.ttsScript}
              onChange={(e) => updateField("ttsScript", e.target.value)}
              className="w-full rounded-[12px] border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--green)]"
              style={{ background: "var(--bg)", borderColor: "var(--line-2)" }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerateTts}
              disabled={generatingTts}
              className="gv-btn-pri text-xs !py-2.5"
            >
              {generatingTts ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang sinh MP3 từ Edge TTS...</span>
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
                {uploadingFile === "audio"
                  ? "Đang tải .mp3..."
                  : "Hoặc tải lên file .mp3 thu âm sẵn"}
              </span>
              <input
                type="file"
                accept=".mp3"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadPresignedFile(f, "audio");
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {form.ttsAudioUrl && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold" style={{ color: "var(--green-ink)" }}>
                File âm thanh đã lưu (phát tức thì từ Storage/CDN):
              </div>
              <div
                className="rounded-[10px] px-3 py-2 text-xs font-mono-code truncate"
                style={{ background: "var(--surface-2)", color: "var(--muted)" }}
              >
                {form.ttsAudioUrl}
              </div>
            </div>
          )}

          {form.ttsScript.trim() && (
            <EdgeTtsPlayer
              text={form.ttsScript}
              productName={form.title || "Tour 360°"}
              cachedAudioUrl={form.ttsAudioUrl || null}
            />
          )}
        </div>
      )}
    </form>
  );
}
