/**
 * FarmShield AI 2.0 — Browser-side API client.
 *
 * All calls go to the Next.js API routes under /api/*.
 */

export interface User {
  id: string;
  name: string;
  email: string;
  locale: string;
  createdAt: string;
}

export interface Field {
  id: string;
  userId: string;
  fieldName: string;
  cropType: string;
  plantingDate: string;
  growthStage: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  scanCount?: number;
  lastScan?: {
    id: string;
    createdAt: string;
    predictedClass: string | null;
    predictionStatus: string;
    confidence: number | null;
  } | null;
}

export interface QualityResult {
  status: string;
  blur_score: number | null;
  brightness: number | null;
  width: number | null;
  height: number | null;
  message: string;
}

export interface PredictionItem {
  class_name: string;
  confidence: number;
}

export interface Scan {
  id: string;
  fieldId: string;
  userId: string;
  imagePath: string;
  thumbnailPath: string | null;
  cropType: string;
  predictedClass: string | null;
  confidence: number | null;
  predictionStatus: string;
  imageQualityStatus: string;
  qualityMetrics: QualityResult | null;
  topPredictions: PredictionItem[];
  modelVersion: string | null;
  inferenceTimeMs: number | null;
  weatherContext: any | null;
  createdAt: string;
  advisory?: Advisory | null;
  field?: Field | null;
}

export interface AdvisorySource {
  title: string;
  publisher: string;
  url: string;
  year?: string;
}

export interface Advisory {
  id: string;
  scanId: string;
  advisoryStatus: string;
  recommendation: string;
  preventiveMeasures: string[] | null;
  sourceReferences: AdvisorySource[];
  createdAt: string;
}

export interface WeatherSnapshot {
  latitude: number;
  longitude: number;
  timezone: string;
  observationTime: string;
  forecastTime: string | null;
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
  summary: string;
}

export interface Analytics {
  totalScans: number;
  supportedScans: number;
  uncertainScans: number;
  healthyScans: number;
  statusBreakdown: Record<string, number>;
  scansPerDay: Array<{ date: string; count: number }>;
  diseaseDistribution: Array<{ className: string; count: number }>;
  cropDistribution: Array<{ crop: string; count: number }>;
}

async function handle<T>(res: Response): Promise<T> {
  const text = await res.text();
  let body: any;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Invalid JSON response (${res.status}).`);
  }
  if (!res.ok) {
    const message =
      body?.message ||
      (res.status === 401
        ? "Authentication required."
        : res.status === 404
          ? "Not found."
          : `Request failed (${res.status}).`);
    const err = new Error(message) as Error & { code?: string; status?: number };
    err.code = body?.error;
    err.status = res.status;
    throw err;
  }
  return body as T;
}

export const api = {
  async health() {
    return handle<{
      status: string;
      components: {
        ai_inference: {
          status: string;
          model_ready: boolean;
          model_version: string | null;
        };
      };
    }>(await fetch("/api/health", { cache: "no-store" }));
  },

  async me() {
    return handle<{ user: User | null }>(await fetch("/api/auth/me"));
  },

  async register(name: string, email: string, password: string) {
    return handle<{ user: User }>(
      await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      }),
    );
  },

  async login(email: string, password: string) {
    return handle<{ user: User }>(
      await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      }),
    );
  },

  async logout() {
    return handle<{ ok: boolean }>(
      await fetch("/api/auth/logout", { method: "POST" }),
    );
  },

  async listFields() {
    return handle<{ fields: Field[] }>(await fetch("/api/fields"));
  },

  async createField(data: {
    fieldName: string;
    cropType: string;
    plantingDate: string;
    growthStage?: string;
    location?: string;
    latitude?: number;
    longitude?: number;
    notes?: string;
  }) {
    return handle<{ field: Field }>(
      await fetch("/api/fields", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
  },

  async updateField(
    id: string,
    data: Partial<{
      fieldName: string;
      growthStage: string;
      location: string;
      notes: string;
      latitude: number;
      longitude: number;
    }>,
  ) {
    return handle<{ field: Field }>(
      await fetch(`/api/fields/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
  },

  async deleteField(id: string) {
    return handle<{ deleted: boolean }>(
      await fetch(`/api/fields/${id}`, { method: "DELETE" }),
    );
  },

  async getField(id: string) {
    return handle<{ field: Field & { scanCount: number } }>(
      await fetch(`/api/fields/${id}`),
    );
  },

  async listScansForField(fieldId: string) {
    return handle<{ scans: Scan[]; field: Field }>(
      await fetch(`/api/fields/${fieldId}/scans`),
    );
  },

  async listScans() {
    return handle<{ scans: Scan[] }>(await fetch("/api/scans"));
  },

  async getScan(scanId: string) {
    return handle<{ scan: Scan; weather: { snapshot: WeatherSnapshot; assessment: WeatherAssessment } | null }>(
      await fetch(`/api/scans/${scanId}`),
    );
  },

  async createScan(formData: FormData) {
    return handle<{
      scan: Scan;
      advisory: Advisory;
      weather: { snapshot: WeatherSnapshot; assessment: WeatherAssessment } | null;
      inferenceServiceReachable: boolean;
    }>(await fetch("/api/scans", { method: "POST", body: formData }));
  },

  async getWeather(lat: number, lng: number, crop?: string) {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
    });
    if (crop) params.set("crop", crop);
    return handle<{
      available: boolean;
      message?: string;
      snapshot?: WeatherSnapshot;
      assessment?: WeatherAssessment;
    }>(await fetch(`/api/weather?${params}`));
  },

  async getAdvisory(scanId: string) {
    return handle<{
      advisory: Advisory | null;
      knowledgeEntry: any | null;
      scan: { id: string; predictedClass: string | null; predictionStatus: string };
    }>(
      await fetch("/api/advisories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scanId }),
      }),
    );
  },

  async getClasses() {
    return handle<{
      classes: Array<{
        className: string;
        crop: string;
        condition: string;
        displayName: string;
        isHealthy: boolean;
      }>;
      crops: string[];
    }>(await fetch("/api/classes"));
  },

  async getAnalytics() {
    return handle<Analytics>(await fetch("/api/analytics"));
  },

  async sendFeedback(category: string, message: string, scanId?: string) {
    return handle<{ feedback: any }>(
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message, scanId }),
      }),
    );
  },

  // ---- Smart Advisor ----

  async askAdvisor(payload: {
    message: string;
    locale: "en" | "kn";
    fieldId?: string;
    scanId?: string;
    history?: Array<{ role: "user" | "assistant"; content: string; createdAt: string }>;
  }) {
    return handle<{
      reply: string;
      sources: AdvisorySource[];
      expertConsultationRecommended: boolean;
      usedFallback: boolean;
      locale: "en" | "kn";
    }>(
      await fetch("/api/advisor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    );
  },

  async listConversations(fieldId?: string) {
    const params = new URLSearchParams();
    if (fieldId) params.set("fieldId", fieldId);
    return handle<{ conversations: Array<Record<string, unknown>> }>(
      await fetch(`/api/conversations?${params}`),
    );
  },

  // ---- Voice ----

  async transcribeAudio(file: Blob, locale: "en" | "kn") {
    const form = new FormData();
    form.append("file", file, "recording.webm");
    form.append("locale", locale);
    return handle<{ text: string; locale: string; provider: string; error?: string }>(
      await fetch("/api/voice/transcribe", { method: "POST", body: form }),
    );
  },

  /** Returns a Blob of audio/wav. */
  async speak(text: string, locale: "en" | "kn", speed?: number) {
    const res = await fetch("/api/voice/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, locale, speed }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = new Error(body?.message || `TTS failed (${res.status})`) as Error & {
        code?: string;
      };
      err.code = body?.error;
      throw err;
    }
    return await res.blob();
  },
};
