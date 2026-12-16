"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  Box,
  CheckCircle2,
  Factory,
  MapPin,
  Package,
  ShieldCheck,
  Smartphone,
  ZoomIn,
  X,
} from "lucide-react";
import { PRODUCTS, type ProductItem } from "@/data/products";
import { EdgeTtsPlayer } from "./EdgeTtsPlayer";
import { ModelViewerModal } from "./ModelViewerModal";
import { QrCodeCard } from "./QrCodeCard";

interface ProductDetailViewProps {
  product: ProductItem;
}

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const [viewerModal, setViewerModal] = useState<{
    open: boolean;
    mode: "3d" | "ar";
  }>({ open: false, mode: "3d" });
  const [saved, setSaved] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const relatedProducts = PRODUCTS.filter((p) => p.slug !== product.slug).slice(
    0,
    3
  );

  return (
    <main className="gv-wrap py-7 md:py-10 flex-1">
      {/* Top Bar: Back Pill + Breadcrumb matching GreenVN #p-tieng-gam-trong-bong-toi */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link
          href="/#san-pham-3d"
          className="gv-btn-ghost !py-2 !px-4 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại</span>
        </Link>

        <nav
          className="flex items-center gap-1.5 text-sm font-semibold"
          style={{ color: "var(--green)" }}
        >
          <Link href="/#san-pham-3d" className="hover:underline">
            Sản phẩm 3D Cần Thơ
          </Link>
          <span style={{ color: "var(--muted)" }}>/</span>
          <span>{product.categoryLabel}</span>
        </nav>
      </div>

      {/* 3-Column Layout (.pd2 + Right QR Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (Media Stage + 3D/AR Action Card) */}
        <div className="lg:col-span-4 space-y-4">
          {/* .pstage with blurred ambient backdrop */}
          <div
            className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] border"
            style={{
              borderColor: "var(--line)",
              background: "var(--surface-2)",
              boxShadow: "var(--shadow)",
            }}
          >
            {/* Blurred ambient background (.pbg) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover scale-110 blur-[24px] saturate-125 opacity-50 pointer-events-none"
            />
            {/* Main crisp product image (.pmain) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image}
              alt={product.name}
              className="relative z-10 h-full w-full object-cover"
            />

            {/* Top-left 3D · AR badge (.p3dtag) */}
            <span
              className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white"
              style={{
                background: "rgba(22, 32, 26, 0.84)",
                backdropFilter: "blur(6px)",
              }}
            >
              <Box className="h-3.5 w-3.5 text-[#FFCF82]" />
              <span>3D · AR</span>
            </span>

            {/* Top-right Zoom button (.pzbtn) */}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Phóng to ảnh sản phẩm"
              className="absolute top-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-[12px] bg-white/95 text-[#1E2A1F] shadow cursor-pointer hover:scale-105 transition-transform"
            >
              <ZoomIn className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* 3D & AR Action Card (.p3dbar) */}
          <div
            className="rounded-[18px] border p-4 space-y-3"
            style={{
              background: "var(--surface)",
              borderColor: "var(--line)",
              boxShadow: "var(--shadow)",
            }}
          >
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setViewerModal({ open: true, mode: "3d" })}
                className="gv-btn-pri text-sm !py-3"
              >
                <Box className="h-4 w-4" />
                <span>Xem 3D</span>
              </button>
              <button
                type="button"
                onClick={() => setViewerModal({ open: true, mode: "ar" })}
                className="gv-btn-soft text-sm !py-3"
              >
                <Smartphone className="h-4 w-4" />
                <span>Xem AR</span>
              </button>
            </div>

            <div
              className="rounded-[12px] p-3 text-xs space-y-1.5"
              style={{
                background: "var(--surface-2)",
                color: "var(--muted)",
              }}
            >
              <div className="flex justify-between gap-2">
                <span>Kích thước sản phẩm:</span>
                <strong className="text-right" style={{ color: "var(--ink)" }}>
                  {product.glbInfo.dimensions}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Xuất xứ:</span>
                <strong className="text-right" style={{ color: "var(--ink)" }}>
                  {product.origin}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Thiết bị hỗ trợ:</span>
                <strong className="text-right" style={{ color: "var(--ink)" }}>
                  {product.glbInfo.format}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER COLUMN (Info, Edge TTS, Story, Traceability) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Category Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold"
            style={{
              background: "var(--surface)",
              borderColor: "var(--line)",
              color: "var(--ink)",
            }}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: product.categoryColor }}
            />
            <span>{product.categoryLabel}</span>
          </div>

          {/* Product H1 (.pinfo h1) */}
          <h1
            className="font-bold leading-[1.12] tracking-tight"
            style={{
              fontSize: "clamp(1.75rem, 3.8vw, 2.5rem)",
              color: "var(--ink)",
            }}
          >
            {product.name}
          </h1>

          {/* Meta: Origin + Verified */}
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span
              className="inline-flex items-center gap-1.5 font-medium"
              style={{ color: "var(--muted)" }}
            >
              <MapPin className="h-4 w-4" style={{ color: "var(--green)" }} />
              {product.origin}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold"
              style={{ borderColor: "var(--ok)", color: "var(--ok)" }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {product.verifiedLabel}
            </span>
          </div>

          {/* Lead Summary */}
          <p
            className="text-[16.5px] leading-relaxed"
            style={{ color: "var(--ink)" }}
          >
            {product.summary}
          </p>

          {/* Edge TTS Audio Narration Box */}
          <EdgeTtsPlayer
            text={product.ttsScript}
            productName={product.name}
            cachedAudioUrl={product.ttsAudioUrl}
          />

          {/* Secondary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSaved((s) => !s)}
              className="gv-btn-pri text-sm !py-2.5"
            >
              <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
              <span>{saved ? "Đã lưu sản phẩm" : "Lưu sản phẩm"}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewerModal({ open: true, mode: "3d" })}
              className="gv-btn-ghost text-sm !py-2.5"
            >
              <Box className="h-4 w-4" />
              <span>Xoay mô hình 3D</span>
            </button>
          </div>

          {/* Product Story Card with Drop Cap */}
          <section
            className="rounded-[20px] border p-5 space-y-3"
            style={{
              background: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <span className="gv-ey">Câu chuyện sản phẩm</span>
            <p
              className="gv-dropcap text-[15.5px] leading-[1.7]"
              style={{ color: "var(--ink)" }}
            >
              {product.story}
            </p>
          </section>

          {/* Producer & B2B Info Card */}
          <section
            className="rounded-[20px] border p-5 space-y-3"
            style={{
              background: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <h2
              className="text-base font-extrabold uppercase tracking-wide"
              style={{ color: "var(--green)" }}
            >
              Thông tin đơn vị &amp; Chứng nhận
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-start gap-2.5">
                <Factory
                  className="h-4 w-4 mt-0.5 shrink-0"
                  style={{ color: "var(--green)" }}
                />
                <div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    Đơn vị sản xuất / trưng bày
                  </div>
                  <div className="font-bold">{product.producer}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="h-4 w-4 mt-0.5 shrink-0"
                  style={{ color: "var(--green)" }}
                />
                <div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    Tiêu chuẩn &amp; Chứng nhận
                  </div>
                  <div className="font-bold">{product.certification}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Package
                  className="h-4 w-4 mt-0.5 shrink-0"
                  style={{ color: "var(--green)" }}
                />
                <div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    Số lượng đặt hàng tối thiểu
                  </div>
                  <div className="font-bold">{product.moq}</div>
                </div>
              </div>
            </div>
          </section>

          {/* Traceability 4-step timeline */}
          <section
            className="rounded-[20px] border p-5 space-y-3.5"
            style={{
              background: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-base font-extrabold uppercase tracking-wide"
                style={{ color: "var(--green)" }}
              >
                Truy xuất nguồn gốc
              </h2>
              <span
                className="rounded-md px-2 py-0.5 font-mono-code text-xs font-bold"
                style={{
                  background: "var(--surface-2)",
                  color: "var(--muted)",
                }}
              >
                {product.traceabilityCode}
              </span>
            </div>

            <ol className="space-y-3">
              {product.traceabilitySteps.map((st, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-cond text-xs font-extrabold"
                    style={{
                      background: "var(--green-soft)",
                      color: "var(--green-ink)",
                    }}
                  >
                    0{idx + 1}
                  </span>
                  <div className="text-sm">
                    <div className="font-bold">{st.step}</div>
                    <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                      {st.detail}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* FAR-RIGHT COLUMN: Sticky QR Card */}
        <aside className="lg:col-span-3 lg:sticky lg:top-[80px] space-y-4">
          <QrCodeCard label="Mở trên điện thoại" />
        </aside>
      </div>

      {/* Related 3D Products */}
      <section className="mt-14 pt-8 border-t" style={{ borderColor: "var(--line)" }}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="gv-h2 !text-xl">Sản phẩm 3D Cần Thơ khác</h2>
          <Link
            href="/#san-pham-3d"
            className="text-sm font-bold hover:underline"
            style={{ color: "var(--green)" }}
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {relatedProducts.map((rel) => (
            <Link
              key={rel.slug}
              href={`/san-pham/${rel.slug}`}
              className="gv-card group flex items-center gap-3.5 p-3"
            >
              <div className="h-20 w-24 shrink-0 overflow-hidden rounded-[12px] bg-[var(--surface-2)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={rel.image}
                  alt={rel.name}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
              </div>
              <div className="min-w-0">
                <span
                  className="text-[11px] font-bold uppercase font-cond"
                  style={{ color: "var(--green)" }}
                >
                  {rel.categoryLabel}
                </span>
                <h3 className="text-sm font-bold line-clamp-2 leading-snug">
                  {rel.name}
                </h3>
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  Xem 3D · AR · Nghe thuyết minh
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3D / AR Modal */}
      <ModelViewerModal
        product={product}
        mode={viewerModal.mode}
        open={viewerModal.open}
        onClose={() => setViewerModal((s) => ({ ...s, open: false }))}
      />

      {/* Image Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Đóng ảnh phóng to"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.name}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </main>
  );
}
