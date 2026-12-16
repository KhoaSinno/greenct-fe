import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";

const ALLOWED_SOURCE_EXTS = new Set(["fbx", "obj", "zip"]);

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
    const productId =
      typeof body?.productId === "string" ? body.productId.trim() : "";
    const sourceKey =
      typeof body?.sourceKey === "string" ? body.sourceKey.trim() : "";
    const autoGround = body?.autoGround !== false;

    if (!productId || !sourceKey) {
      return NextResponse.json(
        { error: "Thiếu productId hoặc sourceKey." },
        { status: 400 }
      );
    }

    const ext = path.extname(sourceKey).replace(".", "").toLowerCase();
    if (!ALLOWED_SOURCE_EXTS.has(ext)) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ chuyển đổi tự động từ .fbx, .obj hoặc .zip." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm." },
        { status: 404 }
      );
    }

    const job = await prisma.conversionJob.create({
      data: {
        productId,
        sourceKey,
        sourceExt: ext,
        autoGround,
        status: "QUEUED",
      },
    });

    return NextResponse.json({ ok: true, job }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/convert]:", err);
    return NextResponse.json(
      { error: "Không thể tạo hàng đợi chuyển đổi 3D." },
      { status: 500 }
    );
  }
}
