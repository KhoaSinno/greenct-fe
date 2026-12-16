import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { getActiveStorageDriver } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Chưa cấu hình DATABASE_URL.", assets: [] },
      { status: 503 }
    );
  }

  try {
    const statusParam = req.nextUrl.searchParams.get("status");
    const kindParam = req.nextUrl.searchParams.get("kind");

    const where: Record<string, unknown> = {};
    if (statusParam === "ACTIVE" || statusParam === "ORPHAN") {
      where.status = statusParam;
    }
    if (
      kindParam &&
      [
        "GLB_DESKTOP",
        "GLB_MOBILE",
        "USDZ",
        "IMAGE",
        "TOUR_ZIP",
        "TTS_AUDIO",
        "RAW_3D",
      ].includes(kindParam)
    ) {
      where.kind = kindParam;
    }

    const [assets, allStats] = await Promise.all([
      prisma.mediaAsset.findMany({
        where,
        orderBy: { createdAt: "desc" },
      }),
      prisma.mediaAsset.findMany({
        select: { sizeBytes: true, status: true },
      }),
    ]);

    let totalBytes = 0;
    let orphanBytes = 0;
    let orphanCount = 0;
    for (const row of allStats) {
      const sz = Number(row.sizeBytes);
      totalBytes += sz;
      if (row.status === "ORPHAN") {
        orphanBytes += sz;
        orphanCount += 1;
      }
    }

    return NextResponse.json({
      ok: true,
      driver: getActiveStorageDriver(),
      summary: {
        totalCount: allStats.length,
        totalBytes,
        orphanCount,
        orphanBytes,
      },
      assets: assets.map((a) => ({
        ...a,
        sizeBytes: Number(a.sizeBytes),
      })),
    });
  } catch (err) {
    console.error("[GET /api/admin/media]:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách Media.", assets: [] },
      { status: 503 }
    );
  }
}
