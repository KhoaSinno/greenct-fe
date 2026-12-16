import { prisma, isDatabaseConfigured } from "./db";
import {
  PRODUCTS,
  getProductBySlug as getStaticProductBySlug,
  type ProductCategory,
  type ProductItem,
} from "@/data/products";
import {
  TOUR_360_SCENES,
  getTourSceneById as getStaticTourSceneById,
  type TourHotspotStep,
  type TourMetric,
  type TourScene,
  type TourStoryBlock,
} from "@/data/site";

function mapDbProductToItem(row: {
  slug: string;
  name: string;
  category: string;
  categoryLabel: string;
  categoryColor: string;
  origin: string;
  verified: boolean;
  verifiedLabel: string;
  posterUrl: string;
  summary: string;
  story: string;
  ttsScript: string;
  ttsAudioUrl: string | null;
  producer: string;
  moq: string;
  certification: string;
  traceabilityCode: string;
  traceabilitySteps: unknown;
  glbUrl: string;
  glbMobileUrl: string | null;
  usdzUrl: string | null;
  glbMeta: unknown;
}): ProductItem {
  const meta = (row.glbMeta ?? {}) as {
    triangles?: string | number;
    dimensions?: string;
    format?: string;
  };
  const steps = Array.isArray(row.traceabilitySteps)
    ? (row.traceabilitySteps as { step: string; detail: string }[])
    : [];

  return {
    slug: row.slug,
    name: row.name,
    category: (["craft", "agri", "heritage", "eco"].includes(row.category)
      ? row.category
      : "craft") as Exclude<ProductCategory, "all">,
    categoryLabel: row.categoryLabel,
    categoryColor: row.categoryColor || "var(--forest)",
    origin: row.origin,
    verified: row.verified,
    verifiedLabel: row.verifiedLabel,
    image: row.posterUrl,
    summary: row.summary,
    story: row.story,
    ttsScript: row.ttsScript,
    ttsAudioUrl: row.ttsAudioUrl ?? undefined,
    producer: row.producer,
    moq: row.moq,
    certification: row.certification,
    traceabilityCode: row.traceabilityCode,
    traceabilitySteps: steps,
    glb: row.glbUrl,
    glbMobile: row.glbMobileUrl ?? undefined,
    usdz: row.usdzUrl ?? undefined,
    glbInfo: {
      triangles:
        typeof meta.triangles === "number"
          ? meta.triangles.toLocaleString("vi-VN")
          : meta.triangles || "Độ nét cao",
      dimensions: meta.dimensions || "Kích thước tiêu chuẩn",
      format:
        meta.format && !/glb|usdz/i.test(meta.format)
          ? meta.format
          : "Điện thoại & Máy tính",
    },
  };
}

export async function getPublishedProducts(): Promise<ProductItem[]> {
  if (!isDatabaseConfigured()) return PRODUCTS;
  try {
    const rows = await prisma.product.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    });
    if (rows.length === 0) return PRODUCTS;
    return rows.map(mapDbProductToItem);
  } catch {
    return PRODUCTS;
  }
}

export async function getPublishedProductBySlug(
  slug: string
): Promise<ProductItem | undefined> {
  if (!isDatabaseConfigured()) return getStaticProductBySlug(slug);
  try {
    const row = await prisma.product.findFirst({
      where: { slug, status: "PUBLISHED" },
    });
    if (row) return mapDbProductToItem(row);
    return getStaticProductBySlug(slug);
  } catch {
    return getStaticProductBySlug(slug);
  }
}

export async function getPublishedTourScenes(): Promise<TourScene[]> {
  if (!isDatabaseConfigured()) return TOUR_360_SCENES;
  try {
    const rows = await prisma.tourScene.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
      include: {
        productLinks: {
          orderBy: { sortOrder: "asc" },
          include: { product: { select: { slug: true } } },
        },
      },
    });
    if (rows.length === 0) return TOUR_360_SCENES;
    return rows.map((row) => ({
      id: row.slug,
      number: row.number,
      title: row.title,
      tagline: row.tagline,
      location: row.location,
      zone: row.zone,
      zoneColor: row.zoneColor,
      thumbnail: row.thumbnailUrl,
      tourUrl: row.tourEntryUrl,
      description: row.description,
      intro: row.intro,
      storyLead: row.storyLead,
      storyBlocks: Array.isArray(row.storyBlocks)
        ? (row.storyBlocks as unknown as TourStoryBlock[])
        : [],
      steps: Array.isArray(row.steps)
        ? (row.steps as unknown as TourHotspotStep[])
        : [],
      metrics: Array.isArray(row.metrics)
        ? (row.metrics as unknown as TourMetric[])
        : [],
      ttsScript: row.ttsScript,
      ttsAudioUrl: row.ttsAudioUrl ?? undefined,
      relatedProductSlugs: row.productLinks.map((l) => l.product.slug),
    }));
  } catch {
    return TOUR_360_SCENES;
  }
}

export async function getPublishedTourSceneById(
  id: string
): Promise<TourScene | undefined> {
  const scenes = await getPublishedTourScenes();
  return scenes.find((s) => s.id === id) ?? getStaticTourSceneById(id);
}
