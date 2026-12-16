"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Layers,
  MapPin,
  Maximize2,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import {
  SITE_CONFIG,
  TOUR_360_SCENES,
  type TourHotspotStep,
  type TourScene,
} from "@/data/site";
import { PRODUCTS, type ProductItem } from "@/data/products";
import { EdgeTtsPlayer } from "./EdgeTtsPlayer";
import { QrCodeCard } from "./QrCodeCard";

interface Tour360DetailViewProps {
  scene: TourScene;
  allScenes?: TourScene[];
  allProducts?: ProductItem[];
}

export function Tour360DetailView({
  scene,
  allScenes = TOUR_360_SCENES,
  allProducts = PRODUCTS,
}: Tour360DetailViewProps) {
  const list = allScenes.length > 0 ? allScenes : TOUR_360_SCENES;
  const idx = list.findIndex((s) => s.id === scene.id);
  const safeIdx = idx === -1 ? 0 : idx;
  const prev = list[(safeIdx - 1 + list.length) % list.length];
  const next = list[(safeIdx + 1) % list.length];
  const [activeStep, setActiveStep] = useState<TourHotspotStep | null>(null);
  const [iframeUrl, setIframeUrl] = useState<string>(
    scene.tourUrl || SITE_CONFIG.defaultTour360Url
  );
  const [iframeKey, setIframeKey] = useState(0);
  const [saved, setSaved] = useState(false);
  const [visited, setVisited] = useState(false);
  const [storyExpanded, setStoryExpanded] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Sync when user clicks a hotspot node directly inside the 360° panorama
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "CTGE_HOTSPOT_CLICK") {
        const matched = scene.steps.find(
          (s) =>
            s.index === event.data.index || s.nodeHash === event.data.nodeHash
        );
        if (matched) setActiveStep(matched);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [scene.steps]);

  const relatedProducts = allProducts.filter((p) =>
    scene.relatedProductSlugs.includes(p.slug)
  );

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  const handleSelectHotspot = (step: TourHotspotStep) => {
    setActiveStep(step);
    const rawTourUrl = scene.tourUrl || SITE_CONFIG.defaultTour360Url;
    const isExternalUrl = /^https?:\/\//i.test(rawTourUrl);

    if (/^https?:\/\//i.test(step.nodeHash)) {
      setIframeUrl(step.nodeHash);
    } else if (!isExternalUrl && step.nodeHash) {
      const baseUrl = rawTourUrl.split("#")[0];
      const nextUrl = `${baseUrl}${step.nodeHash}`;
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: "CTGE_LOOK_AT", nodeHash: step.nodeHash },
          "*"
        );
      }
      setIframeUrl(nextUrl);
    }
    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="flex-1">
      {/* ================================================================
          1. FULL-BLEED 360° VIEWER STAGE (Cloned from greenvn #m-01 .pano)
         ================================================================ */}
      <section
        ref={stageRef}
        className="relative w-full overflow-hidden bg-[#0E1411]"
        style={{ height: "min(68svh, 580px)", minHeight: "380px" }}
      >
        {/* Real 360° Interactive Iframe (Pano2VR / krpano / local public/tour360/) */}
        <iframe
          ref={iframeRef}
          key={`${scene.id}-${iframeKey}`}
          src={iframeUrl}
          title={`Tour 360° — ${scene.title}`}
          className="h-full w-full border-0"
          allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer; autoplay"
        />

        {/* Top Overlay Bar (.pano .ui) */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-start justify-between gap-2 p-3.5 sm:p-4">
          {/* Left Cluster: Back Pill + Hint Pill */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <Link
              href="/#tour-360"
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold text-white transition-colors hover:bg-black/85"
              style={{
                background: "rgba(8, 12, 10, 0.74)",
                border: "1px solid rgba(255, 255, 255, 0.22)",
                backdropFilter: "blur(8px)",
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Về Tour 360°</span>
            </Link>

            <div
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white/95"
              style={{
                background: "rgba(8, 12, 10, 0.6)",
                backdropFilter: "blur(6px)",
              }}
            >
              <Compass className="h-3.5 w-3.5 text-[#C6EA8F]" />
              <span>Kéo để nhìn quanh 360° · chạm số điểm để đọc thông tin</span>
            </div>
          </div>

          {/* Right Cluster: Circular Glass Controls (.ctl) */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIframeKey((k) => k + 1)}
              title="Tải lại góc nhìn"
              aria-label="Tải lại góc nhìn"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-full text-white transition-transform hover:scale-105 cursor-pointer"
              style={{
                background: "rgba(8, 12, 10, 0.62)",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                backdropFilter: "blur(6px)",
              }}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              title="Toàn màn hình"
              aria-label="Toàn màn hình"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-full transition-transform hover:scale-105 cursor-pointer"
              style={{
                background: "#C6EA8F",
                color: "#0E1411",
                border: "1px solid rgba(255, 255, 255, 0.3)",
              }}
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <a
              href={iframeUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Mở Tour 360° ở tab mới"
              aria-label="Mở Tour 360° ở tab mới"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-full text-white transition-transform hover:scale-105"
              style={{
                background: "rgba(8, 12, 10, 0.62)",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                backdropFilter: "blur(6px)",
              }}
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Left / Right Edge Prev/Next Scene Tabs (.pn-side.l & .pn-side.r) */}
        <Link
          href={`/trai-nghiem-360/${prev.id}`}
          title={`Điểm chạm trước · ${prev.title}`}
          aria-label={`Điểm chạm trước: ${prev.title}`}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-20 flex h-10 w-11 items-center justify-center rounded-r-[14px] text-white transition-colors hover:bg-black/80"
          style={{
            background: "rgba(8, 12, 10, 0.6)",
            border: "1px solid rgba(255, 255, 255, 0.22)",
            borderLeft: "none",
            backdropFilter: "blur(6px)",
          }}
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>

        <Link
          href={`/trai-nghiem-360/${next.id}`}
          title={`Điểm chạm tiếp theo · ${next.title}`}
          aria-label={`Điểm chạm tiếp theo: ${next.title}`}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-20 flex h-10 w-11 items-center justify-center rounded-l-[14px] text-white transition-colors hover:bg-black/80"
          style={{
            background: "rgba(8, 12, 10, 0.6)",
            border: "1px solid rgba(255, 255, 255, 0.22)",
            borderRight: "none",
            backdropFilter: "blur(6px)",
          }}
        >
          <ChevronRight className="h-5 w-5" />
        </Link>

        {/* Bottom-Left Active Hotspot Info Card (.hsinfo) */}
        {activeStep && (
          <div
            className="absolute bottom-4 left-4 z-20 max-w-[440px] rounded-[16px] p-4 pr-10 text-[#EEF2EC] shadow-2xl"
            style={{
              background: "rgba(14, 20, 17, 0.92)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              backdropFilter: "blur(10px)",
            }}
          >
            <button
              type="button"
              onClick={() => setActiveStep(null)}
              aria-label="Đóng thẻ điểm chạm"
              className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <span
              className="inline-block rounded-full px-2.5 py-0.5 font-cond text-[11px] font-bold uppercase tracking-wider mb-1.5"
              style={{
                background: "rgba(198, 234, 143, 0.18)",
                color: "#C6EA8F",
              }}
            >
              ĐIỂM NỔI BẬT · {activeStep.index}/{scene.steps.length}
            </span>
            <h3 className="text-[15.5px] font-extrabold text-white">
              {activeStep.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-white/85">
              {activeStep.detail}
            </p>
          </div>
        )}

        {/* Bottom-Right Quick Numbered Hotspot Buttons (.hs .dotw) */}
        <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2">
          {scene.steps.map((step) => {
            const isOn = activeStep?.index === step.index;
            return (
              <button
                key={step.index}
                type="button"
                onClick={() => handleSelectHotspot(step)}
                title={step.title}
                className="flex h-9 w-9 items-center justify-center rounded-full font-mono-code text-xs font-extrabold transition-transform hover:scale-110 cursor-pointer"
                style={
                  isOn
                    ? {
                        background: "#C6EA8F",
                        color: "#0E1411",
                        boxShadow:
                          "0 0 0 6px rgba(198,234,143,0.28), 0 6px 18px rgba(0,0,0,0.4)",
                      }
                    : {
                        background: "rgba(255, 255, 255, 0.94)",
                        color: "#0E1411",
                        boxShadow:
                          "0 0 0 5px rgba(255,255,255,0.2), 0 6px 18px rgba(0,0,0,0.35)",
                      }
                }
              >
                {step.index}
              </button>
            );
          })}
        </div>
      </section>

      {/* ================================================================
          2. MAIN 2-COLUMN CONTENT (.mlayout: Left Content + Sticky QR)
         ================================================================ */}
      <div className="gv-wrap py-8 md:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_240px] gap-8 items-start">
          {/* LEFT MAIN COLUMN */}
          <div className="space-y-8 min-w-0">
            {/* Header Block (.mhead) */}
            <header className="space-y-3.5">
              {/* Breadcrumb (.crumb) */}
              <nav className="flex flex-wrap items-center gap-1.5 text-[13.5px]">
                <Link
                  href="/#tour-360"
                  className="font-bold hover:underline"
                  style={{ color: "var(--green-ink)" }}
                >
                  Tour 360° Cần Thơ
                </Link>
                <span style={{ color: "var(--muted)" }}>/</span>
                <span style={{ color: "var(--muted)" }}>{scene.zone}</span>
                <span style={{ color: "var(--muted)" }}>/</span>
                <span
                  className="font-mono-code text-xs font-bold"
                  style={{ color: "var(--green)" }}
                >
                  Điểm {scene.number}
                </span>
              </nav>

              {/* Zone Pill + Location (.meta) */}
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                  style={{
                    background: "var(--green-soft)",
                    color: "var(--green-ink)",
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: scene.zoneColor }}
                  />
                  {scene.zone}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 font-medium"
                  style={{ color: "var(--muted)" }}
                >
                  <MapPin className="h-4 w-4" style={{ color: "var(--green)" }} />
                  {scene.location}
                </span>
              </div>

              {/* Scene H1 */}
              <h1
                className="font-extrabold leading-[1.12] tracking-tight"
                style={{
                  fontSize: "clamp(1.75rem, 4.6vw, 2.75rem)",
                  color: "var(--ink)",
                }}
              >
                {scene.title}
              </h1>

              {/* Amber Tagline (.tagline) */}
              <p
                className="text-[17px] font-semibold"
                style={{ color: "var(--warn)" }}
              >
                {scene.tagline}
              </p>

              {/* Action Row (.row) */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSaved((s) => !s)}
                  className="gv-btn-pri text-sm !py-2.5"
                >
                  <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
                  <span>{saved ? "Đã lưu điểm chạm" : "Lưu"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisited((v) => !v)}
                  className="gv-btn-ghost text-sm !py-2.5"
                >
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      visited ? "text-[#2a8a55]" : ""
                    }`}
                  />
                  <span>
                    {visited ? "Đã ghi nhận tham quan" : "Ghi nhận đã tham quan"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="gv-btn-ghost text-sm !py-2.5"
                >
                  <Maximize2 className="h-4 w-4" />
                  <span>Xem 360° toàn màn hình</span>
                </button>
                <Link
                  href="/#san-pham-3d"
                  className="gv-btn-soft text-sm !py-2.5"
                >
                  <Box className="h-4 w-4" />
                  <span>Xem Sản phẩm 3D</span>
                </Link>
              </div>
            </header>

            {/* Edge TTS Narration Player for this 360° Scene */}
            <EdgeTtsPlayer
              text={scene.ttsScript}
              productName={scene.title}
              cachedAudioUrl={scene.ttsAudioUrl}
            />

            {/* GIỚI THIỆU (.sec) */}
            <section
              className="border-t pt-6 space-y-3"
              style={{ borderColor: "var(--line)" }}
            >
              <span className="gv-ey">GIỚI THIỆU</span>
              <p
                className="text-[16px] leading-[1.7]"
                style={{ color: "var(--ink)" }}
              >
                {scene.intro}
              </p>
            </section>

            {/* CÂU CHUYỆN MÔ HÌNH (section.xwk.xms) */}
            <section
              className="rounded-[24px] border p-5 sm:p-6 space-y-5"
              style={{
                background:
                  "linear-gradient(170deg, var(--surface) 0%, var(--green-soft) 140%)",
                borderColor: "var(--line)",
                boxShadow: "var(--shadow)",
              }}
            >
              <span className="gv-ey">CÂU CHUYỆN ĐIỂM CHẠM</span>

              <blockquote
                className="border-l-4 pl-4 text-[16.5px] font-bold leading-relaxed"
                style={{
                  borderColor: "var(--cta)",
                  color: "var(--ink)",
                }}
              >
                {scene.storyLead}
              </blockquote>

              {/* First Story Block Always Visible */}
              {scene.storyBlocks[0] && (
                <div className="flex items-start gap-3.5">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
                    style={{
                      background: "var(--green-soft)",
                      color: "var(--green-ink)",
                    }}
                  >
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[15.5px] font-extrabold">
                      {scene.storyBlocks[0].heading}
                    </h3>
                    <p
                      className="mt-1 text-sm leading-relaxed"
                      style={{ color: "var(--muted)" }}
                    >
                      {scene.storyBlocks[0].body}
                    </p>
                  </div>
                </div>
              )}

              {/* Expandable Story Blocks */}
              {storyExpanded &&
                scene.storyBlocks.slice(1).map((blk, i) => (
                  <div key={i} className="flex items-start gap-3.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
                      style={{
                        background: "var(--green-soft)",
                        color: "var(--green-ink)",
                      }}
                    >
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[15.5px] font-extrabold">
                        {blk.heading}
                      </h3>
                      <p
                        className="mt-1 text-sm leading-relaxed"
                        style={{ color: "var(--muted)" }}
                      >
                        {blk.body}
                      </p>
                    </div>
                  </div>
                ))}

              {scene.storyBlocks.length > 1 && (
                <button
                  type="button"
                  onClick={() => setStoryExpanded((e) => !e)}
                  className="gv-btn-pri text-sm !py-2 !px-4"
                >
                  <span>
                    {storyExpanded ? "Thu gọn" : "Đọc câu chuyện chi tiết"}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      storyExpanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}
            </section>

            {/* CÁCH LÀM / ĐIỂM NỔI BẬT (3-column interactive .steps) */}
            <section
              className="border-t pt-6 space-y-4"
              style={{ borderColor: "var(--line)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="gv-ey">ĐIỂM NỔI BẬT TRONG TOUR 360°</span>
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  Bấm vào từng thẻ để mở điểm chạm trên khung 360°
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {scene.steps.map((step) => {
                  const isOn = activeStep?.index === step.index;
                  return (
                    <button
                      key={step.index}
                      type="button"
                      onClick={() => handleSelectHotspot(step)}
                      className="rounded-[16px] border p-4 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
                      style={{
                        background: "var(--surface)",
                        borderColor: isOn ? "var(--green)" : "var(--line)",
                        boxShadow: isOn
                          ? "0 0 0 2px var(--green)"
                          : "var(--shadow)",
                      }}
                    >
                      <div
                        className="mb-3 flex h-11 w-11 items-center justify-center rounded-[12px] font-mono-code text-base font-extrabold"
                        style={{
                          background: isOn
                            ? "var(--green)"
                            : "var(--green-soft)",
                          color: isOn
                            ? "var(--on-green)"
                            : "var(--green-ink)",
                        }}
                      >
                        0{step.index}
                      </div>
                      <h3 className="text-[15px] font-extrabold leading-snug">
                        {step.title}
                      </h3>
                      <p
                        className="mt-1.5 text-xs leading-relaxed"
                        style={{ color: "var(--muted)" }}
                      >
                        {step.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* KẾT QUẢ & GIÁ TRỊ (.sec) */}
            <section
              className="border-t pt-6 space-y-4"
              style={{ borderColor: "var(--line)" }}
            >
              <span className="gv-ey">KẾT QUẢ &amp; GIÁ TRỊ XANH</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {scene.metrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-[16px] border p-4"
                    style={{
                      background: "var(--surface)",
                      borderColor: "var(--line)",
                    }}
                  >
                    <div
                      className="text-2xl font-extrabold"
                      style={{ color: "var(--green)" }}
                    >
                      {m.value}
                    </div>
                    <div
                      className="mt-1 text-xs font-medium"
                      style={{ color: "var(--muted)" }}
                    >
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* SẢN PHẨM 3D · AR TỪ ĐIỂM CHẠM NÀY */}
            {relatedProducts.length > 0 && (
              <section
                className="border-t pt-6 space-y-4"
                style={{ borderColor: "var(--line)" }}
              >
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <span className="gv-ey mb-2">
                      SẢN PHẨM TỪ ĐIỂM CHẠM NÀY
                    </span>
                    <h2 className="gv-h2 !text-xl">
                      {relatedProducts.length} Sản phẩm trưng bày 3D &amp; AR
                    </h2>
                  </div>
                  <Link
                    href="/#san-pham-3d"
                    className="text-sm font-bold hover:underline"
                    style={{ color: "var(--green)" }}
                  >
                    Xem tất cả →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {relatedProducts.map((product) => (
                    <Link
                      key={product.slug}
                      href={`/san-pham/${product.slug}`}
                      className="gv-card group flex flex-col overflow-hidden"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-2)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span
                          className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-[10px] px-2 py-0.5 text-[11px] font-extrabold text-white"
                          style={{
                            background: "rgba(8, 18, 12, 0.78)",
                            border: "1px solid rgba(255,255,255,0.45)",
                          }}
                        >
                          <Box className="h-3 w-3 text-[#FFCF82]" />
                          3D · AR
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <h3 className="text-sm font-bold leading-snug line-clamp-2 group-hover:underline">
                          {product.name}
                        </h3>
                        <div
                          className="flex items-center gap-1 text-[11.5px]"
                          style={{ color: "var(--muted)" }}
                        >
                          <Volume2 className="h-3 w-3 text-[var(--green)]" />
                          <span>Xem 3D, AR &amp; Nghe thuyết minh</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Bottom Prev / Next Scene Navigation Cards (.mnav) */}
            <section
              className="border-t pt-6 grid grid-cols-1 sm:grid-cols-2 gap-3"
              style={{ borderColor: "var(--line)" }}
            >
              <Link
                href={`/trai-nghiem-360/${prev.id}`}
                className="gv-card flex items-center gap-3 p-4"
              >
                <ArrowLeft
                  className="h-5 w-5 shrink-0"
                  style={{ color: "var(--green)" }}
                />
                <div className="min-w-0">
                  <div
                    className="font-cond text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--muted)" }}
                  >
                    Trước · Điểm {prev.number}
                  </div>
                  <div className="text-sm font-extrabold truncate">
                    {prev.title}
                  </div>
                </div>
              </Link>

              <Link
                href={`/trai-nghiem-360/${next.id}`}
                className="gv-card flex items-center justify-end gap-3 p-4 text-right"
              >
                <div className="min-w-0">
                  <div
                    className="font-cond text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--muted)" }}
                  >
                    Tiếp · Điểm {next.number}
                  </div>
                  <div className="text-sm font-extrabold truncate">
                    {next.title}
                  </div>
                </div>
                <ArrowRight
                  className="h-5 w-5 shrink-0"
                  style={{ color: "var(--green)" }}
                />
              </Link>
            </section>
          </div>

          {/* RIGHT STICKY SIDEBAR (aside.qrside) */}
          <aside className="hidden lg:block lg:sticky lg:top-[82px]">
            <QrCodeCard label="Mở Tour 360° trên điện thoại" />
          </aside>
        </div>
      </div>

      {/* ================================================================
          3. FULL-WIDTH BOTTOM JOURNEY STRIP (Cloned from greenvn section.nxs)
         ================================================================ */}
      <section
        className="border-t py-8"
        style={{
          background: "var(--surface-2)",
          borderColor: "var(--line)",
        }}
      >
        <div className="gv-wrap grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <Link
            href={`/trai-nghiem-360/${next.id}`}
            className="gv-card flex items-center justify-between gap-4 p-5"
          >
            <div>
              <div
                className="font-cond text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--muted)" }}
              >
                ĐIỂM CHẠM 360° TIẾP THEO
              </div>
              <div className="mt-1 text-lg font-extrabold">{next.title}</div>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0"
              style={{ color: "var(--green)" }}
            />
          </Link>

          <Link
            href="/#san-pham-3d"
            className="flex items-center justify-between gap-4 rounded-[18px] p-5 transition-transform hover:-translate-y-0.5"
            style={{
              background: "var(--green)",
              color: "var(--on-green)",
              boxShadow: "var(--shadow)",
            }}
          >
            <div>
              <div className="font-cond text-xs font-bold uppercase tracking-wider opacity-85">
                BƯỚC TIẾP THEO
              </div>
              <div className="mt-1 text-lg font-extrabold">
                Khám phá Sản phẩm 3D &amp; AR Cần Thơ
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0" />
          </Link>
        </div>
      </section>
    </main>
  );
}
