"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Maximize2,
  Smartphone,
  X,
  Rotate3d,
  Sparkles,
} from "lucide-react";
import type { ProductItem } from "@/data/products";

interface ModelViewerModalProps {
  product: ProductItem;
  mode: "3d" | "ar";
  open: boolean;
  onClose: () => void;
}

type ModelViewerElement = HTMLElement & {
  canActivateAR?: boolean;
  activateAR?: () => void;
};

let modelViewerScriptPromise: Promise<void> | null = null;

function loadModelViewerScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (customElements.get("model-viewer")) return Promise.resolve();
  if (!modelViewerScriptPromise) {
    modelViewerScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.type = "module";
      script.src =
        "https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js";
      script.onload = () => resolve();
      script.onerror = (err) => reject(err);
      document.head.appendChild(script);
    });
  }
  return modelViewerScriptPromise;
}

export function ModelViewerModal({
  product,
  mode,
  open,
  onClose,
}: ModelViewerModalProps) {
  const [scriptReady, setScriptReady] = useState(false);
  const [arMessage, setArMessage] = useState<string>("");
  const stageRef = useRef<HTMLDivElement>(null);
  const mvRef = useRef<ModelViewerElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setArMessage("");
    loadModelViewerScript()
      .then(() => setScriptReady(true))
      .catch(() => setScriptReady(true));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  const handleActivateAR = () => {
    const mv = mvRef.current;
    if (mv && mv.canActivateAR && typeof mv.activateAR === "function") {
      mv.activateAR();
    } else {
      setArMessage(
        "Thiết bị hiện tại là máy tính (Desktop). Hãy quét mã QR ở cột phải bằng điện thoại iPhone (Safari) hoặc Android (Chrome) để đặt mô hình AR lên sàn/bàn thực tế!"
      );
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[680px] rounded-t-[24px] sm:rounded-[24px] px-5 pt-3 pb-6 shadow-2xl max-h-[92vh] overflow-y-auto"
        style={{
          background: "var(--surface)",
          color: "var(--ink)",
          boxShadow: "var(--shadow-lg)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Header with grab handle & close button matching GreenVN .sheet-x */}
        <div className="relative mb-3 flex items-center justify-center">
          <span
            className="h-[5px] w-[44px] rounded-full"
            style={{ background: "var(--line-2)" }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ 3D"
            className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer transition-colors hover:opacity-80"
            style={{
              background: "var(--surface-2)",
              borderColor: "var(--line)",
              color: "var(--ink)",
            }}
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Title */}
        <div className="mb-3 pr-10">
          <div className="mb-1 flex items-center gap-2">
            <span className="gv-ey !text-[11px] !py-0.5 !px-2.5">
              {mode === "ar" ? (
                <>
                  <Smartphone className="h-3 w-3" />
                  <span>CHẾ ĐỘ XEM AR (ANDROID &amp; iOS)</span>
                </>
              ) : (
                <>
                  <Box className="h-3 w-3" />
                  <span>TRÌNH XEM MÔ HÌNH 3D</span>
                </>
              )}
            </span>
            <span
              className="font-mono-code text-[11px]"
              style={{ color: "var(--muted)" }}
            >
              {product.glbInfo.dimensions}
            </span>
          </div>
          <h2 className="text-[20px] sm:text-[22px] font-extrabold leading-tight">
            {product.name}
          </h2>
        </div>

        {/* 3D Model Viewer Stage (.viewer3d.mv) */}
        <div
          ref={stageRef}
          className="relative h-[360px] sm:h-[420px] w-full overflow-hidden rounded-[18px] border"
          style={{
            background: "var(--stage)",
            borderColor: "var(--line)",
          }}
        >
          {/* Fullscreen Button (.mvfs) */}
          <button
            type="button"
            onClick={handleFullscreen}
            title="Toàn màn hình"
            className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/90 text-[#1E2A1F] shadow cursor-pointer hover:bg-white"
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          {scriptReady ? (
            <model-viewer
              ref={(el: HTMLElement | null) => {
                mvRef.current = el as ModelViewerElement | null;
              }}
              src={product.glb}
              ios-src={product.usdz}
              poster={product.image}
              alt={`Mô hình 3D ${product.name}`}
              ar
              ar-modes="webxr scene-viewer quick-look"
              ar-scale="auto"
              ar-placement="floor"
              camera-controls
              auto-rotate
              shadow-intensity="1"
              exposure="1"
              style={{ width: "100%", height: "100%", display: "block" }}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm font-semibold text-[#105000]">
              <Rotate3d className="h-8 w-8 animate-spin" />
              <span>Đang tải trình xem 3D &amp; AR...</span>
            </div>
          )}

          {/* Floating AR Trigger Button */}
          <button
            type="button"
            onClick={handleActivateAR}
            className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold shadow-lg cursor-pointer transition-transform hover:scale-105"
            style={{ background: "var(--cta)", color: "var(--cta-ink)" }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mở AR trên điện thoại</span>
          </button>
        </div>

        {/* Helper Note & AR Desktop Guidance */}
        <div className="mt-3 space-y-2">
          {mode === "ar" || arMessage ? (
            <div
              className="rounded-[12px] border px-3.5 py-2.5 text-xs leading-relaxed"
              style={{
                background: "var(--cream-2)",
                borderColor: "var(--line-2)",
                color: "var(--green-ink)",
              }}
            >
              {arMessage ||
                "Hỗ trợ AR gốc trên Android (Scene Viewer / GLB) và iPhone/iPad (AR Quick Look / USDZ). Trên điện thoại, bấm nút 'Mở AR trên điện thoại' ở góc dưới phải khung 3D để đặt vật thể vào không gian thực."}
            </div>
          ) : (
            <p
              className="text-center text-xs"
              style={{ color: "var(--muted)" }}
            >
              Kéo chuột hoặc chạm để xoay 360° · Cuộn/chụm ngón để phóng to · Chuẩn{" "}
              <span className="font-semibold">{product.glbInfo.format}</span>
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="gv-btn-soft w-full text-sm !py-2.5"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
