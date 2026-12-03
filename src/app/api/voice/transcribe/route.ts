/**
 * POST /api/v1/voice/transcribe
 *
 * Accepts multipart form with an audio Blob (`file`) recorded in the
 * browser (WebM/Opus from MediaRecorder, or WAV).
 *
 * Returns:
 *   { text: string, locale: string, provider: "zai-asr" | "none" }
 *
 * If the ASR service fails or returns empty text, we return text: ""
 * with provider "none" so the frontend can fall back to the browser's
 * SpeechRecognition API.
 */
import { NextRequest } from "next/server";
import { errorResponse, okResponse, requireUser } from "@/lib/api";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (!user) return response;

  const form = await req.formData();
  const file = form.get("file");
  const locale = (form.get("locale") as string) || "en";

  if (!file || !(file instanceof File))
    return errorResponse("file is required.", 400, "missing_file");
  if (file.size === 0)
    return errorResponse("file is empty.", 400, "empty_file");
  if (file.size > MAX_BYTES)
    return errorResponse("file too large (max 10 MB).", 400, "file_too_large");

  try {
    // Dynamically import so the SDK never loads in any client bundle.
    const ZAIModule = await import("z-ai-web-dev-sdk");
    const ZAI = ZAIModule.default;
    const zai = await ZAI.create();

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(new Uint8Array(arrayBuffer));
    const base64Audio = buffer.toString("base64");

    const asrResponse = await zai.audio.asr.create({
      file_base64: base64Audio,
    });
    const text = (asrResponse?.text || "").trim();
    return okResponse({
      text,
      locale,
      provider: text ? "zai-asr" : "none",
    });
  } catch (err: any) {
    console.error("[voice/transcribe] ASR failed:", err?.message || err);
    // Soft-fail: the frontend will fall back to browser SpeechRecognition
    return okResponse({
      text: "",
      locale,
      provider: "none",
      error: err?.message || "ASR service unavailable",
    });
  }
}
