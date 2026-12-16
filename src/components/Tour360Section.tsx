"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Compass,
  Maximize2,
  MapPin,
  RotateCcw,
  ExternalLink,
  Layers,
} from "lucide-react";
import { SITE_CONFIG, TOUR_360_SCENES, type TourScene } from "@/data/site";

interface Tour360SectionProps {
  scenes?: TourScene[];
}

export function Tour360Section({
  scenes = TOUR_360_SCENES,
}: Tour360SectionProps) {
  const safeScenes = scenes.length > 0 ? scenes : TOUR_360_SCENES;
  const [activeScene, setActiveScene] = useState<TourScene>(safeScenes[0]);
  const [iframeKey, setIframeKey] = useState(0);
  const viewerWrapRef = useRef<HTMLDivElement>(null);

  const handleFullscreen = () => {
    const el = viewerWrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  return (
    <section
      id="tour-360"
      className="relative w-full py-12 md:py-16 overflow-hidden"
    >
      {/* Subtle full-bleed background image + soft sage overlay matching GreenVN .bandbg */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/tour-cantho-360.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-35 pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: "var(--band-ov)" }}
      />

      <div className="relative z-10 gv-wrap">
        {/* Section Header */}
        <div className="mb-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="gv-ey mb-2.5">
              <Compass className="h-3.5 w-3.5" />
              <span>KHÔNG GIAN THỰC TẾ ẢO 360°</span>
            </span>
            <h2 className="gv-h2">Trải nghiệm Cần Thơ qua Tour 360°</h2>
            <p
              className="mt-2 max-w-[680px] text-[15.5px]"
              style={{ color: "var(--muted)" }}
            >
              Khám phá trực quan không gian sông nước và khu triển lãm Tây Đô ở
              góc nhìn toàn cảnh 360° tương tác mượt mà. Bấm vào từng thẻ điểm
              chạm bên dưới để mở trang trải nghiệm 360° chi tiết kèm thuyết
              minh AI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIframeKey((k) => k + 1)}
              className="gv-btn-ghost text-sm !py-2 !px-4"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Tải lại góc nhìn</span>
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              className="gv-btn-pri text-sm !py-2 !px-4"
            >
              <Maximize2 className="h-4 w-4" />
              <span>Toàn màn hình</span>
            </button>
          </div>
        </div>

        {/* Quick Scene Switcher Pills above embedded preview */}
        {/* <div className="mb-3.5 flex flex-wrap items-center gap-2">
          {safeScenes.map((scene) => {
            const active = scene.id === activeScene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => setActiveScene(scene)}
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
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
                <span className="font-mono-code opacity-80">{scene.number}</span>
                <span>{scene.title}</span>
              </button>
            );
          })}
        </div> */}

        {/* Main Embedded 360° Viewer Stage */}
        <div
          ref={viewerWrapRef}
          className="relative overflow-hidden rounded-[24px] border bg-[#00150A]"
          style={{
            borderColor: "var(--line-2)",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          {/* Floating top bar inside 360 viewer */}
          <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-white"
              style={{
                background: "rgba(0, 42, 21, 0.78)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                backdropFilter: "blur(8px)",
              }}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full font-cond text-[11px] font-extrabold"
                style={{ background: "var(--cta)", color: "var(--cta-ink)" }}
              >
                {activeScene.number}
              </span>
              <span>{activeScene.title}</span>
              <span className="hidden sm:inline opacity-75">
                · {activeScene.location}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <Link
                href={`/trai-nghiem-360/${activeScene.id}`}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition-transform hover:scale-105"
                style={{
                  background: "var(--cta)",
                  color: "var(--cta-ink)",
                }}
              >
                <span>Xem trang chi tiết 360°</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href={activeScene.tourUrl || SITE_CONFIG.defaultTour360Url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-black/70"
                style={{
                  background: "rgba(0, 0, 0, 0.52)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  backdropFilter: "blur(8px)",
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Mở tab mới</span>
              </a>
            </div>
          </div>

          <iframe
            key={`${activeScene.id}-${iframeKey}`}
            src={activeScene.tourUrl || SITE_CONFIG.defaultTour360Url}
            title={`Tour 360° — ${activeScene.title}`}
            className="h-[400px] sm:h-[480px] lg:h-[540px] w-full border-0"
            allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer; autoplay"
          />

          {/* Bottom info ribbon */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
            style={{
              background: "var(--deep)",
              color: "#D9E2DB",
            }}
          >
            <div className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-[#FFCF82]" />
              <span>{activeScene.description}</span>
            </div>
            <span className="font-mono-code text-[11px] text-[#C6EA8F]">
              Kéo để xoay 360° · Bấm mũi tên trên khung hình để di chuyển qua các điểm tham quan
            </span>
          </div>
        </div>

        {/* Scene Cards Rail (.mrail) — Clicking opens full 360° detail page cloned from greenvn/#m-01 */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {safeScenes.map((scene) => (
            <Link
              key={scene.id}
              href={`/trai-nghiem-360/${scene.id}`}
              className="gv-card group flex flex-col text-left overflow-hidden"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#0A3A14]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={scene.thumbnail}
                  alt={scene.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />

                {/* Top-left number pill (.bignum) */}
                <span className="absolute top-2.5 left-2.5 rounded-full bg-black/50 px-2.5 py-0.5 font-cond text-[12px] font-bold text-white backdrop-blur-sm">
                  {scene.number}
                </span>

                {/* Top-right zone pill (.zt) */}
                <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#edf4e4] px-2.5 py-0.5 text-[11px] font-bold text-[#173a27]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: scene.zoneColor }}
                  />
                  {scene.zone}
                </span>

                {/* Bottom-right golden 360° badge (.m360) */}
                <span
                  className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full font-cond text-[11.5px] font-extrabold shadow"
                  style={{ background: "var(--cta)", color: "var(--cta-ink)" }}
                >
                  360°
                </span>
              </div>

              <div className="flex flex-1 flex-col p-3.5">
                <div
                  className="mb-1 flex items-center gap-1 text-[12.5px]"
                  style={{ color: "var(--muted)" }}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{scene.location}</span>
                </div>
                <h3
                  className="text-[15.5px] font-bold leading-snug line-clamp-1 group-hover:underline"
                  style={{ color: "var(--ink)" }}
                >
                  {scene.title}
                </h3>
                <div
                  className="mt-2 flex items-center gap-1 text-xs font-bold"
                  style={{ color: "var(--green)" }}
                >
                  <span>Vào điểm chạm 360°</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
