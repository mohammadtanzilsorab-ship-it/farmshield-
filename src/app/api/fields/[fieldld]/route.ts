/**
 * Field detail API:
 *   GET    /api/v1/fields/{fieldId}
 *   PATCH  /api/v1/fields/{fieldId}
 *   DELETE /api/v1/fields/{fieldId}
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";

const VALID_STAGES = [
  "Seedling",
  "Vegetative",
  "Flowering",
  "Fruiting",
  "Maturity",
  "Post-harvest",
];

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ fieldId: string }> },
) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { fieldId } = await params;
  const field = await db.field.findFirst({
    where: { id: fieldId, userId: user.id },
  });
  if (!field) return errorResponse("Field not found.", 404, "not_found");
  const scanCount = await db.scan.count({ where: { fieldId: field.id } });
  return okResponse({ field: { ...field, scanCount } });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ fieldId: string }> },
) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { fieldId } = await params;
  const field = await db.field.findFirst({
    where: { id: fieldId, userId: user.id },
  });
  if (!field) return errorResponse("Field not found.", 404, "not_found");

  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (typeof body.fieldName === "string" && body.fieldName.trim())
    data.fieldName = body.fieldName.trim().slice(0, 100);
  if (typeof body.growthStage === "string" && VALID_STAGES.includes(body.growthStage))
    data.growthStage = body.growthStage;
  if (typeof body.location === "string") data.location = body.location.trim() || null;
  if (typeof body.notes === "string") data.notes = body.notes.trim() || null;
  if (typeof body.latitude === "number" && typeof body.longitude === "number") {
    if (body.latitude < -90 || body.latitude > 90 || body.longitude < -180 || body.longitude > 180)
      return errorResponse("Latitude/longitude out of range.", 400, "invalid_location");
    data.latitude = body.latitude;
    data.longitude = body.longitude;
  }

  const updated = await db.field.update({ where: { id: field.id }, data });
  return okResponse({ field: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ fieldId: string }> },
) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { fieldId } = await params;
  const field = await db.field.findFirst({
    where: { id: fieldId, userId: user.id },
  });
  if (!field) return errorResponse("Field not found.", 404, "not_found");
  await db.field.delete({ where: { id: field.id } });
  return okResponse({ deleted: true });
}
