import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { deletePrefix, deleteStoredObject } from "@/lib/storage";

/**
 * Purges ORPHAN assets from R2 / Local Disk and PostgreSQL.
 * By default deletes orphans older than 24 hours; pass `{ forceAll: true }` to purge all ORPHAN items immediately.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Chưa cấu hình DATABASE_URL." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const forceAll = body?.forceAll === true;
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const orphans = await prisma.mediaAsset.findMany({
      where: forceAll
        ? { status: "ORPHAN" }
        : { status: "ORPHAN", updatedAt: { lt: cutoff } },
    });

    let freedBytes = 0;
    let deletedCount = 0;

    for (const asset of orphans) {
      if (asset.kind === "TOUR_ZIP") {
        await deletePrefix(asset.storageKey);
      } else {
        await deleteStoredObject(asset.storageKey);
      }
      await prisma.mediaAsset.delete({ where: { id: asset.id } });
      freedBytes += Number(asset.sizeBytes);
      deletedCount += 1;
    }

    return NextResponse.json({
      ok: true,
      deletedCount,
      freedBytes,
    });
  } catch (err) {
    console.error("[POST /api/admin/media/cleanup]:", err);
    return NextResponse.json(
      { error: "Không thể dọn file mồ côi." },
      { status: 500 }
    );
  }
}
