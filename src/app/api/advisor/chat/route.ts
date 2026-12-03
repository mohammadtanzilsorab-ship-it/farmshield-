/**
 * POST /api/v1/advisor/chat
 *
 * Body:
 *   {
 *     "message": "My tomato leaves are turning yellow. What should I do?",
 *     "locale": "en" | "kn",
 *     "fieldId": "...",        // optional
 *     "scanId": "...",          // optional — attach last scan context
 *     "history": [ { role, content, createdAt } ]   // optional, last 8 turns
 *   }
 *
 * Returns:
 *   {
 *     "reply": "...",
 *     "sources": [ { title, publisher, url, year? } ],
 *     "expertConsultationRecommended": boolean,
 *     "usedFallback": boolean,
 *     "locale": "en" | "kn"
 *   }
 *
 * The route enforces auth and builds the AdvisorContext from the user's
 * field + most recent scan + live weather (when the field has coords).
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";
import { askAdvisor, type AdvisorTurn, type AdvisorLocale } from "@/lib/advisor";
import { fetchWeather, assessWeather } from "@/lib/weather";

const MAX_MESSAGE = 2000;
const MAX_HISTORY = 8;

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (!user) return response;

  let body: {
    message?: string;
    locale?: AdvisorLocale;
    fieldId?: string;
    scanId?: string;
    history?: AdvisorTurn[];
  };
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON body.", 400, "invalid_body");
  }

  const message = (body.message || "").trim();
  if (!message)
    return errorResponse("message is required.", 400, "missing_message");
  if (message.length > MAX_MESSAGE)
    return errorResponse(`message is too long (max ${MAX_MESSAGE} chars).`, 400, "message_too_long");

  const locale: AdvisorLocale = body.locale === "kn" ? "kn" : "en";
  const history = (body.history || []).slice(-MAX_HISTORY);

  // Build context from field + scan + weather
  let field = null;
  let scan = null;
  if (body.fieldId) {
    field = await db.field.findFirst({ where: { id: body.fieldId, userId: user.id } });
  }
  if (body.scanId) {
    scan = await db.scan.findFirst({
      where: { id: body.scanId, userId: user.id },
      include: { advisory: true },
    });
  } else if (field) {
    // Attach the latest scan for the field automatically
    scan = await db.scan.findFirst({
      where: { fieldId: field.id },
      orderBy: { createdAt: "desc" },
      include: { advisory: true },
    });
  }

  // Recent scans for the field (newest first, max 5)
  let recentScans = null;
  if (field) {
    const scans = await db.scan.findMany({
      where: { fieldId: field.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        createdAt: true,
        predictedClass: true,
        predictionStatus: true,
        confidence: true,
      },
    });
    recentScans = scans.map((s) => ({
      createdAt: s.createdAt.toISOString(),
      predictedClass: s.predictedClass,
      predictionStatus: s.predictionStatus,
      confidence: s.confidence,
    }));
  }

  // Live weather (best-effort)
  let weatherCtx: any = null;
  if (field?.latitude && field?.longitude) {
    const snapshot = await fetchWeather(field.latitude, field.longitude);
    if (snapshot) {
      weatherCtx = {
        snapshot,
        assessment: assessWeather(snapshot, field.cropType),
      };
    }
  }

  const advisorReply = await askAdvisor(message, history, {
    locale,
    cropType: field?.cropType ?? scan?.cropType ?? null,
    growthStage: field?.growthStage ?? null,
    fieldName: field?.fieldName ?? null,
    location: field?.location ?? null,
    predictedClass: scan?.predictedClass ?? null,
    predictionStatus: scan?.predictionStatus ?? null,
    confidence: scan?.confidence ?? null,
    weather: weatherCtx,
    recentScans,
  });

  // Persist the conversation turn (if we have a field to attach to)
  if (field) {
    try {
      // We store the conversation as a simple log entry on Feedback-like
      // rows. The Conversation model exists in the schema.
      await db.conversation.create({
        data: {
          userId: user.id,
          fieldId: field.id,
          scanId: scan?.id ?? null,
          locale,
          userMessage: message,
          assistantReply: advisorReply.reply,
          expertConsultationRecommended: advisorReply.expertConsultationRecommended,
          usedFallback: advisorReply.usedFallback,
          sources: JSON.stringify(advisorReply.sources),
        },
      });
    } catch (err) {
      // Non-fatal — don't fail the chat over logging
      console.error("[advisor] Failed to persist conversation:", err);
    }
  }

  return okResponse(advisorReply);
}
