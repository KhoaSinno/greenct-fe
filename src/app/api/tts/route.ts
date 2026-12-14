import { NextRequest, NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export const runtime = "nodejs";

const ALLOWED_VOICES = new Set([
  "vi-VN-HoaiMyNeural",
  "vi-VN-NamMinhNeural",
  "en-US-AriaNeural",
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawText = typeof body?.text === "string" ? body.text.trim() : "";
    const requestedVoice =
      typeof body?.voice === "string" && ALLOWED_VOICES.has(body.voice)
        ? body.voice
        : "vi-VN-HoaiMyNeural";

    if (!rawText) {
      return NextResponse.json(
        { error: "Thiếu nội dung văn bản để đọc." },
        { status: 400 }
      );
    }

    // Giới hạn độ dài an toàn cho demo
    const text = rawText.slice(0, 2000);

    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      requestedVoice,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = tts.toStream(text);

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      audioStream.on("data", (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("end", () => resolve());
      audioStream.on("error", (err: unknown) => reject(err));
    });

    const audioBuffer = Buffer.concat(chunks);

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audioBuffer.length),
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err) {
    console.error("[Edge TTS Error]:", err);
    return NextResponse.json(
      { error: "Không thể tạo âm thanh Edge TTS lúc này." },
      { status: 500 }
    );
  }
}
