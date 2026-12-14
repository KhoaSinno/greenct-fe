"use client";

import Link from "next/link";
import { Box, Compass, Sparkles } from "lucide-react";
import { SITE_CONFIG } from "@/data/site";
import { QrCodeCard } from "./QrCodeCard";

export function HeroBanner() {
  return (
    <section
      id="home"
      className="relative w-full overflow-hidden"
      style={{ background: "#002A15" }}
    >
      <div className="relative min-h-[600px] md:min-h-[700px] lg:min-h-[760px] w-full flex flex-col justify-between">
        {/* Full-bleed background architectural pavilion photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-cantho-pavilion.jpg"
          alt="Nhà triển lãm xanh CANTHO GREEN EXPO 2027"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Deep forest green gradient scrim matching GreenVN hero */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,42,21,0.52) 0%, rgba(0,42,21,0.28) 38%, rgba(0,42,21,0.86) 82%, rgba(0,42,21,0.96) 100%)",
          }}
        />

        {/* Top-left floating status pill (.vtag) */}
        <div className="relative z-10 gv-wrap pt-6">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-cond text-[12px] font-bold uppercase tracking-[0.09em]"
            style={{
              background: "rgba(8, 12, 10, 0.56)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              color: "#C6EA8F",
              backdropFilter: "blur(8px)",
            }}
          >
            <span className="h-2 w-2 rounded-full bg-[#C6EA8F] animate-pulse" />
            <Sparkles className="h-3.5 w-3.5" />
            <span>KHÔNG GIAN TRIỂN LÃM SỐ 3D · AR · TOUR 360° CẦN THƠ</span>
          </div>
        </div>

        {/* Bottom content + floating QR card */}
        <div className="relative z-10 gv-wrap pb-10 pt-20 md:pb-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-[820px]">
              {/* Eyebrow kicker (.eyb) */}
              <div className="mb-4 flex items-center gap-3">
                <span
                  className="inline-block h-[2px] w-10 rounded-full"
                  style={{ background: "#FFCF82" }}
                />
                <span
                  className="font-cond text-[14px] md:text-[15px] font-bold uppercase tracking-[0.08em]"
                  style={{ color: "#C6EA8F" }}
                >
                  {SITE_CONFIG.eyebrow}
                </span>
              </div>

              {/* Hero H1 */}
              <h1
                className="text-white font-bold tracking-[-0.03em] leading-[0.98]"
                style={{
                  fontSize: "clamp(2.8rem, 7.2vw, 5.4rem)",
                  textShadow: "0 10px 34px rgba(0, 0, 0, 0.35)",
                }}
              >
                {SITE_CONFIG.heroTitle}
              </h1>

              {/* Hero Subtitle */}
              <p
                className="mt-5 max-w-[660px] text-[16px] md:text-[19px] leading-[1.55]"
                style={{ color: "#D9E2DB" }}
              >
                {SITE_CONFIG.heroSubtitle}
              </p>

              {/* CTA Row */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="#san-pham-3d" className="gv-btn-cta text-[15.5px]">
                  <Box className="h-4.5 w-4.5" />
                  <span>Khám phá Sản phẩm 3D &amp; AR</span>
                </Link>
                <Link href="#tour-360" className="gv-btn-glass text-[15.5px]">
                  <Compass className="h-4.5 w-4.5" />
                  <span>Trải nghiệm Tour 360° Cần Thơ</span>
                </Link>
              </div>
            </div>

            {/* Bottom-right floating warm QR card (.qrcard) */}
            <div className="hidden lg:block shrink-0">
              <QrCodeCard compact label="Mở trên điện thoại" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
