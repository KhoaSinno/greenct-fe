import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  ProductEditorForm,
  type AdminProductFormData,
} from "@/components/admin/ProductEditorForm";
import { getAdminSession } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: PageProps) {
  const session = await getAdminSession();
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    notFound();
  }

  const row = await prisma.product.findUnique({ where: { id } }).catch(() => null);
  if (!row) {
    notFound();
  }

  const initialData: AdminProductFormData = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    origin: row.origin,
    verified: row.verified,
    verifiedLabel: row.verifiedLabel,
    summary: row.summary,
    story: row.story,
    producer: row.producer,
    moq: row.moq,
    certification: row.certification,
    traceabilityCode: row.traceabilityCode,
    traceabilitySteps: Array.isArray(row.traceabilitySteps)
      ? (row.traceabilitySteps as { step: string; detail: string }[])
      : [],
    posterUrl: row.posterUrl,
    glbUrl: row.glbUrl,
    glbMobileUrl: row.glbMobileUrl ?? "",
    usdzUrl: row.usdzUrl ?? "",
    glbMeta: (row.glbMeta ?? {}) as AdminProductFormData["glbMeta"],
    ttsScript: row.ttsScript,
    ttsAudioUrl: row.ttsAudioUrl ?? "",
    status: row.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
    sortOrder: row.sortOrder,
  };

  return (
    <AdminShell adminEmail={session?.email}>
      <ProductEditorForm mode="edit" initialData={initialData} />
    </AdminShell>
  );
}
