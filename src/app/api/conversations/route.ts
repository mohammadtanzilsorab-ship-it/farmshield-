/**
 * GET /api/v1/conversations?fieldId=...
 * Returns recent conversation turns for the current user.
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { okResponse, requireUser } from "@/lib/api";

export async function GET(req: NextRequest) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const url = new URL(req.url);
  const fieldId = url.searchParams.get("fieldId");
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "30", 10), 100);

  const where: any = { userId: user.id };
  if (fieldId) where.fieldId = fieldId;

  const rows = await db.conversation.findMany({
    where,
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  // Group consecutive user/assistant turns into pairs for the UI
  const conversations = rows.map((r) => ({
    id: r.id,
    fieldId: r.fieldId,
    scanId: r.scanId,
    locale: r.locale,
    userMessage: r.userMessage,
    assistantReply: r.assistantReply,
    expertConsultationRecommended: r.expertConsultationRecommended,
    usedFallback: r.usedFallback,
    sources: r.sources ? JSON.parse(r.sources) : [],
    createdAt: r.createdAt.toISOString(),
  }));

  return okResponse({ conversations });
}
