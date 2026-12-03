/**
 * GET /api/v1/scans/{scanId}
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";
import { assessWeather } from "@/lib/weather";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ scanId: string }> },
) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { scanId } = await params;
  const scan = await db.scan.findFirst({
    where: { id: scanId, userId: user.id },
    include: { advisory: true, field: true },
  });
  if (!scan) return errorResponse("Scan not found.", 404, "not_found");

  const topPredictions = scan.topPredictions ? JSON.parse(scan.topPredictions) : [];
  const qualityMetrics = scan.qualityMetrics ? JSON.parse(scan.qualityMetrics) : null;
  const weatherContext = scan.weatherContext ? JSON.parse(scan.weatherContext) : null;
  const weatherAssessment = weatherContext
    ? assessWeather(weatherContext, scan.cropType)
    : null;

  const advisory = scan.advisory
    ? {
        ...scan.advisory,
        sourceReferences: scan.advisory.sourceReferences
          ? JSON.parse(scan.advisory.sourceReferences)
          : [],
        preventiveMeasures: scan.advisory.preventiveMeasures
          ? JSON.parse(scan.advisory.preventiveMeasures)
          : null,
      }
    : null;

  return okResponse({
    scan: {
      ...scan,
      topPredictions,
      qualityMetrics,
      weatherContext,
      advisory,
    },
    weather: weatherContext
      ? { snapshot: weatherContext, assessment: weatherAssessment }
      : null,
  });
}
