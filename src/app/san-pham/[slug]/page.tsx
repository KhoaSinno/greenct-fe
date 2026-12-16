import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductDetailView } from "@/components/ProductDetailView";
import { AdminQuickEditBar } from "@/components/AdminQuickEditBar";
import { PRODUCTS } from "@/data/products";
import { getPublishedProductBySlug, getPublishedProducts } from "@/lib/catalog";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const products = await getPublishedProducts().catch(() => PRODUCTS);
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) {
    return { title: "Không tìm thấy sản phẩm — CANTHO GREEN EXPO 2027" };
  }
  return {
    title: `${product.name} — 3D · AR | CANTHO GREEN EXPO 2027`,
    description: product.summary,
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <ProductDetailView product={product} />
      <Footer />
      <AdminQuickEditBar editHref="/admin/products" editLabel="Sửa sản phẩm này" />
    </div>
  );
}
