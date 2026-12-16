import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { sanitizeSlug } from "@/lib/storage";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Chưa cấu hình DATABASE_URL." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const tour = await prisma.tourScene.findUnique({
    where: { id },
    include: {
      productLinks: {
        orderBy: { sortOrder: "asc" },
        select: { productId: true },
      },
    },
  });

  if (!tour) {
    return NextResponse.json(
      { error: "Không tìm thấy điểm chạm 360°." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    tour: {
      ...tour,
      linkedProductIds: tour.productLinks.map((l) => l.productId),
    },
  });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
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
    const existing = await prisma.tourScene.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy điểm chạm 360°." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const nextSlug =
      typeof body?.slug === "string" && body.slug.trim()
        ? sanitizeSlug(body.slug)
        : existing.slug;

    const replacedUrls: string[] = [];
    if (
      typeof body?.thumbnailUrl === "string" &&
      body.thumbnailUrl !== existing.thumbnailUrl &&
      existing.thumbnailUrl
    ) {
      replacedUrls.push(existing.thumbnailUrl);
    }
    if (
      typeof body?.ttsAudioUrl === "string" &&
      body.ttsAudioUrl !== (existing.ttsAudioUrl ?? "") &&
      existing.ttsAudioUrl
    ) {
      replacedUrls.push(existing.ttsAudioUrl);
    }

    const linkedProductIds: string[] | null = Array.isArray(
      body?.linkedProductIds
    )
      ? body.linkedProductIds.filter((x: unknown): x is string => typeof x === "string")
      : null;

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.tourScene.update({
        where: { id },
        data: {
          slug: nextSlug,
          number:
            typeof body?.number === "string" && body.number.trim()
              ? body.number.trim()
              : existing.number,
          title:
            typeof body?.title === "string" && body.title.trim()
              ? body.title.trim()
              : existing.title,
          tagline:
            typeof body?.tagline === "string"
              ? body.tagline.trim()
              : existing.tagline,
          location:
            typeof body?.location === "string"
              ? body.location.trim()
              : existing.location,
          zone:
            typeof body?.zone === "string" ? body.zone.trim() : existing.zone,
          zoneColor:
            typeof body?.zoneColor === "string" && body.zoneColor.trim()
              ? body.zoneColor.trim()
              : existing.zoneColor,
          thumbnailUrl:
            typeof body?.thumbnailUrl === "string" && body.thumbnailUrl.trim()
              ? body.thumbnailUrl.trim()
              : existing.thumbnailUrl,
          tourSourceType:
            body?.tourSourceType === "ZIP_PACKAGE" ||
            body?.tourSourceType === "EXTERNAL_URL"
              ? body.tourSourceType
              : existing.tourSourceType,
          tourEntryUrl:
            typeof body?.tourEntryUrl === "string" && body.tourEntryUrl.trim()
              ? body.tourEntryUrl.trim()
              : existing.tourEntryUrl,
          tourStoragePrefix:
            typeof body?.tourStoragePrefix === "string"
              ? body.tourStoragePrefix.trim() || null
              : existing.tourStoragePrefix,
          description:
            typeof body?.description === "string"
              ? body.description.trim()
              : existing.description,
          intro:
            typeof body?.intro === "string" ? body.intro.trim() : existing.intro,
          storyLead:
            typeof body?.storyLead === "string"
              ? body.storyLead.trim()
              : existing.storyLead,
          storyBlocks: Array.isArray(body?.storyBlocks)
            ? body.storyBlocks
            : (existing.storyBlocks as object),
          steps: Array.isArray(body?.steps)
            ? body.steps
            : (existing.steps as object),
          metrics: Array.isArray(body?.metrics)
            ? body.metrics
            : (existing.metrics as object),
          ttsScript:
            typeof body?.ttsScript === "string"
              ? body.ttsScript.trim()
              : existing.ttsScript,
          ttsAudioUrl:
            typeof body?.ttsAudioUrl === "string"
              ? body.ttsAudioUrl.trim() || null
              : existing.ttsAudioUrl,
          status:
            body?.status === "DRAFT" || body?.status === "PUBLISHED"
              ? body.status
              : existing.status,
          sortOrder: Number.isFinite(Number(body?.sortOrder))
            ? Number(body.sortOrder)
            : existing.sortOrder,
        },
      });

      if (linkedProductIds !== null) {
        await tx.tourSceneProduct.deleteMany({ where: { tourSceneId: id } });
        if (linkedProductIds.length > 0) {
          await tx.tourSceneProduct.createMany({
            data: linkedProductIds.map((productId, idx) => ({
              tourSceneId: id,
              productId,
              sortOrder: idx,
            })),
          });
        }
      }

      if (replacedUrls.length > 0) {
        await tx.mediaAsset.updateMany({
          where: { publicUrl: { in: replacedUrls } },
          data: { status: "ORPHAN" },
        });
      }

      return row;
    });

    revalidatePath("/");
    revalidatePath(`/trai-nghiem-360/${existing.slug}`);
    revalidatePath(`/trai-nghiem-360/${updated.slug}`);

    return NextResponse.json({ ok: true, tour: updated });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Slug điểm chạm 360° đã tồn tại." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/tours/[id]]:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật điểm chạm 360°." },
      { status: 500 }
    );
  }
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
    const existing = await prisma.tourScene.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy điểm chạm 360°." },
        { status: 404 }
      );
    }

    const orphanUrls = [existing.thumbnailUrl, existing.ttsAudioUrl].filter(
      (u): u is string => Boolean(u)
    );

    await prisma.$transaction(async (tx) => {
      await tx.tourScene.delete({ where: { id } });
      if (orphanUrls.length > 0) {
        await tx.mediaAsset.updateMany({
          where: { publicUrl: { in: orphanUrls } },
          data: { status: "ORPHAN" },
        });
      }
      if (existing.tourStoragePrefix) {
        await tx.mediaAsset.updateMany({
          where: { storageKey: existing.tourStoragePrefix },
          data: { status: "ORPHAN" },
        });
      }
    });

    revalidatePath("/");
    revalidatePath(`/trai-nghiem-360/${existing.slug}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/tours/[id]]:", err);
    return NextResponse.json(
      { error: "Không thể xóa điểm chạm 360°." },
      { status: 500 }
    );
  }
}
