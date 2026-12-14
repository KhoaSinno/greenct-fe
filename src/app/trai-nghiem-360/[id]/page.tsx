import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Tour360DetailView } from "@/components/Tour360DetailView";
import { getTourSceneById, TOUR_360_SCENES } from "@/data/site";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return TOUR_360_SCENES.map((s) => ({ id: s.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const scene = getTourSceneById(id);
  if (!scene) {
    return { title: "Không tìm thấy điểm chạm 360° — CANTHO GREEN EXPO 2027" };
  }
  return {
    title: `${scene.title} — Tour 360° | CANTHO GREEN EXPO 2027`,
    description: scene.description,
  };
}

export default async function Tour360DetailPage({ params }: PageProps) {
  const { id } = await params;
  const scene = getTourSceneById(id);

  if (!scene) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <Tour360DetailView scene={scene} />
      <Footer />
    </div>
  );
}
