import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { sanitizeSlug } from "@/lib/storage";

const CATEGORY_META: Record<
  string,
  { label: string; color: string }
> = {
  craft: { label: "Thủ công mỹ nghệ", color: "var(--craft)" },
  heritage: { label: "Mô hình Di sản", color: "var(--agri)" },
  eco: { label: "Kiến trúc & Nội thất xanh", color: "var(--forest)" },
  agri: { label: "Nông sản & OCOP", color: "var(--orn)" },
};

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: "Chưa cấu hình DATABASE_URL trong .env.",
        dbReady: false,
        products: [],
      },
      { status: 503 }
    );
  }

  try {
    const products = await prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    });
    return NextResponse.json({ ok: true, dbReady: true, products });
  } catch (err) {
    console.error("[GET /api/admin/products]:", err);
    return NextResponse.json(
      {
        error:
          "Không thể kết nối PostgreSQL. Hãy chắc chắn dịch vụ postgresql-x64-18 đang chạy và đã chạy `npx prisma db push`.",
        dbReady: false,
        products: [],
      },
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
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json(
        { error: "Tên sản phẩm không được để trống." },
        { status: 400 }
      );
    }

    const slug = sanitizeSlug(
      typeof body?.slug === "string" && body.slug.trim() ? body.slug : name
    );
    const category =
      typeof body?.category === "string" && CATEGORY_META[body.category]
        ? body.category
        : "craft";
    const catMeta = CATEGORY_META[category];

    const product = await prisma.product.create({
      data: {
        slug,
        name,
        category,
        categoryLabel:
          typeof body?.categoryLabel === "string" && body.categoryLabel.trim()
            ? body.categoryLabel.trim()
            : catMeta.label,
        categoryColor: catMeta.color,
        origin:
          typeof body?.origin === "string" && body.origin.trim()
            ? body.origin.trim()
            : "TP. Cần Thơ",
        verified: body?.verified !== false,
        verifiedLabel:
          typeof body?.verifiedLabel === "string" && body.verifiedLabel.trim()
            ? body.verifiedLabel.trim()
            : "Đã xác minh",
        summary: typeof body?.summary === "string" ? body.summary.trim() : "",
        story: typeof body?.story === "string" ? body.story.trim() : "",
        producer:
          typeof body?.producer === "string" ? body.producer.trim() : "",
        moq: typeof body?.moq === "string" ? body.moq.trim() : "",
        certification:
          typeof body?.certification === "string"
            ? body.certification.trim()
            : "",
        traceabilityCode:
          typeof body?.traceabilityCode === "string"
            ? body.traceabilityCode.trim()
            : "",
        traceabilitySteps: Array.isArray(body?.traceabilitySteps)
          ? body.traceabilitySteps
          : [],
        posterUrl:
          typeof body?.posterUrl === "string" && body.posterUrl.trim()
            ? body.posterUrl.trim()
            : "/images/prod-den-tre.jpg",
        glbUrl: typeof body?.glbUrl === "string" ? body.glbUrl.trim() : "",
        glbMobileUrl:
          typeof body?.glbMobileUrl === "string" && body.glbMobileUrl.trim()
            ? body.glbMobileUrl.trim()
            : null,
        usdzUrl:
          typeof body?.usdzUrl === "string" && body.usdzUrl.trim()
            ? body.usdzUrl.trim()
            : null,
        glbMeta:
          body?.glbMeta && typeof body.glbMeta === "object"
            ? body.glbMeta
            : {},
        ttsScript:
          typeof body?.ttsScript === "string" ? body.ttsScript.trim() : "",
        ttsAudioUrl:
          typeof body?.ttsAudioUrl === "string" && body.ttsAudioUrl.trim()
            ? body.ttsAudioUrl.trim()
            : null,
        status: body?.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
        sortOrder: Number.isFinite(Number(body?.sortOrder))
          ? Number(body.sortOrder)
          : 0,
      },
    });

    revalidatePath("/");
    revalidatePath(`/san-pham/${product.slug}`);

    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Slug sản phẩm này đã tồn tại. Vui lòng đổi slug khác." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/products]:", err);
    return NextResponse.json(
      { error: "Không thể tạo sản phẩm mới." },
      { status: 500 }
    );
  }
}
