/**
 * GET /api/v1/analytics
 * Returns aggregated analytics for the user's scans.
 */
import { db } from "@/lib/db";
import { okResponse, requireUser } from "@/lib/api";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;

  const scans = await db.scan.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      cropType: true,
      predictedClass: true,
      predictionStatus: true,
      confidence: true,
      createdAt: true,
      fieldId: true,
    },
  });

  // Scans per day (last 14 days with data)
  const byDay = new Map<string, number>();
  for (const s of scans) {
    const key = s.createdAt.toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }
  const scansPerDay = Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, count]) => ({ date, count }));

  // Disease distribution
  const diseaseDist = new Map<string, number>();
  for (const s of scans) {
    if (!s.predictedClass) continue;
    diseaseDist.set(s.predictedClass, (diseaseDist.get(s.predictedClass) ?? 0) + 1);
  }
  const diseaseDistribution = Array.from(diseaseDist.entries())
    .map(([className, count]) => ({ className, count }))
    .sort((a, b) => b.count - a.count);

  // Crop distribution
  const cropDist = new Map<string, number>();
  for (const s of scans) {
    cropDist.set(s.cropType, (cropDist.get(s.cropType) ?? 0) + 1);
  }
  const cropDistribution = Array.from(cropDist.entries())
    .map(([crop, count]) => ({ crop, count }))
    .sort((a, b) => b.count - a.count);

  // Status breakdown
  const statusBreakdown = {
    supported: scans.filter((s) => s.predictionStatus === "supported").length,
    uncertain: scans.filter((s) => s.predictionStatus === "uncertain").length,
    unsupported: scans.filter((s) => s.predictionStatus === "unsupported").length,
    invalid: scans.filter((s) => s.predictionStatus === "invalid").length,
    model_not_ready: scans.filter((s) => s.predictionStatus === "model_not_ready").length,
    service_unavailable: scans.filter((s) => s.predictionStatus === "service_unavailable").length,
    pending: scans.filter((s) => s.predictionStatus === "pending").length,
  };

  const totalScans = scans.length;
  const supportedScans = statusBreakdown.supported;
  const uncertainScans = statusBreakdown.uncertain + statusBreakdown.unsupported;
  const healthyScans = scans.filter((s) => s.predictedClass?.endsWith("___Healthy")).length;

  return okResponse({
    totalScans,
    supportedScans,
    uncertainScans,
    healthyScans,
    statusBreakdown,
    scansPerDay,
    diseaseDistribution,
    cropDistribution,
  });
}
