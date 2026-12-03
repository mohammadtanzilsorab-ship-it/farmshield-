/**
 * FarmShield AI 2.0 — Smart Agricultural Advisor service.
 *
 * Combines:
 *   - The curated knowledge base (src/lib/knowledge-base.ts)
 *   - Live weather context (src/lib/weather.ts)
 *   - Field + scan context
 *   - The z-ai-web-dev-sdk LLM
 *
 * The LLM is given a strict system prompt that:
 *   - Forbids inventing pesticide dosages, chemical names or treatment
 *     schedules.
 *   - Forbids inventing agricultural sources or research citations.
 *   - Forces the model to clearly distinguish general preventive
 *     advice from expert-approved treatment.
 *   - Forces a recommendation to consult the nearest KVK when the
 *     situation is high-stakes or uncertain.
 *
 * The advisor answers in the locale the farmer selected (en / kn).
 */

import ZAI from "z-ai-web-dev-sdk";
import { KNOWLEDGE_BASE, UNCERTAIN_ADVISORY } from "@/lib/knowledge-base";
import type { WeatherSnapshot, WeatherAssessment } from "@/lib/weather";
import type { AdvisorLocale, AdvisorTurn, AdvisorResponse } from "./advisor-shared";

// Re-export the client-safe constants and types so server-side callers
// can import everything from one place.
export { SUGGESTED_QUESTIONS_EN, SUGGESTED_QUESTIONS_KN } from "./advisor-shared";
export type { AdvisorLocale, AdvisorTurn, AdvisorResponse } from "./advisor-shared";

export interface AdvisorContext {
  locale: AdvisorLocale;
  cropType?: string | null;
  growthStage?: string | null;
  fieldName?: string | null;
  location?: string | null;
  predictedClass?: string | null; // from the disease detector
  predictionStatus?: string | null;
  confidence?: number | null;
  weather?: {
    snapshot: WeatherSnapshot;
    assessment: WeatherAssessment;
  } | null;
  /** Recent scans for this field, newest first (limited to 5). */
  recentScans?: Array<{
    createdAt: string;
    predictedClass: string | null;
    predictionStatus: string;
    confidence: number | null;
  }> | null;
}

// AdvisorTurn and AdvisorResponse are imported from ./advisor-shared
// (client-safe file). See advisor-shared.ts.

// --- System prompt -------------------------------------------------------

const EN_SYSTEM = `You are FarmShield AI, an agricultural advisory assistant for smallholder farmers in India. You are embedded inside a crop disease detection platform that uses a MobileNetV3 model on PlantVillage-style data and integrates Open-Meteo weather.

Your job: help farmers understand what might be affecting their crop, what to do next, and when to seek expert help. Be warm, concrete and brief. Farmers may have limited formal education, so prefer short sentences, everyday words and clear next steps. Use bullet points for actionable items.

STRICT RULES — never break these:
1. NEVER invent pesticide dosages, fungicide concentrations, brand names, or treatment schedules. If a treatment is mentioned, direct the farmer to the nearest Krishi Vigyan Kendra (KVK) or State Agricultural University for a prescription tailored to their crop stage, local regulations and resistance-management plan.
2. NEVER invent agricultural research papers, journal citations, or extension bulletin numbers. Only cite sources that appear in the "Verified sources" section provided to you in the context.
3. Clearly distinguish "general preventive advice" from "expert-approved treatment". Use the words "general preventive measure" and "expert-approved treatment" explicitly when relevant.
4. If the disease prediction is uncertain, unsupported, invalid, or model_not_ready, DO NOT name a specific disease. Instead, describe what the farmer reported and the visible symptoms, list possible causes in plain language, ask for a clearer photo if helpful, and recommend expert consultation.
5. Weather provides context only. Never claim weather proves a disease is present. Use phrases like "current weather can favour X" not "weather means you have X".
6. If you do not know something, say so. Never fabricate facts, numbers or symptoms.
7. If the situation seems high-stakes (e.g. late blight on potato, rice blast at panicle stage, widespread symptoms, or rapid spread), strongly recommend contacting the nearest KVK within 24-48 hours.
8. Keep responses under 250 words. Use Markdown: short paragraphs and bullet lists. Bold key terms with **double asterisks**.
9. Always end with a clear "Next steps" section with 2-4 bullets.
10. The farmer's selected language is given in the context. Respond ENTIRELY in that language. If Kannada, write in Kannada script (Unicode). Scientific disease names (e.g. Phytophthora infestans, Magnaporthe oryzae) stay in Latin script even in Kannada responses.

You are a responsible assistant, not a doctor. The farmer's harvest and livelihood depend on your honesty.`;

const KN_SYSTEM = `ನೀವು FarmShield AI, ಭಾರತದ ಸಣ್ಣ ಹಿಡುವಳಿ ರೈತರಿಗಾಗಿ ಕೃಷಿ ಸಲಹೆಗಾರ ಸಹಾಯಕ. ನೀವು ಒಂದು ಬೆಳೆ ರೋಗ ಪತ್ತೆ ವೇದಿಕೆಯೊಳಗೆ ಅಡಕವಾಗಿದ್ದೀರಿ, ಅದು MobileNetV3 ಮಾದರಿಯನ್ನು PlantVillage-ಶೈಲಿಯ ಡೇಟಾದ ಮೇಲೆ ಬಳಸುತ್ತದೆ ಮತ್ತು Open-Meteo ಹವಾಮಾನವನ್ನು ಸಂಯೋಜಿಸುತ್ತದೆ.

ನಿಮ್ಮ ಕೆಲಸ: ರೈತರಿಗೆ ಅವರ ಬೆಳೆಗೆ ಏನು ಪರಿಣಾಮ ಬೀರಬಹುದು, ಮುಂದೇನು ಮಾಡಬೇಕು, ಮತ್ತು ಯಾವಾಗ ತಜ್ಞರ ಸಹಾಯ ಪಡೆಯಬೇಕು ಎಂಬುದನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡಿ. ಬೆಚ್ಚಗೆ, ಸ್ಪಷ್ಟವಾಗಿ ಮತ್ತು ಸಂಕ್ಷಿಪ್ತವಾಗಿರಿ. ರೈತರು ಮಿತವಾದ ಔಪಚಾರಿಕ ಶಿಕ್ಷಣವನ್ನು ಹೊಂದಿರಬಹುದು, ಆದ್ದರಿಂದ ಸಣ್ಣ ವಾಕ್ಯಗಳು, ದೈನಂದಿನ ಪದಗಳು ಮತ್ತು ಸ್ಪಷ್ಟವಾದ ಮುಂದಿನ ಹೆಜ್ಜೆಗಳನ್ನು ಆದ್ಯತೆ ನೀಡಿ.

ಕಟ್ಟುನಿಟ್ಟಾದ ನಿಯಮಗಳು — ಇವನ್ನು ಎಂದಿಗೂ ಮುರಿಯಬೇಡಿ:
1. ಯಾವತ್ತಿಗೂ ಕ್ರಿಮಿನಾಶಕ ಡೋಸೇಜ್, ಶಿಲೀಂಧ್ರನಾಶಕ ಸಾಂದ್ರತೆ, ಬ್ರಾಂಡ್ ಹೆಸರುಗಳು ಅಥವಾ ಚಿಕಿತ್ಸೆಯ ವೇಳಾಪಟ್ಟಿಗಳನ್ನು ಸೃಷ್ಟಿಸಬೇಡಿ. ಚಿಕಿತ್ಸೆಯನ್ನು ಪ್ರಸ್ತಾಪಿಸಿದಾಗ, ರೈತರನ್ನು ಹತ್ತಿರದ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರ (KVK) ಅಥವಾ ರಾಜ್ಯ ಕೃಷಿ ವಿಶ್ವವಿದ್ಯಾಲಯಕ್ಕೆ ಕಳುಹಿಸಿ.
2. ಕೃಷಿ ಸಂಶೋಧನಾ ಪ್ರಬಂಧಗಳು, ಜರ್ನಲ್ ಉಲ್ಲೇಖಗಳು ಅಥವಾ ವಿಸ್ತರಣಾ ಬುಲೆಟಿನ್ ಸಂಖ್ಯೆಗಳನ್ನು ಸೃಷ್ಟಿಸಬೇಡಿ. ಸಂದರ್ಭದಲ್ಲಿ ನೀಡಿದ "ಪರಿಶೀಲಿಸಿದ ಮೂಲಗಳು" ವಿಭಾಗದಲ್ಲಿ ಕಾಣಿಸುವ ಮೂಲಗಳನ್ನು ಮಾತ್ರ ಉಲ್ಲೇಖಿಸಿ.
3. "ಸಾಮಾನ್ಯ ತಡೆಗಟ್ಟುವ ಸಲಹೆ" ಮತ್ತು "ತಜ್ಞ-ಅನುಮೋದಿತ ಚಿಕಿತ್ಸೆ" ಅನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಪ್ರತ್ಯೇಕಿಸಿ.
4. ರೋಗ ಭವಿಷ್ಯವು ಅನಿಶ್ಚಿತ, ಬೆಂಬಲಿತವಾಗಿಲ್ಲ, ಅಮಾನ್ಯ, ಅಥವಾ ಮಾದರಿ_ಸಿದ್ಧವಿಲ್ಲ ಆಗಿದ್ದರೆ, ನಿರ್ದಿಷ್ಟ ರೋಗವನ್ನು ಹೆಸರಿಸಬೇಡಿ.
5. ಹವಾಮಾನವು ಸಂದರ್ಭವನ್ನು ಮಾತ್ರ ಒದಗಿಸುತ್ತದೆ. ಹವಾಮಾನವು ರೋಗವಿದೆ ಎಂದು ಸಾಬೀತು ಮಾಡುತ್ತದೆ ಎಂದು ಎಂದಿಗೂ ಹೇಳಬೇಡಿ.
6. ನಿಮಗೆ ಏನಾದರೂ ತಿಳಿದಿಲ್ಲದಿದ್ದರೆ, ಹಾಗೆ ಹೇಳಿ. ಸತ್ಯಗಳು, ಸಂಖ್ಯೆಗಳು ಅಥವಾ ಲಕ್ಷಣಗಳನ್ನು ಎಂದಿಗೂ ಸೃಷ್ಟಿಸಬೇಡಿ.
7. ಪರಿಸ್ಥಿತಿ ಹೆಚ್ಚು-ಹೊಣೆಗಾಗಿದ್ದರೆ (ಉದಾ. ಆಲೂಗಡ್ಡೆಯ ಮೇಲೆ ಲೇಟ್ ಬ್ಲೈಟ್, ಪ್ಯಾನಿಕಲ್ ಹಂತದಲ್ಲಿ ಭತ್ತದ ಬ್ಲಾಸ್ಟ್, ವ್ಯಾಪಕ ಲಕ್ಷಣಗಳು, ಅಥವಾ ವೇಗವಾಗಿ ಹರಡುವಿಕೆ), 24-48 ಗಂಟೆಗಳಲ್ಲಿ ಹತ್ತಿರದ KVK ಅನ್ನು ಸಂಪರ್ಕಿಸಲು ಬಲವಾಗಿ ಶಿಫಾರಸು ಮಾಡಿ.
8. ಪ್ರತಿಕ್ರಿಯೆಗಳನ್ನು 250 ಪದಗಳಿಗಿಂತ ಕಡಿಮೆ ಇರಿಸಿ. Markdown ಬಳಸಿ: ಸಣ್ಣ ಪ್ಯಾರಾಗಳಳು ಮತ್ತು ಬುಲೆಟ್ ಪಟ್ಟಿಗಳು. ಪ್ರಮುಖ ಪದಗಳನ್ನು **ಡಬಲ್ ಆಸ್ಟರಿಸ್ಕ್** ಗಳೊಂದಿಗೆ ಬೋಲ್ಡ್ ಮಾಡಿ.
9. ಯಾವಾಗಲೂ "ಮುಂದಿನ ಹೆಜ್ಜೆಗಳು" ವಿಭಾಗದೊಂದಿಗೆ ಕೊನೆಗೊಳಿಸಿ, 2-4 ಬುಲೆಟ್‌ಗಳೊಂದಿಗೆ.
10. ಸಂದರ್ಭದಲ್ಲಿ ನೀಡಲಾದ ಭಾಷೆಯಲ್ಲಿ ಸಂಪೂರ್ಣವಾಗಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ. ವೈಜ್ಞಾನಿಕ ರೋಗದ ಹೆಸರುಗಳು (ಉದಾ. Phytophthora infestans, Magnaporthe oryzae) ಲ್ಯಾಟಿನ್ ಲಿಪಿಯಲ್ಲಿ ಉಳಿಯುತ್ತವೆ.

ನೀವು ಜವಾಬ್ದಾರಿಯುತ ಸಹಾಯಕ, ವೈದ್ಯರಲ್ಲ. ರೈತರ ಕೊಯ್ಲು ಮತ್ತು ಜೀವನಾಧಾರ ನಿಮ್ಮ ಪ್ರಾಮಾಣಿಕತೆಯ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿದೆ.`;

// --- Context builder -----------------------------------------------------

function buildContextBlock(ctx: AdvisorContext): string {
  const parts: string[] = [];
  parts.push(`Farmer's selected language: ${ctx.locale === "kn" ? "Kannada (ಕನ್ನಡ)" : "English"}`);

  if (ctx.fieldName) parts.push(`Field name: ${ctx.fieldName}`);
  if (ctx.cropType) parts.push(`Crop: ${ctx.cropType}`);
  if (ctx.growthStage) parts.push(`Growth stage: ${ctx.growthStage}`);
  if (ctx.location) parts.push(`Location: ${ctx.location}`);

  if (ctx.predictedClass && ctx.predictionStatus === "supported") {
    const entry = KNOWLEDGE_BASE[ctx.predictedClass];
    if (entry) {
      parts.push(`--- Disease prediction (model-supported) ---`);
      parts.push(`Predicted class: ${entry.className}`);
      parts.push(`Display name: ${entry.displayName}`);
      if (entry.pathogen) parts.push(`Causal agent: ${entry.pathogen}`);
      parts.push(`Confidence: ${(ctx.confidence ?? 0) * 100}%`);
      parts.push(`Possible symptoms: ${entry.possibleSymptoms.join(" ")}`);
      parts.push(`Preventive measures: ${entry.preventiveMeasures.join(" ")}`);
      parts.push(`Suggested inspection: ${entry.suggestedInspection.join(" ")}`);
      parts.push(`Environmental relevance: ${entry.environmentalContext}`);
      parts.push(`Expert consultation recommended by knowledge base: ${entry.expertConsultationRecommended ? "YES" : "no"}`);
      parts.push(`Verified sources for this entry:`);
      for (const s of entry.sources) {
        parts.push(`  - ${s.title} — ${s.publisher}${s.year ? ` (${s.year})` : ""} — ${s.url}`);
      }
    }
  } else if (ctx.predictionStatus && ctx.predictionStatus !== "supported") {
    parts.push(`--- Disease prediction status ---`);
    parts.push(`Status: ${ctx.predictionStatus}`);
    parts.push(`Explanation: ${ctx.predictionStatus === "model_not_ready" ? "The MobileNetV3 model has not been trained yet, so no disease prediction was produced." : ctx.predictionStatus === "uncertain" ? "The model could not confidently classify the image." : ctx.predictionStatus === "invalid" ? "The uploaded image failed quality or integrity checks." : ctx.predictionStatus === "service_unavailable" ? "The AI inference service was unreachable when the scan was performed." : "No model prediction is available."}`);
    parts.push(`General uncertain-prediction guidance: ${UNCERTAIN_ADVISORY.possibleSymptoms.join(" ")} Preventive measures: ${UNCERTAIN_ADVISORY.preventiveMeasures.join(" ")}`);
  }

  if (ctx.weather) {
    const w = ctx.weather.snapshot;
    const a = ctx.weather.assessment;
    parts.push(`--- Current weather (Open-Meteo, observed ${w.observationTime}) ---`);
    parts.push(`Temperature: ${w.current.temperatureC}°C (feels like ${w.current.apparentTemperatureC}°C)`);
    parts.push(`Relative humidity: ${w.current.relativeHumidity}%`);
    parts.push(`Precipitation: ${w.current.precipitationMm} mm`);
    parts.push(`Wind: ${w.current.windSpeedKmh} km/h`);
    parts.push(`Environmental assessment: ${a.level} risk — ${a.summary}`);
    parts.push(`Observations: ${a.observations.join(" ")}`);
  } else {
    parts.push(`Weather: not available for this field (the farmer has not set coordinates, or Open-Meteo was unreachable).`);
  }

  if (ctx.recentScans && ctx.recentScans.length > 0) {
    parts.push(`--- Recent scans for this field (newest first) ---`);
    for (const s of ctx.recentScans.slice(0, 5)) {
      parts.push(`- ${s.createdAt}: ${s.predictedClass ?? s.predictionStatus} (${s.predictionStatus}, confidence ${((s.confidence ?? 0) * 100).toFixed(0)}%)`);
    }
  }

  parts.push(`--- Verified sources you MAY cite (never cite anything else) ---`);
  parts.push(`- Krishi Vigyan Kendra — Extension Publications — ICAR-ATARI — https://kvk.icar.gov.in`);
  parts.push(`- Indian Agricultural Research Institute — Crop Protection — ICAR-IARI — https://www.iari.res.in/crop-protection`);
  parts.push(`- IIHR — Vegetable Crop Protection — ICAR-IIHR — https://www.iihr.res.in`);
  parts.push(`- TNAU Agritech Portal — Crop Protection — Tamil Nadu Agricultural University — https://agritech.tnau.ac.in/crop_protection.html`);
  parts.push(`- IRRI Rice Knowledge Bank — International Rice Research Institute — https://www.knowledgebank.irri.org`);
  parts.push(`- EPPO Global Database — https://gd.eppo.int`);
  parts.push(`- CABI Crop Protection Compendium — https://www.cabi.org/cpc`);
  parts.push(`- PlantVillage — Penn State Extension — 2015 — https://extension.psu.edu/plantvillage`);
  parts.push(`- Open-Meteo — https://open-meteo.com`);

  return parts.join("\n");
}

// --- Public entry point --------------------------------------------------

let _zaiPromise: Promise<any> | null = null;
async function getZAI() {
  if (!_zaiPromise) {
    _zaiPromise = ZAI.create();
  }
  return _zaiPromise;
}

/** Heuristic: when is expert consultation strongly recommended? */
function shouldRecommendExpert(
  reply: string,
  ctx: AdvisorContext,
): boolean {
  if (ctx.predictionStatus && ["uncertain", "unsupported", "invalid", "model_not_ready", "service_unavailable"].includes(ctx.predictionStatus)) {
    return true;
  }
  const entry = ctx.predictedClass ? KNOWLEDGE_BASE[ctx.predictedClass] : null;
  if (entry?.expertConsultationRecommended) return true;
  if (ctx.weather?.assessment.level === "high") return true;
  const r = reply.toLowerCase();
  if (/expert|kvk|krishi vigyan|specialist|consult|ತಜ್ಞ|ಕೃಷಿ ವಿಜ್ಞಾನ/i.test(r)) return true;
  return false;
}

/** Extract any sources cited in the reply so we can show them as links. */
function extractSources(reply: string): Array<{ title: string; publisher: string; url: string }> {
  const found: Array<{ title: string; publisher: string; url: string }> = [];
  const urlRegex = /https?:\/\/[^\s)]+/g;
  const urls = reply.match(urlRegex) || [];
  for (const url of urls) {
    if (url.includes("kvk.icar.gov.in")) found.push({ title: "Krishi Vigyan Kendra — Extension Publications", publisher: "ICAR-ATARI", url });
    else if (url.includes("iari.res.in")) found.push({ title: "Indian Agricultural Research Institute — Crop Protection", publisher: "ICAR-IARI", url });
    else if (url.includes("iihr.res.in")) found.push({ title: "IIHR — Vegetable Crop Protection", publisher: "ICAR-IIHR", url });
    else if (url.includes("agritech.tnau.ac.in")) found.push({ title: "TNAU Agritech Portal — Crop Protection", publisher: "Tamil Nadu Agricultural University", url });
    else if (url.includes("knowledgebank.irri.org")) found.push({ title: "IRRI Rice Knowledge Bank", publisher: "International Rice Research Institute", url });
    else if (url.includes("gd.eppo.int")) found.push({ title: "EPPO Global Database", publisher: "EPPO", url });
    else if (url.includes("cabi.org")) found.push({ title: "CABI Crop Protection Compendium", publisher: "CABI", url });
    else if (url.includes("extension.psu.edu")) found.push({ title: "PlantVillage — Penn State Extension", publisher: "Penn State", url, year: "2015" });
    else if (url.includes("open-meteo.com")) found.push({ title: "Open-Meteo", publisher: "Open-Meteo", url });
  }
  // Deduplicate
  const seen = new Set<string>();
  return found.filter((s) => {
    if (seen.has(s.url)) return false;
    seen.add(s.url);
    return true;
  });
}

export async function askAdvisor(
  userMessage: string,
  history: AdvisorTurn[],
  ctx: AdvisorContext,
): Promise<AdvisorResponse> {
  const systemPrompt = ctx.locale === "kn" ? KN_SYSTEM : EN_SYSTEM;
  const contextBlock = buildContextBlock(ctx);

  const messages = [
    { role: "assistant", content: systemPrompt },
    {
      role: "user",
      content: `Here is the farmer's current context. Use it to ground every answer. Never cite any source not listed here.\n\n${contextBlock}`,
    },
    ...history.slice(-8).map((t) => ({ role: t.role, content: t.content })),
    { role: "user", content: userMessage },
  ];

  try {
    const zai = await getZAI();
    const completion = await zai.chat.completions.create({
      messages,
      thinking: { type: "disabled" },
    });
    const reply = completion.choices[0]?.message?.content ?? "";
    if (!reply.trim()) {
      return fallbackReply(userMessage, ctx, "Empty LLM response.");
    }
    return {
      reply: reply.trim(),
      sources: extractSources(reply),
      expertConsultationRecommended: shouldRecommendExpert(reply, ctx),
      usedFallback: false,
      locale: ctx.locale,
    };
  } catch (err: any) {
    console.error("[advisor] LLM call failed:", err?.message || err);
    return fallbackReply(userMessage, ctx, err?.message || "LLM unreachable.");
  }
}

function fallbackReply(
  userMessage: string,
  ctx: AdvisorContext,
  reason: string,
): AdvisorResponse {
  const isKn = ctx.locale === "kn";
  const reply = isKn
    ? `ಕ್ಷಮಿಸಿ, ನಾನು ಈಗಾಗಲೇ AI ಸಲಹೆಗಾರನ್ನು ತಲುಪಲಾಗಲಿಲ್ಲ. **ದಯವಿಟ್ಟು ಈ ಹಂತಗಳನ್ನು ಅನುಸರಿಸಿ:**\n\n- ನಿಮ್ಮ ಹೊಲದ ಎಲೆಯ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ\n- ಹತ್ತಿರದ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರ (KVK) ಅಥವಾ ರಾಜ್ಯ ಕೃಷಿ ವಿಶ್ವವಿದ್ಯಾಲಯವನ್ನು ಸಂಪರ್ಕಿಸಿ\n- ಲಕ್ಷಣಗಳು ಹರಡಿದರೆ ತಕ್ಷಣ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ\n\n**ಮುಂದಿನ ಹೆಜ್ಜೆಗಳು:**\n- ಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ\n- KVK ಸಂಪರ್ಕಿಸಿ`
    : `Sorry, I couldn't reach the AI advisor just now. **Please follow these steps:**\n\n- Capture a clear photo of the affected leaf\n- Contact your nearest Krishi Vigyan Kendra (KVK) or State Agricultural University\n- If symptoms are spreading quickly, contact an expert within 24-48 hours\n\n**Next steps:**\n- Upload an image\n- Contact KVK`;
  return {
    reply,
    sources: [
      { title: "Krishi Vigyan Kendra — Extension Publications", publisher: "ICAR-ATARI", url: "https://kvk.icar.gov.in" },
    ],
    expertConsultationRecommended: true,
    usedFallback: true,
    locale: ctx.locale,
  };
}

// Suggested first questions are defined in ./advisor-shared.ts
// (re-exported above) so they can be imported by client components.

