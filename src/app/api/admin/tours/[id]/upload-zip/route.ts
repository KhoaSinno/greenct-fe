import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { extractAndUploadTourZip } from "@/lib/tour-zip-extractor";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Chưa cấu hình DATABASE_URL." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.tourScene.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy điểm chạm 360°." },
      { status: 404 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn file .zip gói Tour 360°." },
        { status: 400 }
      );
    }

    const zipBuffer = Buffer.from(await file.arrayBuffer());
    const result = await extractAndUploadTourZip({
      zipBuffer,
      slug: existing.slug,
    });

    const updated = await prisma.$transaction(async (tx) => {
      // Mark previous tour zip prefix as ORPHAN so cleanup removes old tiles safely
      if (existing.tourStoragePrefix) {
        await tx.mediaAsset.updateMany({
          where: { storageKey: existing.tourStoragePrefix },
          data: { status: "ORPHAN" },
        });
      }

      // Record new tour prefix in MediaAsset
      await tx.mediaAsset.upsert({
        where: { storageKey: result.tourStoragePrefix },
        update: {
          publicUrl: result.tourEntryUrl,
          sizeBytes: BigInt(result.totalBytes),
          status: "ACTIVE",
        },
        create: {
          storageKey: result.tourStoragePrefix,
          publicUrl: result.tourEntryUrl,
          kind: "TOUR_ZIP",
          mimeType: "application/zip",
          sizeBytes: BigInt(result.totalBytes),
          status: "ACTIVE",
        },
      });

      return tx.tourScene.update({
        where: { id },
        data: {
          tourSourceType: "ZIP_PACKAGE",
          tourEntryUrl: result.tourEntryUrl,
          tourStoragePrefix: result.tourStoragePrefix,
        },
      });
    });

    revalidatePath("/");
    revalidatePath(`/trai-nghiem-360/${existing.slug}`);

    return NextResponse.json({
      ok: true,
      tour: updated,
      extracted: {
        fileCount: result.fileCount,
        totalBytes: result.totalBytes,
        tourEntryUrl: result.tourEntryUrl,
        tourStoragePrefix: result.tourStoragePrefix,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không thể giải nén và tải gói Tour 360°.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
