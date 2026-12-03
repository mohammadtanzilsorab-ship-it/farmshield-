/**
 * FarmShield AI 2.0 — Open-Meteo weather client.
 *
 * Open-Meteo is free for non-commercial use and requires no API key for
 * the forecast endpoint. Documentation:
 *   https://open-meteo.com/en/docs
 *
 * If Open-Meteo is unreachable, callers should treat weather context as
 * optional — image inference must still work.
 */
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

export interface WeatherSnapshot {
  latitude: number;
  longitude: number;
  timezone: string;
  observationTime: string; // ISO
  forecastTime: string | null; // ISO of next forecast point
  current: {
    temperatureC: number;
    apparentTemperatureC: number;
    relativeHumidity: number;
    precipitationMm: number;
    windSpeedKmh: number;
    weatherCode: number;
    isDay: boolean;
  };
  hourly: Array<{
    time: string;
    temperatureC: number;
    precipitationProbabilityPct: number | null;
    relativeHumidity: number | null;
  }>;
  daily: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationSumMm: number;
    precipitationProbabilityMaxPct: number | null;
    weatherCode: number;
  }>;
  retrievedAt: string;
}

export interface WeatherAssessment {
  level: "low" | "moderate" | "high";
  observations: string[];
  /** Human-readable summary, e.g. "Conditions favour late blight development." */
  summary: string;
}

/**
 * Fetch current + forecast weather from Open-Meteo.
 * Returns null if the request fails (so the caller can degrade gracefully).
 */
export async function fetchWeather(
  latitude: number,
  longitude: number,
): Promise<WeatherSnapshot | null> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,weather_code,is_day",
    hourly:
      "temperature_2m,precipitation_probability,relative_humidity_2m",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
    timezone: "auto",
    forecast_days: "5",
  });

  const url = `${FORECAST_URL}?${params.toString()}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      // Always fetch fresh weather
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) {
      console.warn(`[weather] Open-Meteo responded ${res.status}`);
      return null;
    }
    const data = await res.json();

    // Slice hourly to the next 24 entries for the payload
    const hourlyTimes: string[] = data.hourly?.time ?? [];
    const hourlySliced = hourlyTimes.slice(0, 24).map((time, i) => ({
      time,
      temperatureC: data.hourly.temperature_2m?.[i] ?? 0,
      precipitationProbabilityPct:
        data.hourly.precipitation_probability?.[i] ?? null,
      relativeHumidity: data.hourly.relative_humidity_2m?.[i] ?? null,
    }));

    const dailyTimes: string[] = data.daily?.time ?? [];
    const dailySliced = dailyTimes.map((date, i) => ({
      date,
      tempMaxC: data.daily.temperature_2m_max?.[i] ?? 0,
      tempMinC: data.daily.temperature_2m_min?.[i] ?? 0,
      precipitationSumMm: data.daily.precipitation_sum?.[i] ?? 0,
      precipitationProbabilityMaxPct:
        data.daily.precipitation_probability_max?.[i] ?? null,
      weatherCode: data.daily.weather_code?.[i] ?? 0,
    }));

    return {
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
      observationTime: data.current?.time ?? new Date().toISOString(),
      forecastTime: hourlySliced[1]?.time ?? null,
      current: {
        temperatureC: data.current?.temperature_2m ?? 0,
        apparentTemperatureC: data.current?.apparent_temperature ?? 0,
        relativeHumidity: data.current?.relative_humidity_2m ?? 0,
        precipitationMm: data.current?.precipitation ?? 0,
        windSpeedKmh: data.current?.wind_speed_10m ?? 0,
        weatherCode: data.current?.weather_code ?? 0,
        isDay: Boolean(data.current?.is_day),
      },
      hourly: hourlySliced,
      daily: dailySliced,
      retrievedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn("[weather] Open-Meteo fetch failed:", err);
    return null;
  }
}

/**
 * Rule-based environmental assessment. NEVER diagnoses a disease.
 * Only flags conditions that warrant additional inspection.
 */
export function assessWeather(
  snapshot: WeatherSnapshot,
  cropType?: string,
): WeatherAssessment {
  const observations: string[] = [];
  let level: "low" | "moderate" | "high" = "low";

  const { current, daily } = snapshot;
  const humidThreshold = 85;
  const coolMin = 12;
  const coolMax = 24;
  const warmMin = 22;
  const warmMax = 30;

  const todayRain = daily[0]?.precipitationSumMm ?? 0;
  const rainTodayProb = daily[0]?.precipitationProbabilityMaxPct ?? 0;
  const upcomingRainSum = daily
    .slice(0, 3)
    .reduce((s, d) => s + (d.precipitationSumMm || 0), 0);

  if (current.relativeHumidity >= humidThreshold) {
    observations.push(
      `Relative humidity is high (${current.relativeHumidity.toFixed(0)}%) — prolonged leaf wetness can favour fungal and oomycete pathogens.`,
    );
    level = "moderate";
  }

  if (current.temperatureC >= coolMin && current.temperatureC <= coolMax) {
    observations.push(
      `Temperature is in the cool range (${current.temperatureC.toFixed(1)}°C) that favours late blight (Phytophthora infestans) development on potato and tomato.`,
    );
    level = level === "moderate" ? "moderate" : "moderate";
  }

  if (current.temperatureC >= warmMin && current.temperatureC <= warmMax) {
    observations.push(
      `Temperature is in the 22-30°C band that favours several fungal leaf diseases including early blight, gray leaf spot and rice blast.`,
    );
    level = "moderate";
  }

  if (todayRain > 0.5 || upcomingRainSum > 5) {
    observations.push(
      `Recent or forecast rainfall (${todayRain.toFixed(1)} mm today, ${upcomingRainSum.toFixed(1)} mm next 3 days) increases the risk of rain-splash-dispersed pathogens.`,
    );
    level = "high";
  }

  if (rainTodayProb >= 70) {
    observations.push(
      `High precipitation probability today (${rainTodayProb.toFixed(0)}%) — plan scouting around dry windows.`,
    );
    level = "high";
  }

  if (cropType === "Rice" && current.relativeHumidity >= 90 && current.temperatureC >= 24 && current.temperatureC <= 28) {
    observations.push(
      `Current conditions (RH ≥90%, 24-28°C) are highly conducive for rice blast (Magnaporthe oryzae) sporulation.`,
    );
    level = "high";
  }

  if (observations.length === 0) {
    observations.push(
      `Current conditions (${current.temperatureC.toFixed(1)}°C, ${current.relativeHumidity.toFixed(0)}% RH) do not strongly favour common fungal disease outbreaks.`,
    );
    level = "low";
  }

  const summary =
    level === "low"
      ? "Weather conditions are not strongly conducive to common foliar disease outbreaks."
      : level === "moderate"
        ? "Some weather factors favour fungal disease pressure. Increase field scouting frequency."
        : "Weather conditions strongly favour disease development. Inspect fields promptly and consider consulting your KVK.";

  return { level, observations, summary };
}

// Open-Meteo weather code → short label (subset).
export function describeWeatherCode(code: number): string {
  const map: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snowfall",
    73: "Moderate snowfall",
    75: "Heavy snowfall",
    80: "Rain showers",
    81: "Heavy rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
  };
  return map[code] ?? "Weather code " + code;
}

✕Merlin

