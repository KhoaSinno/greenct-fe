import { NextRequest, NextResponse } from "next/server";
import { synthesizeEdgeTtsBuffer } from "@/lib/tts-generator";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawText = typeof body?.text === "string" ? body.text.trim() : "";
    const requestedVoice =
      typeof body?.voice === "string" ? body.voice : "vi-VN-HoaiMyNeural";

    if (!rawText) {
      return NextResponse.json(
        { error: "Thiếu nội dung văn bản để đọc." },
        { status: 400 }
      );
    }

    const { buffer, engine } = await synthesizeEdgeTtsBuffer(
      rawText,
      requestedVoice
    );

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(buffer.length),
        "X-TTS-Engine": engine,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err) {
    console.error("[TTS Error]:", err);
    return NextResponse.json(
      { error: "Không thể tạo âm thanh TTS lúc này." },
      { status: 500 }
    );
  }
}
