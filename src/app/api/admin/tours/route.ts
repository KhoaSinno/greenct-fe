import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { sanitizeSlug } from "@/lib/storage";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Chưa cấu hình DATABASE_URL.", tours: [] },
      { status: 503 }
    );
  }

  try {
    const tours = await prisma.tourScene.findMany({
      orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
      include: {
        productLinks: {
          orderBy: { sortOrder: "asc" },
          include: {
            product: { select: { id: true, slug: true, name: true } },
          },
        },
      },
    });
    return NextResponse.json({ ok: true, tours });
  } catch (err) {
    console.error("[GET /api/admin/tours]:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách Tour 360°.", tours: [] },
      { status: 503 }
    );
  }
}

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
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json(
        { error: "Tiêu đề điểm chạm 360° không được để trống." },
        { status: 400 }
      );
    }

    const slug = sanitizeSlug(
      typeof body?.slug === "string" && body.slug.trim() ? body.slug : title
    );
    const count = await prisma.tourScene.count();
    const defaultNumber = String(count + 1).padStart(2, "0");

    const linkedProductIds: string[] = Array.isArray(body?.linkedProductIds)
      ? body.linkedProductIds.filter((x: unknown): x is string => typeof x === "string")
      : [];

    const tour = await prisma.tourScene.create({
      data: {
        slug,
        number:
          typeof body?.number === "string" && body.number.trim()
            ? body.number.trim()
            : defaultNumber,
        title,
        tagline: typeof body?.tagline === "string" ? body.tagline.trim() : "",
        location:
          typeof body?.location === "string" && body.location.trim()
            ? body.location.trim()
            : "TP. Cần Thơ",
        zone:
          typeof body?.zone === "string" && body.zone.trim()
            ? body.zone.trim()
            : "Di sản sông nước",
        zoneColor:
          typeof body?.zoneColor === "string" && body.zoneColor.trim()
            ? body.zoneColor.trim()
            : "var(--forest)",
        thumbnailUrl:
          typeof body?.thumbnailUrl === "string" && body.thumbnailUrl.trim()
            ? body.thumbnailUrl.trim()
            : "/images/tour-cantho-360.jpg",
        tourSourceType:
          body?.tourSourceType === "ZIP_PACKAGE"
            ? "ZIP_PACKAGE"
            : "EXTERNAL_URL",
        tourEntryUrl:
          typeof body?.tourEntryUrl === "string" && body.tourEntryUrl.trim()
            ? body.tourEntryUrl.trim()
            : "https://vtour.cloud/0cdw87ml/stve3ty6/",
        tourStoragePrefix:
          typeof body?.tourStoragePrefix === "string" &&
          body.tourStoragePrefix.trim()
            ? body.tourStoragePrefix.trim()
            : null,
        description:
          typeof body?.description === "string" ? body.description.trim() : "",
        intro: typeof body?.intro === "string" ? body.intro.trim() : "",
        storyLead:
          typeof body?.storyLead === "string" ? body.storyLead.trim() : "",
        storyBlocks: Array.isArray(body?.storyBlocks) ? body.storyBlocks : [],
        steps: Array.isArray(body?.steps) ? body.steps : [],
        metrics: Array.isArray(body?.metrics) ? body.metrics : [],
        ttsScript:
          typeof body?.ttsScript === "string" ? body.ttsScript.trim() : "",
        ttsAudioUrl:
          typeof body?.ttsAudioUrl === "string" && body.ttsAudioUrl.trim()
            ? body.ttsAudioUrl.trim()
            : null,
        status: body?.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
        sortOrder: Number.isFinite(Number(body?.sortOrder))
          ? Number(body.sortOrder)
          : count,
        productLinks: {
          create: linkedProductIds.map((productId, idx) => ({
            productId,
            sortOrder: idx,
          })),
        },
      },
    });

    revalidatePath("/");
    revalidatePath(`/trai-nghiem-360/${tour.slug}`);

    return NextResponse.json({ ok: true, tour }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Slug điểm chạm 360° này đã tồn tại." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/tours]:", err);
    return NextResponse.json(
      { error: "Không thể tạo điểm chạm 360°." },
      { status: 500 }
    );
  }
}
