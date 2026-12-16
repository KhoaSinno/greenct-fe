import { AdminShell } from "@/components/admin/AdminShell";
import { ProductEditorForm } from "@/components/admin/ProductEditorForm";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const session = await getAdminSession();

  return (
    <AdminShell adminEmail={session?.email}>
      <ProductEditorForm mode="create" />
    </AdminShell>
  );
}
