import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  TourEditorForm,
  type AdminTourFormData,
} from "@/components/admin/TourEditorForm";
import { getAdminSession } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditTourPage({ params }: PageProps) {
  const session = await getAdminSession();
  const { id } = await params;

  if (!isDatabaseConfigured()) notFound();

  const [row, products] = await Promise.all([
    prisma.tourScene
      .findUnique({
        where: { id },
        include: {
          productLinks: {
            orderBy: { sortOrder: "asc" },
            select: { productId: true },
          },
        },
      })
      .catch(() => null),
    prisma.product
      .findMany({
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true },
      })
      .catch(() => []),
  ]);

  if (!row) notFound();

  const initialData: AdminTourFormData = {
    id: row.id,
    slug: row.slug,
    number: row.number,
    title: row.title,
    tagline: row.tagline,
    location: row.location,
    zone: row.zone,
    zoneColor: row.zoneColor,
    thumbnailUrl: row.thumbnailUrl,
    tourSourceType:
      row.tourSourceType === "ZIP_PACKAGE" ? "ZIP_PACKAGE" : "EXTERNAL_URL",
    tourEntryUrl: row.tourEntryUrl,
    tourStoragePrefix: row.tourStoragePrefix ?? "",
    description: row.description,
    intro: row.intro,
    storyLead: row.storyLead,
    storyBlocks: Array.isArray(row.storyBlocks)
      ? (row.storyBlocks as { heading: string; body: string }[])
      : [],
    steps: Array.isArray(row.steps)
      ? (row.steps as {
          index: number;
          title: string;
          detail: string;
          nodeHash: string;
        }[])
      : [],
    metrics: Array.isArray(row.metrics)
      ? (row.metrics as { value: string; label: string }[])
      : [],
    ttsScript: row.ttsScript,
    ttsAudioUrl: row.ttsAudioUrl ?? "",
    status: row.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
    sortOrder: row.sortOrder,
    linkedProductIds: row.productLinks.map((l) => l.productId),
  };

  return (
    <AdminShell adminEmail={session?.email}>
      <TourEditorForm
        mode="edit"
        initialData={initialData}
        availableProducts={products}
      />
    </AdminShell>
  );
}
