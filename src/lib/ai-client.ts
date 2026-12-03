/**
 * FarmShield AI 2.0 — Client for the Python AI inference microservice.
 *
 * The Python FastAPI inference service runs on port 8001 inside the
 * sandbox. Server-side (Next.js API route handlers) we can call it
 * directly via `http://localhost:8001`.
 *
 * Browser-side fetches MUST go through the Caddy gateway using the
 * `?XTransformPort=8001` query parameter, because the browser cannot
 * reach internal ports directly. We export `browserGatewayUrl()` for
 * that purpose.
 */

const AI_PORT = Number(process.env.AI_SERVICE_PORT) || 8001;
const AI_BASE = `http://127.0.0.1:${AI_PORT}`;

export interface QualityResultDTO {
  status: "suitable" | "blurry" | "dark" | "bright" | "invalid" | "no_leaf" | "unknown";
  blur_score: number | null;
  brightness: number | null;
  width: number | null;
  height: number | null;
  message: string;
}

export interface PredictionItemDTO {
  class_name: string;
  confidence: number;
}

export type PredictionStatus =
  | "supported"
  | "uncertain"
  | "unsupported"
  | "invalid"
  | "model_not_ready";

export interface InferenceResponseDTO {
  prediction_status: PredictionStatus;
  predicted_class: string | null;
  confidence: number | null;
  top_predictions: PredictionItemDTO[];
  image_quality: QualityResultDTO;
  model_version: string;
  inference_time_ms: number;
  crops_supported: string[];
}

/** Build a browser-facing gateway URL for the AI service. */
export function browserGatewayUrl(path: string): string {
  return `${path}?XTransformPort=${AI_PORT}`;
}

/** Server-side URL (Next.js API route → Python service). */
function serviceUrl(path: string): string {
  return `${AI_BASE}${path}`;
}

/** Check whether the Python inference service is alive. */
export async function checkAiHealth(): Promise<{
  ok: boolean;
  modelReady: boolean;
  modelVersion: string | null;
}> {
  try {
    const res = await fetch(serviceUrl("/health"), {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return { ok: false, modelReady: false, modelVersion: null };
    const data = await res.json();
    return {
      ok: true,
      modelReady: Boolean(data.model_ready),
      modelVersion: data.model_version ?? null,
    };
  } catch {
    return { ok: false, modelReady: false, modelVersion: null };
  }
}

/**
 * Run inference on the Python service.
 * Returns `null` if the service itself is unreachable — the API route
 * will then degrade to a `service_unavailable` prediction status, but
 * image quality checks performed by the route still work.
 *
 * NOTE: This is intended to be called from a Next.js server context
 * (route handler / server action). The `image` Blob is created from
 * the uploaded File on the server.
 */
export async function runInference(image: Blob): Promise<InferenceResponseDTO | null> {
  const form = new FormData();
  form.append("file", image, "scan.jpg");
  try {
    const res = await fetch(serviceUrl("/analyze"), {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      console.warn(`[ai-client] /analyze returned ${res.status}`);
      return null;
    }
    return (await res.json()) as InferenceResponseDTO;
  } catch (err) {
    console.warn("[ai-client] /analyze fetch failed:", err);
    return null;
  }
}
