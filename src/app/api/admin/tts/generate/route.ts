import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { generateAndCacheTtsAudio } from "@/lib/tts-generator";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const entityType =
      body?.entityType === "tour" ? "tour" : "product";
    const entityId =
      typeof body?.entityId === "string" ? body.entityId.trim() : "";
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "audio";
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const voice =
      typeof body?.voice === "string" ? body.voice.trim() : "vi-VN-HoaiMyNeural";

    if (!text) {
      return NextResponse.json(
        { error: "Kịch bản thuyết minh không được để trống." },
        { status: 400 }
      );
    }

    const result = await generateAndCacheTtsAudio({
      slug: slug || entityId || "audio",
      text,
      voice,
    });

    // Attach cached audio URL to Product or TourScene if entityId is provided
    if (entityId && isDatabaseConfigured()) {
      if (entityType === "product") {
        const existing = await prisma.product.findUnique({
          where: { id: entityId },
        });
        if (existing) {
          await prisma.$transaction(async (tx) => {
            if (
              existing.ttsAudioUrl &&
              existing.ttsAudioUrl !== result.publicUrl
            ) {
              await tx.mediaAsset.updateMany({
                where: { publicUrl: existing.ttsAudioUrl },
                data: { status: "ORPHAN" },
              });
            }
            await tx.product.update({
              where: { id: entityId },
              data: { ttsAudioUrl: result.publicUrl, ttsScript: text },
            });
          });
          revalidatePath(`/san-pham/${existing.slug}`);
        }
      } else {
        const existing = await prisma.tourScene.findUnique({
          where: { id: entityId },
        });
        if (existing) {
          await prisma.$transaction(async (tx) => {
            if (
              existing.ttsAudioUrl &&
              existing.ttsAudioUrl !== result.publicUrl
            ) {
              await tx.mediaAsset.updateMany({
                where: { publicUrl: existing.ttsAudioUrl },
                data: { status: "ORPHAN" },
              });
            }
            await tx.tourScene.update({
              where: { id: entityId },
              data: { ttsAudioUrl: result.publicUrl, ttsScript: text },
            });
          });
          revalidatePath(`/trai-nghiem-360/${existing.slug}`);
        }
      }
    }

    return NextResponse.json({
      ok: true,
      ttsAudioUrl: result.publicUrl,
      storageKey: result.storageKey,
      sizeBytes: result.sizeBytes,
      cached: result.cached,
    });
  } catch (err) {
    console.error("[POST /api/admin/tts/generate]:", err);
    return NextResponse.json(
      {
        error:
          "Không thể sinh giọng đọc từ Microsoft Edge TTS lúc này. Bạn có thể tải lên trực tiếp file .mp3 thu âm sẵn ở nút bên cạnh.",
      },
      { status: 502 }
    );
  }
}
