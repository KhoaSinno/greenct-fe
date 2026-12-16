"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, Square, Volume2 } from "lucide-react";

interface EdgeTtsPlayerProps {
  text: string;
  productName: string;
  cachedAudioUrl?: string | null;
}

type VoiceId = "vi-VN-HoaiMyNeural" | "vi-VN-NamMinhNeural";

const VOICES: { id: VoiceId; label: string }[] = [
  { id: "vi-VN-HoaiMyNeural", label: "Hoài My (Nữ)" },
  { id: "vi-VN-NamMinhNeural", label: "Nam Minh (Nam)" },
];

export function EdgeTtsPlayer({
  text,
  productName,
  cachedAudioUrl,
}: EdgeTtsPlayerProps) {
  const [voice, setVoice] = useState<VoiceId>("vi-VN-HoaiMyNeural");
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [engineUsed, setEngineUsed] = useState<"edge" | "browser">("edge");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Record<string, string>>({});

  // Cleanup on unmount or product change
  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      Object.values(cache).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [text]);

  const stopAll = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
  };

  const fallbackBrowserTts = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setErrorMsg("Trình duyệt không hỗ trợ phát giọng nói.");
      setStatus("idle");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "vi-VN";
    utterance.rate = 0.98;

    // Match requested HoaiMy (Female) vs NamMinh (Male) in browser voices if available
    const voices = window.speechSynthesis.getVoices();
    const viVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith("vi")
    );
    const wantFemale = voice === "vi-VN-HoaiMyNeural";
    const preferred =
      viVoices.find((v) =>
        wantFemale
          ? /hoaimy|female|linh|lan|mai/i.test(v.name)
          : /namminh|male|an\b/i.test(v.name)
      ) || viVoices[0];
    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onend = () => setStatus("idle");
    utterance.onerror = () => setStatus("idle");
    setEngineUsed("browser");
    setStatus("playing");
    window.speechSynthesis.speak(utterance);
  };

  const handlePlayPause = async () => {
    setErrorMsg("");

    if (status === "playing") {
      if (engineUsed === "edge" && audioRef.current) {
        audioRef.current.pause();
        setStatus("paused");
      } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.pause();
        setStatus("paused");
      }
      return;
    }

    if (status === "paused") {
      if (engineUsed === "edge" && audioRef.current) {
        await audioRef.current.play();
        setStatus("playing");
      } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.resume();
        setStatus("playing");
      }
      return;
    }

    // 1. If a pre-generated / uploaded MP3 is cached for default voice, play directly from CDN/Storage
    if (cachedAudioUrl && voice === "vi-VN-HoaiMyNeural") {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(cachedAudioUrl);
      audioRef.current = audio;
      audio.onended = () => setStatus("idle");
      audio.onerror = () => fallbackBrowserTts();
      try {
        setEngineUsed("edge");
        await audio.play();
        setStatus("playing");
        return;
      } catch {
        // Fall through to live API
      }
    }

    // 2. Start fresh playback via Edge TTS API
    const cacheKey = `${voice}::${text}`;
    let audioUrl = cacheRef.current[cacheKey];

    if (!audioUrl) {
      setStatus("loading");
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice }),
        });

        if (!res.ok) {
          throw new Error("Edge TTS API unavailable");
        }

        const blob = await res.blob();
        audioUrl = URL.createObjectURL(blob);
        cacheRef.current[cacheKey] = audioUrl;
      } catch {
        // Fallback smoothly to browser SpeechSynthesis
        fallbackBrowserTts();
        return;
      }
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    audio.onended = () => setStatus("idle");
    audio.onerror = () => fallbackBrowserTts();

    try {
      setEngineUsed("edge");
      await audio.play();
      setStatus("playing");
    } catch {
      fallbackBrowserTts();
    }
  };

  const handleVoiceChange = (nextVoice: VoiceId) => {
    if (nextVoice === voice) return;
    stopAll();
    setVoice(nextVoice);
  };

  return (
    <div
      className="rounded-[18px] border p-4"
      style={{
        background: "var(--green-soft)",
        borderColor: "var(--line-2)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handlePlayPause}
            disabled={status === "loading"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-sm transition-transform hover:scale-105 cursor-pointer disabled:opacity-70"
            style={{ background: "var(--green)", color: "var(--on-green)" }}
            aria-label={
              status === "playing"
                ? `Tạm dừng thuyết minh ${productName}`
                : `Nghe giới thiệu ${productName}`
            }
          >
            {status === "loading" ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : status === "playing" ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 ml-0.5" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 shrink-0" style={{ color: "var(--green)" }} />
              <span
                className="text-sm font-extrabold truncate"
                style={{ color: "var(--green-ink)" }}
              >
                Nghe giới thiệu sản phẩm (Edge TTS)
              </span>
              {status === "playing" && (
                <span className="inline-flex items-end gap-0.5 h-3.5 ml-1">
                  <span
                    className="eq-bar w-1 h-full rounded-full"
                    style={{ background: "var(--green)", animationDelay: "0ms" }}
                  />
                  <span
                    className="eq-bar w-1 h-full rounded-full"
                    style={{ background: "var(--green)", animationDelay: "180ms" }}
                  />
                  <span
                    className="eq-bar w-1 h-full rounded-full"
                    style={{ background: "var(--green)", animationDelay: "360ms" }}
                  />
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
              {status === "loading"
                ? "Đang tổng hợp giọng đọc AI tiếng Việt..."
                : status === "playing"
                  ? engineUsed === "edge"
                    ? "Đang phát thuyết minh bằng Microsoft Edge Neural TTS"
                    : "Đang phát thuyết minh bằng giọng trình duyệt"
                  : status === "paused"
                    ? "Đã tạm dừng — bấm Phát để nghe tiếp"
                    : "Bấm nút Phát để nghe thuyết minh tự động về sản phẩm"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Voice selector pills */}
          <div
            className="inline-flex rounded-full p-0.5 border"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            {VOICES.map((v) => {
              const active = voice === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleVoiceChange(v.id)}
                  className="rounded-full px-2.5 py-1 text-[11.5px] font-bold transition-colors cursor-pointer"
                  style={
                    active
                      ? { background: "var(--green)", color: "var(--on-green)" }
                      : { color: "var(--muted)" }
                  }
                >
                  {v.label}
                </button>
              );
            })}
          </div>

          {(status === "playing" || status === "paused") && (
            <button
              type="button"
              onClick={stopAll}
              title="Dừng phát"
              className="flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer"
              style={{
                background: "var(--surface)",
                borderColor: "var(--line-2)",
                color: "var(--ink)",
              }}
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <p className="mt-2 text-xs font-medium" style={{ color: "var(--danger)" }}>
          {errorMsg}
        </p>
      )}
    </div>
  );
}
