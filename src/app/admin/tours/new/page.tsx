import { AdminShell } from "@/components/admin/AdminShell";
import { TourEditorForm } from "@/components/admin/TourEditorForm";
import { getAdminSession } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewTourPage() {
  const session = await getAdminSession();
  const products = isDatabaseConfigured()
    ? await prisma.product
        .findMany({
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, slug: true },
        })
        .catch(() => [])
    : [];

  return (
    <AdminShell adminEmail={session?.email}>
      <TourEditorForm mode="create" availableProducts={products} />
    </AdminShell>
  );
}
