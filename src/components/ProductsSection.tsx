"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Box,
  CheckCircle2,
  MapPin,
  Search,
  Volume2,
  ArrowUpRight,
} from "lucide-react";
import {
  PRODUCT_CATEGORIES,
  PRODUCTS,
  type ProductCategory,
  type ProductItem,
} from "@/data/products";
import { ModelViewerModal } from "./ModelViewerModal";

interface ProductsSectionProps {
  products?: ProductItem[];
}

export function ProductsSection({ products = PRODUCTS }: ProductsSectionProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>("all");
  const [query, setQuery] = useState("");
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [quick3dProduct, setQuick3dProduct] = useState<{
    product: ProductItem;
    mode: "3d" | "ar";
  } | null>(null);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        selectedCategory === "all" || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, query]);

  const toggleSave = (slug: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSavedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  return (
    <section id="san-pham-3d" className="gv-wrap py-12 md:py-16">
      {/* Section Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="gv-ey mb-2.5">
            <Box className="h-3.5 w-3.5" />
            <span>KHU TRƯNG BÀY 3D · AR · THUYẾT MINH AI</span>
          </span>
          <h2 className="gv-h2">Sản phẩm trưng bày 3D Cần Thơ</h2>
          <p
            className="mt-2 max-w-[700px] text-[15.5px]"
            style={{ color: "var(--muted)" }}
          >
            Chọn bất kỳ sản phẩm nào để xem chi tiết thông tin, xoay mô hình{" "}
            <strong style={{ color: "var(--ink)" }}>3D</strong>, đặt thực tế
            tăng cường <strong style={{ color: "var(--ink)" }}>AR</strong> trên
            Android/iOS và nghe giới thiệu bằng{" "}
            <strong style={{ color: "var(--ink)" }}>Edge TTS</strong>.
          </p>
        </div>

        <div
          className="text-xs font-bold uppercase tracking-wider font-cond"
          style={{ color: "var(--muted)" }}
        >
          Hiển thị {filteredProducts.length} / {products.length} sản phẩm 3D
        </div>
      </div>

      {/* Search & Category Filter Pills matching GreenVN #products */}
      <div
        className="mb-7 rounded-[20px] border p-4 space-y-3.5"
        style={{
          background: "var(--surface)",
          borderColor: "var(--line)",
          boxShadow: "var(--shadow)",
        }}
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5"
            style={{ color: "var(--muted)" }}
          />
          <input
            id="product-search"
            name="q"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm sản phẩm 3D Cần Thơ theo tên, địa phương, danh mục..."
            className="w-full rounded-[14px] border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-[var(--green)]"
            style={{
              background: "var(--bg)",
              borderColor: "var(--line-2)",
              color: "var(--ink)",
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRODUCT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className="inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors cursor-pointer"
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
                {cat.dotColor && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      background: active ? "var(--cta)" : cat.dotColor,
                    }}
                  />
                )}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Products 4-Column Grid (.pgrid matching GreenVN .pcard) */}
      {filteredProducts.length === 0 ? (
        <div
          className="rounded-[18px] border p-10 text-center"
          style={{
            background: "var(--surface)",
            borderColor: "var(--line)",
            color: "var(--muted)",
          }}
        >
          Không tìm thấy sản phẩm phù hợp với từ khóa &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredProducts.map((product) => {
            const saved = savedSlugs.includes(product.slug);
            return (
              <article
                key={product.slug}
                className="gv-card group flex flex-col overflow-hidden"
              >
                {/* 4:3 Image Stage (.ph) */}
                <Link
                  href={`/san-pham/${product.slug}`}
                  className="relative block aspect-[4/3] w-full overflow-hidden bg-[var(--surface-2)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* Subtle top/bottom vignette */}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/45 pointer-events-none" />

                  {/* Top-left category pill (.zt) */}
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#edf4e4]/95 px-2.5 py-1 text-[11px] font-bold text-[#173a27] backdrop-blur-sm">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: product.categoryColor }}
                    />
                    {product.categoryLabel}
                  </span>

                  {/* Top-right bookmark button (.sv) */}
                  <button
                    type="button"
                    onClick={(e) => toggleSave(product.slug, e)}
                    aria-label="Lưu sản phẩm"
                    className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#1E2A1F] shadow-sm transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Bookmark
                      className={`h-4 w-4 ${
                        saved ? "fill-[#105000] text-[#105000]" : ""
                      }`}
                    />
                  </button>

                  {/* Bottom-left dark frosted 3D · AR badge (.arb) */}
                  <span
                    className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-[11px] px-2.5 py-1 text-[12px] font-extrabold text-white"
                    style={{
                      background: "rgba(8, 18, 12, 0.76)",
                      border: "1px solid rgba(255, 255, 255, 0.52)",
                      backdropFilter: "blur(6px)",
                    }}
                  >
                    <Box className="h-3.5 w-3.5 text-[#FFCF82]" />
                    <span>3D · AR</span>
                  </span>
                </Link>

                {/* Card Body (.cb) */}
                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <Link href={`/san-pham/${product.slug}`}>
                    <h3
                      className="text-[15.5px] font-bold leading-snug line-clamp-2 group-hover:underline"
                      style={{ color: "var(--ink)" }}
                    >
                      {product.name}
                    </h3>
                  </Link>

                  <div
                    className="flex items-center gap-1 text-[12.5px]"
                    style={{ color: "var(--muted)" }}
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{product.origin}</span>
                  </div>

                  {/* Verified + Edge TTS pills */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        borderColor: "var(--ok)",
                        color: "var(--ok)",
                      }}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {product.verifiedLabel}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        background: "var(--green-soft)",
                        color: "var(--green-ink)",
                      }}
                    >
                      <Volume2 className="h-3 w-3" />
                      Edge TTS
                    </span>
                  </div>

                  {/* Quick Actions Footer */}
                  <div
                    className="mt-auto pt-3 border-t flex items-center gap-2"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setQuick3dProduct({ product, mode: "3d" })
                      }
                      className="gv-btn-soft flex-1 !py-1.5 !px-3 text-xs"
                    >
                      <Box className="h-3.5 w-3.5" />
                      <span>Xem 3D</span>
                    </button>
                    <Link
                      href={`/san-pham/${product.slug}`}
                      className="gv-btn-pri flex-1 !py-1.5 !px-3 text-xs"
                    >
                      <span>Chi tiết</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Quick 3D/AR Modal directly from Home card */}
      {quick3dProduct && (
        <ModelViewerModal
          product={quick3dProduct.product}
          mode={quick3dProduct.mode}
          open={Boolean(quick3dProduct)}
          onClose={() => setQuick3dProduct(null)}
        />
      )}
    </section>
  );
}
