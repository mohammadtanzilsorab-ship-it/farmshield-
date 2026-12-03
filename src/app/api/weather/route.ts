/**
 * GET /api/v1/weather?lat=..&lng=..&crop=Tomato
 *
 * Returns the Open-Meteo snapshot + a rule-based environmental assessment.
 * The weather service is OPTIONAL — failures are reported, never thrown.
 */
import { NextRequest } from "next/server";
import { fetchWeather, assessWeather } from "@/lib/weather";
import { errorResponse, okResponse } from "@/lib/api";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const latParam = url.searchParams.get("lat");
  const lngParam = url.searchParams.get("lng");
  const crop = url.searchParams.get("crop") || undefined;

  if (!latParam || !lngParam)
    return errorResponse("lat and lng query parameters are required.", 400, "missing_params");
  const lat = parseFloat(latParam);
  const lng = parseFloat(lngParam);
  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180)
    return errorResponse("lat/lng out of range.", 400, "invalid_params");

  const snapshot = await fetchWeather(lat, lng);
  if (!snapshot) {
    return okResponse({
      available: false,
      message: "Weather service (Open-Meteo) is currently unreachable. Image inference and other features still work.",
    });
  }
  const assessment = assessWeather(snapshot, crop);
  return okResponse({ available: true, snapshot, assessment });
}
