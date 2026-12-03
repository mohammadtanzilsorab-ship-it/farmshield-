/**
 * Formatting helpers for the FarmShield UI.
 */

const RELATIVE_UNITS: Record<string, { one: string; other: string }> = {
  en: { one: "day", other: "days" },
  kn: { one: "ದಿನ", other: "ದಿನಗಳು" },
};

export function formatRelative(iso: string, locale: string = "en"): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffMs = now - then;
  if (isNaN(diffMs)) return iso;
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return locale === "kn" ? "ಈಗ" : "just now";
  if (minutes < 60) return locale === "kn" ? `${minutes} ನಿಮಿಷ ಹಿಂದೆ` : `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return locale === "kn" ? `${hours} ಗಂಟೆ ಹಿಂದೆ` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) {
    const units = RELATIVE_UNITS[locale] ?? RELATIVE_UNITS.en;
    const unit = days === 1 ? units.one : units.other;
    return locale === "kn" ? `${days} ${unit} ಹಿಂದೆ` : `${days} ${unit} ago`;
  }
  return new Date(iso).toLocaleDateString(locale === "kn" ? "kn-IN" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDate(iso: string, locale: string = "en"): string {
  return new Date(iso).toLocaleDateString(locale === "kn" ? "kn-IN" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(iso: string, locale: string = "en"): string {
  return new Date(iso).toLocaleString(locale === "kn" ? "kn-IN" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || isNaN(value)) return "—";
  return (value * 100).toFixed(digits) + "%";
}

export function formatMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "—";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

/** Convert a className like "Tomato___Early_blight" to a display label. */
export function displayClassName(className: string | null | undefined): string {
  if (!className) return "—";
  return className.replace(/___/g, " — ").replace(/_/g, " ").trim();
}

/** Split className into crop + condition for badges. */
export function splitClassName(className: string | null | undefined): { crop: string; condition: string } {
  if (!className) return { crop: "—", condition: "—" };
  const [crop, condition] = className.split("___");
  return { crop: crop ?? "—", condition: (condition ?? "").replace(/_/g, " ") };
}

✕Merlin

