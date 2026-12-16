import crypto from "crypto";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { prisma, isDatabaseConfigured } from "./db";
import { sanitizeSlug, uploadBuffer } from "./storage";

const VOICE_MAP: Record<string, string> = {
  "vi-VN-HoaiMyNeural":
    "Microsoft Server Speech Text to Speech Voice (vi-VN, HoaiMyNeural)",
  "vi-VN-NamMinhNeural":
    "Microsoft Server Speech Text to Speech Voice (vi-VN, NamMinhNeural)",
  "en-US-AriaNeural":
    "Microsoft Server Speech Text to Speech Voice (en-US, AriaNeural)",
};

// Fast in-memory cache (up to 60 clips) so repeat plays return in <5ms
const memoryAudioCache = new Map<
  string,
  { buffer: Buffer; engine: "edge" | "google-fallback" }
>();
const MAX_MEMORY_CACHE_ITEMS = 60;

// 5-minute circuit breaker: if Microsoft Edge TTS socket is currently failing,
// skip the ~3.5s dead wait on subsequent requests and serve fast MP3 in ~0.4s.
let edgeCircuitOpenUntil = 0;
const EDGE_CIRCUIT_COOLDOWN_MS = 5 * 60 * 1000;

export function normalizeVoiceId(requested?: string): string {
  if (requested && VOICE_MAP[requested]) return requested;
  return "vi-VN-HoaiMyNeural";
}

/**
 * Escapes XML-sensitive characters so Microsoft Edge SSML never drops the socket.
 */
export function sanitizeForSsml(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits long Vietnamese text cleanly at punctuation/word boundaries (<= 180 chars)
 * for fast chunked Google TTS fallback.
 */
function splitTextForTtsChunks(text: string, maxLen = 175): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?;,:])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = "";
      }
      const words = sentence.split(" ");
      let part = "";
      for (const word of words) {
        if ((part + " " + word).trim().length > maxLen) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = (part + " " + word).trim();
        }
      }
      if (part) chunks.push(part.trim());
    } else if ((current + " " + sentence).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = (current + " " + sentence).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

async function synthesizeViaGoogleTtsFallback(
  text: string,
  voiceId: string
): Promise<Buffer> {
  const lang = voiceId.startsWith("en-") ? "en" : "vi";
  const chunks = splitTextForTtsChunks(text, 175);

  const buffers = await Promise.all(
    chunks.map(async (chunk) => {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(
        chunk
      )}`;
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) {
        throw new Error(`Google TTS fallback HTTP ${res.status}`);
      }
      return Buffer.from(await res.arrayBuffer());
    })
  );

  const combined = Buffer.concat(buffers);
  if (combined.byteLength === 0) {
    throw new Error("Google TTS fallback returned empty audio.");
  }
  return combined;
}

async function synthesizeViaEdgeOnce(
  ssmlSafeText: string,
  fullVoiceName: string
): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(
      fullVoiceName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );
    const { audioStream } = tts.toStream(ssmlSafeText);

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      // Fast 4.5s fail-over timeout so users never wait 10-15s on a dead Microsoft socket
      const timeout = setTimeout(() => {
        reject(new Error("Edge TTS synthesis timed out (4.5s)."));
      }, 4_500);

      audioStream.on("data", (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("end", () => {
        clearTimeout(timeout);
        resolve();
      });
      audioStream.on("error", (err: unknown) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    const buf = Buffer.concat(chunks);
    if (buf.byteLength === 0) {
      throw new Error("Edge TTS returned empty audio buffer.");
    }
    return buf;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore
    }
  }
}

/**
 * Fast, resilient TTS synthesis:
 * 1. In-memory RAM cache (<5ms)
 * 2. Microsoft Edge Neural TTS (4.5s fail-over)
 * 3. Parallel chunked Vietnamese Google TTS MP3 fallback (~350-600ms, female voice)
 */
export async function synthesizeEdgeTtsBuffer(
  rawText: string,
  requestedVoice?: string
): Promise<{
  buffer: Buffer;
  voiceId: string;
  engine: "edge" | "google-fallback";
  fromMemoryCache: boolean;
}> {
  const voiceId = normalizeVoiceId(requestedVoice);
  const fullVoiceName = VOICE_MAP[voiceId];
  const trimmed = rawText.trim().slice(0, 2000);
  if (!trimmed) {
    throw new Error("Kịch bản thuyết minh không được để trống.");
  }

  const cacheKey = `${voiceId}::${crypto
    .createHash("sha256")
    .update(trimmed)
    .digest("hex")
    .slice(0, 16)}`;

  const cached = memoryAudioCache.get(cacheKey);
  if (cached) {
    return {
      buffer: cached.buffer,
      voiceId,
      engine: cached.engine,
      fromMemoryCache: true,
    };
  }

  const safeText = sanitizeForSsml(trimmed);
  let buffer: Buffer;
  let engine: "edge" | "google-fallback" = "edge";

  if (Date.now() < edgeCircuitOpenUntil) {
    buffer = await synthesizeViaGoogleTtsFallback(trimmed, voiceId);
    engine = "google-fallback";
  } else {
    try {
      buffer = await synthesizeViaEdgeOnce(safeText, fullVoiceName);
    } catch (edgeErr) {
      edgeCircuitOpenUntil = Date.now() + EDGE_CIRCUIT_COOLDOWN_MS;
      console.warn(
        `[TTS] Edge TTS unavailable (${
          edgeErr instanceof Error ? edgeErr.message : "error"
        }), opening 5-min circuit breaker & using fast MP3 fallback.`
      );
      buffer = await synthesizeViaGoogleTtsFallback(trimmed, voiceId);
      engine = "google-fallback";
    }
  }

  if (memoryAudioCache.size >= MAX_MEMORY_CACHE_ITEMS) {
    const oldestKey = memoryAudioCache.keys().next().value;
    if (oldestKey) memoryAudioCache.delete(oldestKey);
  }
  memoryAudioCache.set(cacheKey, { buffer, engine });

  return { buffer, voiceId, engine, fromMemoryCache: false };
}

export async function generateAndCacheTtsAudio(params: {
  slug: string;
  text: string;
  voice?: string;
}): Promise<{
  storageKey: string;
  publicUrl: string;
  sizeBytes: number;
  cached: boolean;
  engine: "edge" | "google-fallback" | "storage-cache";
}> {
  const voice = normalizeVoiceId(params.voice);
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
        engine: "storage-cache",
      };
    }
  }

  const { buffer: audioBuffer, engine } = await synthesizeEdgeTtsBuffer(
    cleanText,
    voice
  );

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
    engine,
  };
}
