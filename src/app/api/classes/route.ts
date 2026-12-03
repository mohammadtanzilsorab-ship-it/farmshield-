/**
 * GET /api/v1/classes
 * Returns the full class list and supported crops. The class list is
 * derived from the curated knowledge base (which mirrors the trained
 * model's output mapping).
 */
import { NextResponse } from "next/server";
import { KNOWLEDGE_BASE, listSupportedCrops } from "@/lib/knowledge-base";

export async function GET() {
  const entries = Object.values(KNOWLEDGE_BASE).map((e) => ({
    className: e.className,
    crop: e.crop,
    condition: e.condition,
    displayName: e.displayName,
    isHealthy: e.isHealthy,
  }));
  return NextResponse.json({
    classes: entries,
    crops: listSupportedCrops(),
  });
}
