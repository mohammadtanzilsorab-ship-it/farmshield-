/**
 * POST /api/v1/feedback
 * Body: { category, message, scanId? }
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";

const VALID_CATEGORIES = ["bug", "suggestion", "incorrect_prediction", "other"];

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = await req.json().catch(() => ({}));
  const category = (body as { category?: string }).category;
  const message = ((body as { message?: string }).message || "").trim();
  const scanId = (body as { scanId?: string }).scanId;

  if (!category || !VALID_CATEGORIES.includes(category))
    return errorResponse(
      `category must be one of: ${VALID_CATEGORIES.join(", ")}.`,
      400,
      "invalid_category",
    );
  if (!message || message.length > 2000)
    return errorResponse("message is required (max 2000 chars).", 400, "invalid_message");
  if (scanId) {
    const scan = await db.scan.findFirst({ where: { id: scanId, userId: user.id } });
    if (!scan) return errorResponse("Scan not found.", 404, "not_found");
  }

  const feedback = await db.feedback.create({
    data: { userId: user.id, scanId: scanId || null, category, message },
  });
  return okResponse({ feedback }, 201);
}
