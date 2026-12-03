/** Weather formatting helpers (kept separate to avoid duplication). */
import type { Locale } from "@/lib/i18n";

const WEATHER_CODES: Record<number, string> = {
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

export function describeWeatherCode(code: number): string {
  return WEATHER_CODES[code] ?? "Weather code " + code;
}

export function describeWeatherAssessmentLevel(level: "low" | "moderate" | "high", locale: Locale): string {
  const map: Record<string, Record<Locale, string>> = {
    low: { en: "Low risk", kn: "ಕಡಿಮೆ ಅಪಾಯ" },
    moderate: { en: "Moderate risk", kn: "ಮಧ್ಯಮ ಅಪಾಯ" },
    high: { en: "High risk", kn: "ಹೆಚ್ಚು ಅಪಾಯ" },
  };
  return map[level]?.[locale] ?? map[level]?.en ?? level;
}

✕Merlin

