/**
 * Scans API:
 *   POST /api/v1/scans                  — upload image, run inference,
 *                                         save scan + advisory
 *   GET  /api/v1/scans                  — list current user's scans
 *
 * Single-scan GET lives in [scanId]/route.ts.
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";
import { runInference, type InferenceResponseDTO } from "@/lib/ai-client";
import {
  KNOWLEDGE_BASE,
  UNCERTAIN_ADVISORY,
  MODEL_NOT_READY_ADVISORY,
  type KnowledgeEntry,
} from "@/lib/knowledge-base";
import { fetchWeather, assessWeather, type WeatherSnapshot } from "@/lib/weather";
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const PUBLIC_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

function safeFilename(name: string): string {
  const ext = path.extname(name).toLowerCase();
  const allowedExt = [".jpg", ".jpeg", ".png", ".webp"];
  if (!allowedExt.includes(ext)) return ".jpg";
  return `${randomUUID()}${ext}`;
}

async function persistUpload(file: File): Promise<{
  imagePath: string;
  thumbnailPath: string;
}> {
  const filename = safeFilename(file.name);
  await mkdir(UPLOAD_DIR, { recursive: true });
  await mkdir(PUBLIC_UPLOAD_DIR, { recursive: true });
  const absPath = path.join(UPLOAD_DIR, filename);
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(absPath, buf);
  // Public copy so the browser can render it. In a production setup we
  // would generate a thumbnail with sharp; here we just copy the file.
  const publicPath = path.join(PUBLIC_UPLOAD_DIR, filename);
  await writeFile(publicPath, buf);
  return {
    imagePath: `/uploads/${filename}`,
    thumbnailPath: `/uploads/${filename}`,
  };
}

interface AdvisoryDraft {
  advisoryStatus: "info" | "warning" | "watch" | "expert" | "unsupported";
  recommendation: string;
  preventiveMeasures: string | null;
  sourceReferences: string;
}

function buildAdvisory(
  inference: InferenceResponseDTO | null,
): AdvisoryDraft {
  // 1. Service unreachable
  if (!inference) {
    return {
      advisoryStatus: "expert",
      recommendation:
        "The AI inference service could not be reached. Please retry in a few moments. If the issue persists, contact your nearest Krishi Vigyan Kendra (KVK) for visual inspection.",
      preventiveMeasures: null,
      sourceReferences: JSON.stringify([
        { title: "Krishi Vigyan Kendra — Extension Publications", publisher: "ICAR-ATARI", url: "https://kvk.icar.gov.in" },
      ]),
    };
  }

  const status = inference.prediction_status;
  const sourcesFor = (entry: KnowledgeEntry) =>
    JSON.stringify(entry.sources);

  // 2. Model not trained
  if (status === "model_not_ready") {
    const entry = MODEL_NOT_READY_ADVISORY;
    return {
      advisoryStatus: "expert",
      recommendation: entry.displayName + ". " + entry.possibleSymptoms.join(" "),
      preventiveMeasures: JSON.stringify(entry.preventiveMeasures),
      sourceReferences: sourcesFor(entry as KnowledgeEntry),
    };
  }

  // 3. Invalid image
  if (status === "invalid") {
    return {
      advisoryStatus: "info",
      recommendation:
        "The uploaded image could not be analysed. " +
        inference.image_quality.message +
        " Please capture a new image following the guidance and try again.",
      preventiveMeasures: null,
      sourceReferences: JSON.stringify([]),
    };
  }

  // 4. Uncertain / unsupported
  if (status === "uncertain" || status === "unsupported") {
    const entry = UNCERTAIN_ADVISORY;
    return {
      advisoryStatus: "expert",
      recommendation:
        entry.displayName + ". " + entry.possibleSymptoms.join(" "),
      preventiveMeasures: JSON.stringify(entry.preventiveMeasures),
      sourceReferences: sourcesFor(entry as KnowledgeEntry),
    };
  }

  // 5. Supported prediction
  const entry = inference.predicted_class
    ? KNOWLEDGE_BASE[inference.predicted_class]
    : null;
  if (!entry) {
    // Class is supported by the model but not in our knowledge base
    return {
      advisoryStatus: "expert",
      recommendation:
        "The model returned a class (" +
        inference.predicted_class +
        ") that has no curated advisory in this build. Please consult your nearest Krishi Vigyan Kendra for guidance.",
      preventiveMeasures: null,
      sourceReferences: JSON.stringify([
        { title: "Krishi Vigyan Kendra — Extension Publications", publisher: "ICAR-ATARI", url: "https://kvk.icar.gov.in" },
      ]),
    };
  }

  const advisoryStatus: AdvisoryDraft["advisoryStatus"] = entry.isHealthy
    ? "info"
    : entry.expertConsultationRecommended
      ? "expert"
      : "watch";

  const rec = [
    entry.displayName + ".",
    entry.pathogen ? "Causal agent: " + entry.pathogen + "." : "",
    "Possible symptoms: " + entry.possibleSymptoms.join(" "),
    "Recommended inspection: " + entry.suggestedInspection.join(" "),
  ]
    .filter(Boolean)
    .join(" ");

  return {
    advisoryStatus,
    recommendation: rec,
    preventiveMeasures: JSON.stringify(entry.preventiveMeasures),
    sourceReferences: sourcesFor(entry),
  };
}

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const scans = await db.scan.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { advisory: true, field: true },
  });
  return okResponse({ scans });
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (!user) return response;

  const form = await req.formData();
  const file = form.get("file");
  const fieldId = (form.get("fieldId") as string | null) || "";
  const cropType = (form.get("cropType") as string | null) || "";

  if (!file || !(file instanceof File))
    return errorResponse("file is required.", 400, "missing_file");
  if (file.size === 0)
    return errorResponse("file is empty.", 400, "empty_file");
  if (file.size > MAX_BYTES)
    return errorResponse("file is too large (max 8 MB).", 400, "file_too_large");
  if (!fieldId)
    return errorResponse("fieldId is required.", 400, "missing_field");

  // Verify field belongs to user
  const field = await db.field.findFirst({
    where: { id: fieldId, userId: user.id },
  });
  if (!field) return errorResponse("Field not found.", 404, "field_not_found");

  const cropForScan = field.cropType || cropType;

  // 1. Persist upload (independent of inference)
  let imagePath = "";
  let thumbnailPath: string | null = null;
  try {
    const paths = await persistUpload(file);
    imagePath = paths.imagePath;
    thumbnailPath = paths.thumbnailPath;
  } catch (err) {
    console.error("[scans] persistUpload failed", err);
    return errorResponse("Failed to save uploaded image.", 500, "upload_failed");
  }

  // 2. Run inference (may return null if service is unreachable)
  const inference = await runInference(file);

  // 3. Weather context (best-effort, never blocks scan)
  let weatherSnapshot: WeatherSnapshot | null = null;
  if (field.latitude && field.longitude) {
    weatherSnapshot = await fetchWeather(field.latitude, field.longitude);
  }

  // 4. Save scan row
  const predictionStatus = inference?.prediction_status ?? "service_unavailable";
  const scan = await db.scan.create({
    data: {
      fieldId: field.id,
      userId: user.id,
      imagePath,
      thumbnailPath,
      cropType: cropForScan,
      predictedClass: inference?.predicted_class ?? null,
      confidence: inference?.confidence ?? null,
      predictionStatus,
      imageQualityStatus: inference?.image_quality.status ?? "unknown",
      qualityMetrics: inference ? JSON.stringify(inference.image_quality) : null,
      topPredictions: inference ? JSON.stringify(inference.top_predictions) : null,
      modelVersion: inference?.model_version ?? null,
      inferenceTimeMs: inference?.inference_time_ms ?? null,
      weatherContext: weatherSnapshot ? JSON.stringify(weatherSnapshot) : null,
    },
  });

  // 5. Build + persist advisory
  const advisoryDraft = buildAdvisory(inference);
  const advisory = await db.advisory.create({
    data: {
      scanId: scan.id,
      advisoryStatus: advisoryDraft.advisoryStatus,
      recommendation: advisoryDraft.recommendation,
      preventiveMeasures: advisoryDraft.preventiveMeasures,
      sourceReferences: advisoryDraft.sourceReferences,
    },
  });

  // 6. Weather assessment for the response
  const weatherAssessment =
    weatherSnapshot != null ? assessWeather(weatherSnapshot, cropForScan) : null;

  return okResponse(
    {
      scan: {
        ...scan,
        topPredictions: scan.topPredictions ? JSON.parse(scan.topPredictions) : [],
        qualityMetrics: scan.qualityMetrics ? JSON.parse(scan.qualityMetrics) : null,
        weatherContext: scan.weatherContext ? JSON.parse(scan.weatherContext) : null,
      },
      advisory: advisory
        ? {
            ...advisory,
            sourceReferences: advisory.sourceReferences
              ? JSON.parse(advisory.sourceReferences)
              : [],
            preventiveMeasures: advisory.preventiveMeasures
              ? JSON.parse(advisory.preventiveMeasures)
              : null,
          }
        : null,
      weather: weatherSnapshot
        ? {
            snapshot: weatherSnapshot,
            assessment: weatherAssessment,
          }
        : null,
      inferenceServiceReachable: inference != null,
    },
    201,
  );
}
