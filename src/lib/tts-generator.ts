import crypto from "crypto";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { prisma, isDatabaseConfigured } from "./db";
import { sanitizeSlug, uploadBuffer } from "./storage";

const ALLOWED_VOICES = new Set([
  "vi-VN-HoaiMyNeural",
  "vi-VN-NamMinhNeural",
  "en-US-AriaNeural",
]);

export async function generateAndCacheTtsAudio(params: {
  slug: string;
  text: string;
  voice?: string;
}): Promise<{
  storageKey: string;
  publicUrl: string;
  sizeBytes: number;
  cached: boolean;
}> {
  const voice =
    params.voice && ALLOWED_VOICES.has(params.voice)
      ? params.voice
      : "vi-VN-HoaiMyNeural";
  const cleanText = params.text.trim().slice(0, 2000);
  if (!cleanText) {
    throw new Error("Kịch bản thuyết minh không được để trống.");
  }

  const textHash = crypto
    .createHash("sha256")
    .update(`${voice}::${cleanText}`)
    .digest("hex")
    .slice(0, 12);

  const safeSlug = sanitizeSlug(params.slug);
  const voiceSlug = sanitizeSlug(voice);
  const storageKey = `audio/tts/${safeSlug}-${voiceSlug}-${textHash}.mp3`;

  // Reuse cached audio if already generated for identical voice + script
  if (isDatabaseConfigured()) {
    const existing = await prisma.mediaAsset
      .findUnique({ where: { storageKey } })
      .catch(() => null);
    if (existing && existing.status === "ACTIVE") {
      return {
        storageKey: existing.storageKey,
        publicUrl: existing.publicUrl,
        sizeBytes: Number(existing.sizeBytes),
        cached: true,
      };
    }
  }

  // Synthesize via Microsoft Edge TTS
  const tts = new MsEdgeTTS();
  await tts.setMetadata(
    voice,
    OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
  );
  const { audioStream } = tts.toStream(cleanText);

  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    audioStream.on("data", (chunk: Buffer | Uint8Array) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    audioStream.on("end", () => resolve());
    audioStream.on("error", (err: unknown) => reject(err));
  });

  const audioBuffer = Buffer.concat(chunks);
  if (audioBuffer.byteLength === 0) {
    throw new Error("Edge TTS trả về file âm thanh rỗng.");
  }

  const publicUrl = await uploadBuffer({
    storageKey,
    buffer: audioBuffer,
    contentType: "audio/mpeg",
  });

  const sha256 = crypto.createHash("sha256").update(audioBuffer).digest("hex");

  if (isDatabaseConfigured()) {
    await prisma.mediaAsset
      .upsert({
        where: { storageKey },
        update: {
          publicUrl,
          sizeBytes: BigInt(audioBuffer.byteLength),
          sha256,
          status: "ACTIVE",
        },
        create: {
          storageKey,
          publicUrl,
          kind: "TTS_AUDIO",
          mimeType: "audio/mpeg",
          sizeBytes: BigInt(audioBuffer.byteLength),
          sha256,
          status: "ACTIVE",
        },
      })
      .catch(() => {});
  }

  return {
    storageKey,
    publicUrl,
    sizeBytes: audioBuffer.byteLength,
    cached: false,
  };
}
