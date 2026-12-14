import { Header } from "@/components/Header";
import { HeroBanner } from "@/components/HeroBanner";
import { StatsStrip } from "@/components/StatsStrip";
import { Tour360Section } from "@/components/Tour360Section";
import { ProductsSection } from "@/components/ProductsSection";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <HeroBanner />
        <StatsStrip />
        <Tour360Section />
        <ProductsSection />
      </main>
      <Footer />
    </div>
  );
}
