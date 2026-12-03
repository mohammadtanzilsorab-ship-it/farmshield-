/**
 * GET /api/v1/fields/{fieldId}/scans
 * Returns all scans (with advisories) for a field, newest first.
 */
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, okResponse, requireUser } from "@/lib/api";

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
  const scans = await db.scan.findMany({
    where: { fieldId: field.id },
    orderBy: { createdAt: "desc" },
    include: { advisory: true },
  });
  return okResponse({ scans, field });
}
