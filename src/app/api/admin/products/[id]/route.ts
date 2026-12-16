import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { sanitizeSlug } from "@/lib/storage";

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  craft: { label: "Thủ công mỹ nghệ", color: "var(--craft)" },
  heritage: { label: "Mô hình Di sản", color: "var(--agri)" },
  eco: { label: "Kiến trúc & Nội thất xanh", color: "var(--forest)" },
  agri: { label: "Nông sản & OCOP", color: "var(--orn)" },
};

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
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    return NextResponse.json(
      { error: "Không tìm thấy sản phẩm." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true, product });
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
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const category =
      typeof body?.category === "string" && CATEGORY_META[body.category]
        ? body.category
        : existing.category;
    const catMeta = CATEGORY_META[category] ?? {
      label: existing.categoryLabel,
      color: existing.categoryColor,
    };

    const nextSlug =
      typeof body?.slug === "string" && body.slug.trim()
        ? sanitizeSlug(body.slug)
        : existing.slug;

    const replacedUrls: string[] = [];
    if (typeof body?.glbUrl === "string" && body.glbUrl !== existing.glbUrl && existing.glbUrl) {
      replacedUrls.push(existing.glbUrl);
    }
    if (
      typeof body?.usdzUrl === "string" &&
      body.usdzUrl !== (existing.usdzUrl ?? "") &&
      existing.usdzUrl
    ) {
      replacedUrls.push(existing.usdzUrl);
    }
    if (
      typeof body?.posterUrl === "string" &&
      body.posterUrl !== existing.posterUrl &&
      existing.posterUrl
    ) {
      replacedUrls.push(existing.posterUrl);
    }
    if (
      typeof body?.ttsAudioUrl === "string" &&
      body.ttsAudioUrl !== (existing.ttsAudioUrl ?? "") &&
      existing.ttsAudioUrl
    ) {
      replacedUrls.push(existing.ttsAudioUrl);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.product.update({
        where: { id },
        data: {
          slug: nextSlug,
          name:
            typeof body?.name === "string" && body.name.trim()
              ? body.name.trim()
              : existing.name,
          category,
          categoryLabel:
            typeof body?.categoryLabel === "string" && body.categoryLabel.trim()
              ? body.categoryLabel.trim()
              : catMeta.label,
          categoryColor: catMeta.color,
          origin:
            typeof body?.origin === "string"
              ? body.origin.trim()
              : existing.origin,
          verified:
            typeof body?.verified === "boolean"
              ? body.verified
              : existing.verified,
          verifiedLabel:
            typeof body?.verifiedLabel === "string"
              ? body.verifiedLabel.trim()
              : existing.verifiedLabel,
          summary:
            typeof body?.summary === "string"
              ? body.summary.trim()
              : existing.summary,
          story:
            typeof body?.story === "string"
              ? body.story.trim()
              : existing.story,
          producer:
            typeof body?.producer === "string"
              ? body.producer.trim()
              : existing.producer,
          moq:
            typeof body?.moq === "string" ? body.moq.trim() : existing.moq,
          certification:
            typeof body?.certification === "string"
              ? body.certification.trim()
              : existing.certification,
          traceabilityCode:
            typeof body?.traceabilityCode === "string"
              ? body.traceabilityCode.trim()
              : existing.traceabilityCode,
          traceabilitySteps: Array.isArray(body?.traceabilitySteps)
            ? body.traceabilitySteps
            : (existing.traceabilitySteps as object),
          posterUrl:
            typeof body?.posterUrl === "string" && body.posterUrl.trim()
              ? body.posterUrl.trim()
              : existing.posterUrl,
          glbUrl:
            typeof body?.glbUrl === "string"
              ? body.glbUrl.trim()
              : existing.glbUrl,
          glbMobileUrl:
            typeof body?.glbMobileUrl === "string"
              ? body.glbMobileUrl.trim() || null
              : existing.glbMobileUrl,
          usdzUrl:
            typeof body?.usdzUrl === "string"
              ? body.usdzUrl.trim() || null
              : existing.usdzUrl,
          glbMeta:
            body?.glbMeta && typeof body.glbMeta === "object"
              ? body.glbMeta
              : (existing.glbMeta as object),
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

      if (replacedUrls.length > 0) {
        await tx.mediaAsset.updateMany({
          where: { publicUrl: { in: replacedUrls } },
          data: { status: "ORPHAN" },
        });
      }

      return row;
    });

    revalidatePath("/");
    revalidatePath(`/san-pham/${existing.slug}`);
    revalidatePath(`/san-pham/${updated.slug}`);

    return NextResponse.json({ ok: true, product: updated });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Slug sản phẩm đã tồn tại." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/products/[id]]:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật sản phẩm." },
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
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm." },
        { status: 404 }
      );
    }

    const assetUrls = [
      existing.glbUrl,
      existing.glbMobileUrl,
      existing.usdzUrl,
      existing.posterUrl,
      existing.ttsAudioUrl,
    ].filter((u): u is string => Boolean(u));

    await prisma.$transaction(async (tx) => {
      await tx.product.delete({ where: { id } });
      if (assetUrls.length > 0) {
        await tx.mediaAsset.updateMany({
          where: { publicUrl: { in: assetUrls } },
          data: { status: "ORPHAN" },
        });
      }
    });

    revalidatePath("/");
    revalidatePath(`/san-pham/${existing.slug}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/products/[id]]:", err);
    return NextResponse.json(
      { error: "Không thể xóa sản phẩm." },
      { status: 500 }
    );
  }
}
