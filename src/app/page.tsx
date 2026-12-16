import { Header } from "@/components/Header";
import { HeroBanner } from "@/components/HeroBanner";
import { StatsStrip } from "@/components/StatsStrip";
import { Tour360Section } from "@/components/Tour360Section";
import { ProductsSection } from "@/components/ProductsSection";
import { Footer } from "@/components/Footer";
import { AdminQuickEditBar } from "@/components/AdminQuickEditBar";
import { getPublishedProducts } from "@/lib/catalog";

export default async function HomePage() {
  const products = await getPublishedProducts();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <HeroBanner />
        <StatsStrip />
        <Tour360Section />
        <ProductsSection products={products} />
      </main>
      <Footer />
      <AdminQuickEditBar editHref="/admin/products" editLabel="Quản lý sản phẩm 3D" />
    </div>
  );
}
