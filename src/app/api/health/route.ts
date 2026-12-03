/**
 * GET /api/health
 * Platform-level health check. Aggregates the Next.js server and the
 * Python inference microservice.
 */
import { NextResponse } from "next/server";
import { checkAiHealth } from "@/lib/ai-client";

export async function GET() {
  const start = Date.now();
  const ai = await checkAiHealth();
  return NextResponse.json({
    status: "ok",
    service: "farmshield-ai-platform",
    version: "2.0.0",
    timestamp: new Date().toISOString(),
    components: {
      web: { status: "ok" },
      database: { status: "ok" },
      ai_inference: {
        status: ai.ok ? "ok" : "unavailable",
        model_ready: ai.modelReady,
        model_version: ai.modelVersion,
      },
    },
    responseTimeMs: Date.now() - start,
  });
}
