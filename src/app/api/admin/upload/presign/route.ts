import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { requireAdmin } from "@/lib/auth";
import { buildStorageKey, createUploadPresign } from "@/lib/storage";

const ALLOWED_EXTENSIONS: Record<
  string,
  { folder: "models" | "images" | "audio" | "raw"; contentType: string; maxMB: number }
> = {
  ".glb": { folder: "models", contentType: "model/gltf-binary", maxMB: 150 },
  ".usdz": { folder: "models", contentType: "model/vnd.usdz+zip", maxMB: 150 },
  ".fbx": { folder: "raw", contentType: "application/octet-stream", maxMB: 150 },
  ".obj": { folder: "raw", contentType: "text/plain", maxMB: 150 },
  ".zip": { folder: "raw", contentType: "application/zip", maxMB: 200 },
  ".jpg": { folder: "images", contentType: "image/jpeg", maxMB: 15 },
  ".jpeg": { folder: "images", contentType: "image/jpeg", maxMB: 15 },
  ".png": { folder: "images", contentType: "image/png", maxMB: 15 },
  ".webp": { folder: "images", contentType: "image/webp", maxMB: 15 },
  ".mp3": { folder: "audio", contentType: "audio/mpeg", maxMB: 25 },
};

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "product";
    const prefix = typeof body?.prefix === "string" ? body.prefix.trim() : "";
    const sizeBytes = Number(body?.sizeBytes || 0);

    const ext = path.extname(fileName).toLowerCase();
    const rule = ALLOWED_EXTENSIONS[ext];
    if (!rule) {
      return NextResponse.json(
        {
          error: `Định dạng ${ext || "(trống)"} không được hỗ trợ. Hỗ trợ: .glb, .usdz, .fbx, .obj, .zip, .webp, .jpg, .png, .mp3.`,
        },
        { status: 400 }
      );
    }

    if (sizeBytes > rule.maxMB * 1024 * 1024) {
      return NextResponse.json(
        { error: `Dung lượng vượt giới hạn tối đa ${rule.maxMB} MB.` },
        { status: 400 }
      );
    }

    const storageKey = buildStorageKey({
      folder: rule.folder,
      slug,
      fileName,
      prefix: prefix || undefined,
    });

    const presign = await createUploadPresign({
      storageKey,
      contentType: rule.contentType,
    });

    return NextResponse.json({
      ok: true,
      ...presign,
    });
  } catch (err) {
    console.error("[Presign Upload Error]:", err);
    return NextResponse.json(
      { error: "Không thể tạo liên kết upload." },
      { status: 500 }
    );
  }
}
