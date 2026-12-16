"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Box,
  Rotate3d,
} from "lucide-react";
import type { GlbHealthReport, HealthCheckItem } from "@/lib/glb-health-check";

interface GlbHealthPanelProps {
  report: GlbHealthReport | null;
  usdzCheck: HealthCheckItem | null;
  previewUrl: string | null;
  usdzUrl?: string | null;
  posterUrl?: string | null;
}

let mvPromise: Promise<void> | null = null;
function ensureModelViewer(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (customElements.get("model-viewer")) return Promise.resolve();
  if (!mvPromise) {
    mvPromise = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.type = "module";
      s.src =
        "https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js";
      s.onload = () => resolve();
      s.onerror = (e) => reject(e);
      document.head.appendChild(s);
    });
  }
  return mvPromise;
}

function SeverityIcon({ severity }: { severity: HealthCheckItem["severity"] }) {
  if (severity === "ok") {
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2a8a55]" />;
  }
  if (severity === "warn") {
    return <AlertTriangle className="h-4 w-4 shrink-0 text-[#a6650d]" />;
  }
  return <XCircle className="h-4 w-4 shrink-0 text-[#b2432c]" />;
}

export function GlbHealthPanel({
  report,
  usdzCheck,
  previewUrl,
  usdzUrl,
  posterUrl,
}: GlbHealthPanelProps) {
  const [mvReady, setMvReady] = useState(false);

  useEffect(() => {
    if (!previewUrl) return;
    ensureModelViewer()
      .then(() => setMvReady(true))
      .catch(() => setMvReady(true));
  }, [previewUrl]);

  const allChecks: HealthCheckItem[] = [
    ...(report?.checks ?? []),
    ...(usdzCheck ? [usdzCheck] : []),
  ];

  return (
    <div className="space-y-4">
      {/* Live <model-viewer> Preview */}
      <div
        className="relative h-[300px] w-full overflow-hidden rounded-[18px] border"
        style={{
          background: "var(--stage)",
          borderColor: "var(--line)",
        }}
      >
        {previewUrl ? (
          mvReady ? (
            <model-viewer
              src={previewUrl}
              ios-src={usdzUrl || undefined}
              poster={posterUrl || undefined}
              alt="Xem trước mô hình 3D"
              camera-controls
              auto-rotate
              shadow-intensity="1"
              exposure="1"
              style={{ width: "100%", height: "100%", display: "block" }}
            />
          ) : (
            <div className="flex h-full items-center justify-center gap-2 text-sm font-semibold text-[#105000]">
              <Rotate3d className="h-5 w-5 animate-spin" />
              <span>Đang khởi tạo trình xem 3D...</span>
            </div>
          )
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-2 text-center px-6"
            style={{ color: "var(--muted)" }}
          >
            <Box className="h-9 w-9 opacity-45" />
            <p className="text-sm font-semibold">
              Chưa có file 3D (.glb) để xem trước
            </p>
            <p className="text-xs">
              Chọn file .glb hoặc dán URL để xoay xem trực tiếp và chạy kiểm tra
              chất lượng 6 tiêu chí.
            </p>
          </div>
        )}
      </div>

      {/* 6-Point 3D Health Check Report */}
      {allChecks.length > 0 && (
        <div
          className="rounded-[18px] border p-4 space-y-3"
          style={{
            background: "var(--surface)",
            borderColor: "var(--line)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold">
                Kiểm tra chất lượng file 3D (3D Health Check)
              </h3>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Hệ thống giữ nguyên file gốc và hiển thị cảnh báo nếu file quá
                nặng hoặc sai chuẩn AR.
              </p>
            </div>
            {report && !report.valid && (
              <span
                className="rounded-full px-2.5 py-1 text-xs font-extrabold text-white"
                style={{ background: "var(--danger)" }}
              >
                Bị chặn — Sai định dạng
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {allChecks.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-[12px] border p-3"
                style={{
                  background:
                    item.severity === "error"
                      ? "rgba(178, 67, 44, 0.06)"
                      : item.severity === "warn"
                        ? "rgba(166, 101, 13, 0.07)"
                        : "var(--surface-2)",
                  borderColor:
                    item.severity === "error"
                      ? "var(--danger)"
                      : item.severity === "warn"
                        ? "var(--warn)"
                        : "var(--line)",
                }}
              >
                <div className="mt-0.5">
                  <SeverityIcon severity={item.severity} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">{item.label}</span>
                    <span className="font-mono-code text-[11px] font-bold">
                      {item.value}
                    </span>
                  </div>
                  <p
                    className="mt-0.5 text-[11.5px] leading-relaxed"
                    style={{ color: "var(--muted)" }}
                  >
                    {item.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
