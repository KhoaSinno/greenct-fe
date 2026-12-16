import { Header } from "@/components/Header";
import { HeroBanner } from "@/components/HeroBanner";
import { StatsStrip } from "@/components/StatsStrip";
import { Tour360Section } from "@/components/Tour360Section";
import { ProductsSection } from "@/components/ProductsSection";
import { Footer } from "@/components/Footer";
import { AdminQuickEditBar } from "@/components/AdminQuickEditBar";
import { getPublishedProducts, getPublishedTourScenes } from "@/lib/catalog";

export default async function HomePage() {
  const [products, scenes] = await Promise.all([
    getPublishedProducts(),
    getPublishedTourScenes(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <HeroBanner />
        <StatsStrip />
        <Tour360Section scenes={scenes} />
        <ProductsSection products={products} />
      </main>
      <Footer />
      <AdminQuickEditBar editHref="/admin" editLabel="Vào trang Quản trị" />
    </div>
  );
}
