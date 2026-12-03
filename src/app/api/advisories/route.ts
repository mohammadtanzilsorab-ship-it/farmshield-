/**
 * POST /api/v1/advisories
 * Body: { scanId }
 *
 * Returns the advisory stored for a given scan, plus the curated
 * knowledge-base entry for the predicted class (when available).
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";
import { KNOWLEDGE_BASE, UNCERTAIN_ADVISORY, MODEL_NOT_READY_ADVISORY } from "@/lib/knowledge-base";

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = await req.json().catch(() => ({}));
  const scanId = (body as { scanId?: string }).scanId;
  if (!scanId)
    return errorResponse("scanId is required.", 400, "missing_scan_id");

  const scan = await db.scan.findFirst({
    where: { id: scanId, userId: user.id },
    include: { advisory: true, field: true },
  });
  if (!scan) return errorResponse("Scan not found.", 404, "not_found");

  let knowledgeEntry: object | null = null;
  if (scan.predictedClass && KNOWLEDGE_BASE[scan.predictedClass]) {
    knowledgeEntry = KNOWLEDGE_BASE[scan.predictedClass];
  } else if (scan.predictionStatus === "model_not_ready") {
    knowledgeEntry = MODEL_NOT_READY_ADVISORY;
  } else if (scan.predictionStatus === "uncertain" || scan.predictionStatus === "unsupported") {
    knowledgeEntry = UNCERTAIN_ADVISORY;
  }

  const advisory = scan.advisory;
  if (!advisory) {
    return okResponse({
      advisory: null,
      knowledgeEntry,
      scan: { id: scan.id, predictedClass: scan.predictedClass, predictionStatus: scan.predictionStatus },
    });
  }

  return okResponse({
    advisory: {
      ...advisory,
      sourceReferences: JSON.parse(advisory.sourceReferences),
      preventiveMeasures: advisory.preventiveMeasures ? JSON.parse(advisory.preventiveMeasures) : null,
    },
    knowledgeEntry,
    scan: { id: scan.id, predictedClass: scan.predictedClass, predictionStatus: scan.predictionStatus },
  });
}
