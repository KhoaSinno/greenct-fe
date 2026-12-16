import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";

interface RouteContext {
  params: Promise<{ jobId: string }>;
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

  const { jobId } = await context.params;
  const job = await prisma.conversionJob.findUnique({ where: { id: jobId } });
  if (!job) {
    return NextResponse.json(
      { error: "Không tìm thấy tiến trình chuyển đổi." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, job });
}
