import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";

function inferKind(storageKey: string):
  | "GLB_DESKTOP"
  | "GLB_MOBILE"
  | "USDZ"
  | "IMAGE"
  | "TTS_AUDIO" {
  const ext = path.extname(storageKey).toLowerCase();
  if (ext === ".glb") {
    return storageKey.includes("mobile-") ? "GLB_MOBILE" : "GLB_DESKTOP";
  }
  if (ext === ".usdz") return "USDZ";
  if (ext === ".mp3") return "TTS_AUDIO";
  return "IMAGE";
}

/**
 * Registers a MediaAsset row after a direct-to-R2 presigned PUT upload completes.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  try {
    const body = await req.json();
    const storageKey =
      typeof body?.storageKey === "string" ? body.storageKey.trim() : "";
    const publicUrl =
      typeof body?.publicUrl === "string" ? body.publicUrl.trim() : "";
    const mimeType =
      typeof body?.mimeType === "string" && body.mimeType.trim()
        ? body.mimeType.trim()
        : "application/octet-stream";
    const sizeBytes = Math.max(0, Math.floor(Number(body?.sizeBytes || 0)));

    if (!storageKey || !publicUrl) {
      return NextResponse.json(
        { error: "Thiếu storageKey hoặc publicUrl." },
        { status: 400 }
      );
    }

    const asset = await prisma.mediaAsset.upsert({
      where: { storageKey },
      update: {
        publicUrl,
        mimeType,
        sizeBytes: BigInt(sizeBytes),
        status: "ACTIVE",
      },
      create: {
        storageKey,
        publicUrl,
        kind: inferKind(storageKey),
        mimeType,
        sizeBytes: BigInt(sizeBytes),
        status: "ACTIVE",
      },
    });

    return NextResponse.json({
      ok: true,
      asset: { ...asset, sizeBytes: Number(asset.sizeBytes) },
    });
  } catch (err) {
    console.error("[POST /api/admin/media/register]:", err);
    return NextResponse.json(
      { error: "Không thể đăng ký MediaAsset." },
      { status: 500 }
    );
  }
}
