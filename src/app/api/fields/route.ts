/**
 * Fields API:
 *   POST   /api/v1/fields             — create a field
 *   GET    /api/v1/fields             — list the user's fields
 *
 * Path-scoped operations live in [fieldId]/route.ts.
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";

const VALID_CROPS = ["Tomato", "Potato", "Corn", "Rice"];
const VALID_STAGES = [
  "Seedling",
  "Vegetative",
  "Flowering",
  "Fruiting",
  "Maturity",
  "Post-harvest",
];

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const fields = await db.field.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  // Augment with scan count
  const withCounts = await Promise.all(
    fields.map(async (f) => {
      const scanCount = await db.scan.count({ where: { fieldId: f.id } });
      const lastScan = await db.scan.findFirst({
        where: { fieldId: f.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          predictedClass: true,
          predictionStatus: true,
          confidence: true,
        },
      });
      return { ...f, scanCount, lastScan };
    }),
  );
  return okResponse({ fields: withCounts });
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (!user) return response;

  let body: {
    fieldName?: string;
    cropType?: string;
    plantingDate?: string;
    growthStage?: string;
    location?: string;
    latitude?: number;
    longitude?: number;
    notes?: string;
  };
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON body.", 400, "invalid_body");
  }

  const fieldName = (body.fieldName || "").trim();
  if (!fieldName || fieldName.length > 100)
    return errorResponse("Field name is required (max 100 chars).", 400, "invalid_field_name");

  const cropType = (body.cropType || "").trim();
  if (!VALID_CROPS.includes(cropType))
    return errorResponse(
      `cropType must be one of: ${VALID_CROPS.join(", ")}.`,
      400,
      "invalid_crop_type",
    );

  const plantingDate = body.plantingDate ? new Date(body.plantingDate) : new Date();
  if (isNaN(plantingDate.getTime()))
    return errorResponse("plantingDate is not a valid date.", 400, "invalid_planting_date");
  if (plantingDate > new Date())
    return errorResponse("plantingDate cannot be in the future.", 400, "invalid_planting_date");

  const growthStage = body.growthStage || "Vegetative";
  if (!VALID_STAGES.includes(growthStage))
    return errorResponse(
      `growthStage must be one of: ${VALID_STAGES.join(", ")}.`,
      400,
      "invalid_growth_stage",
    );

  let latitude: number | null = null;
  let longitude: number | null = null;
  if (typeof body.latitude === "number" && typeof body.longitude === "number") {
    if (
      body.latitude < -90 || body.latitude > 90 ||
      body.longitude < -180 || body.longitude > 180
    )
      return errorResponse("Latitude/longitude out of range.", 400, "invalid_location");
    latitude = body.latitude;
    longitude = body.longitude;
  }

  const field = await db.field.create({
    data: {
      userId: user.id,
      fieldName,
      cropType,
      plantingDate,
      growthStage,
      location: body.location?.trim() || null,
      latitude,
      longitude,
      notes: body.notes?.trim() || null,
    },
  });

  return okResponse({ field }, 201);
}
