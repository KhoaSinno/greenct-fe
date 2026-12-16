import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { deletePrefix, deleteStoredObject } from "@/lib/storage";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Chưa cấu hình DATABASE_URL." },
      { status: 503 }
    );
  }

  const { id } = await context.params;

  try {
    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) {
      return NextResponse.json(
        { error: "Không tìm thấy tài nguyên Media." },
        { status: 404 }
      );
    }

    if (asset.kind === "TOUR_ZIP") {
      await deletePrefix(asset.storageKey);
    } else {
      await deleteStoredObject(asset.storageKey);
    }

    await prisma.mediaAsset.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/media/[id]]:", err);
    return NextResponse.json(
      { error: "Không thể xóa file khỏi Storage." },
      { status: 500 }
    );
  }
}
