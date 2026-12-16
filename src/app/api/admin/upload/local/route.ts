import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import { requireAdmin } from "@/lib/auth";
import { writeLocalUpload } from "@/lib/storage";
import { prisma, isDatabaseConfigured } from "@/lib/db";

function inferMediaKind(storageKey: string):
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

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const key = req.nextUrl.searchParams.get("key") || "";
    if (!key || key.includes("..")) {
      return NextResponse.json({ error: "Storage key không hợp lệ." }, { status: 400 });
    }

    const arrayBuffer = await req.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.byteLength === 0) {
      return NextResponse.json({ error: "File rỗng." }, { status: 400 });
    }

    // Server-side magic bytes verification for .glb
    const ext = path.extname(key).toLowerCase();
    if (ext === ".glb") {
      const magic = buffer.byteLength >= 4 ? buffer.readUInt32LE(0) : 0;
      if (magic !== 0x46546c67) {
        return NextResponse.json(
          { error: "File .glb không hợp lệ (sai magic bytes glTF)." },
          { status: 400 }
        );
      }
    }

    const publicUrl = await writeLocalUpload(key, buffer);
    const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
    const contentType =
      req.headers.get("content-type") || "application/octet-stream";

    if (isDatabaseConfigured()) {
      await prisma.mediaAsset
        .upsert({
          where: { storageKey: key },
          update: {
            publicUrl,
            sizeBytes: BigInt(buffer.byteLength),
            sha256,
            status: "ACTIVE",
          },
          create: {
            storageKey: key,
            publicUrl,
            kind: inferMediaKind(key),
            mimeType: contentType,
            sizeBytes: BigInt(buffer.byteLength),
            sha256,
            status: "ACTIVE",
          },
        })
        .catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      storageKey: key,
      publicUrl,
      sizeBytes: buffer.byteLength,
    });
  } catch (err) {
    console.error("[Local Upload Error]:", err);
    return NextResponse.json(
      { error: "Không thể lưu file vào Local Storage." },
      { status: 500 }
    );
  }
}
