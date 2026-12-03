"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { api, type User, type Scan, type Advisory, type WeatherSnapshot, type WeatherAssessment } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  Camera,
  Leaf,
  Clock,
  Cpu,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Info,
  Stethoscope,
  FlaskConical,
  Eye,
  BookOpen,
  ExternalLink,
  Sun,
  Droplets,
  CloudRain,
  Wind,
  CalendarClock,
} from "lucide-react";
import {
  formatDateTime,
  formatPercent,
  formatMs,
  displayClassName,
  splitClassName,
} from "@/lib/format";
import { describeWeatherCode, describeWeatherAssessmentLevel } from "@/lib/format-weather";
import { toast } from "sonner";

export function ResultsView({ user }: { user: User }) {
  const { t, locale } = useI18n();
  const { params, navigate } = useRouter();
  const [data, setData] = useState<{
    scan: Scan;
    weather: { snapshot: WeatherSnapshot; assessment: WeatherAssessment } | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.scanId) {
      // Mark missing scan as not-loading and surface a clear error
      Promise.resolve().then(() => {
        setError("No scan specified.");
        setLoading(false);
      });
      return;
    }
    let cancelled = false;
    api
      .getScan(params.scanId)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Failed to load scan.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [params.scanId]);

  if (loading) {
    return (
      <div className="max-w-screen-xl mx-auto w-full space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="max-w-screen-xl mx-auto w-full">
        <Alert variant="destructive">
          <AlertTitle>{t("common.error")}</AlertTitle>
          <AlertDescription>{error || "Scan not found."}</AlertDescription>
        </Alert>
        <Button className="mt-3" variant="outline" onClick={() => navigate("scanner")}>
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          {t("results.backToScanner")}
        </Button>
      </div>
    );
  }

  const { scan, weather } = data;
  const advisory = scan.advisory;
  const quality = scan.qualityMetrics;
  const isHealthy = scan.predictedClass?.endsWith("___Healthy");
  const needsExpert =
    scan.predictionStatus !== "supported" || (advisory?.advisoryStatus === "expert" && !isHealthy);

  return (
    <div className="max-w-screen-xl mx-auto w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <button
            onClick={() => navigate("scanner")}
            className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t("results.backToScanner")}
          </button>
          <h1 className="text-2xl font-bold text-foreground">{t("results.title")}</h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t("results.scanId")}: <span className="font-mono">{scan.id}</span> ·{" "}
            {formatDateTime(scan.createdAt, locale)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("scanner")}>
            <Camera className="w-4 h-4 mr-1.5" />
            {t("results.backToScanner")}
          </Button>
          <Button variant="ghost" onClick={() => navigate("dashboard")}>
            {t("results.viewOnDashboard")}
          </Button>
        </div>
      </div>

      {/* Expert consultation notice */}
      {needsExpert && (
        <Alert variant="destructive" className="border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800">
          <Stethoscope className="h-4 w-4" />
          <AlertTitle>{t("results.expertConsult")}</AlertTitle>
          <AlertDescription>{t("results.expertConsult.body")}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Image + key facts */}
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardContent className="p-3">
              <div className="rounded-lg overflow-hidden bg-muted aspect-square">
                <img
                  src={scan.imagePath}
                  alt="Scanned leaf"
                  className="w-full h-full object-cover"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Info className="w-4 h-4 text-primary" />
                {t("results.predictionStatus")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">{t("results.predictionStatus")}</div>
                <PredictionStatusBadge status={scan.predictionStatus} />
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">{t("results.predictedClass")}</div>
                <div className="text-sm font-medium text-foreground">
                  {scan.predictedClass ? displayClassName(scan.predictedClass) : "—"}
                </div>
                {scan.predictedClass && (
                  <div className="mt-1">
                    <Badge variant="secondary" className="text-[10px]">
                      {splitClassName(scan.predictedClass).crop}
                    </Badge>
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">{t("results.confidence")}</div>
                <div className="text-sm font-semibold text-foreground">
                  {formatPercent(scan.confidence)}
                </div>
                {scan.confidence !== null && (
                  <Progress value={scan.confidence * 100} className="h-1.5 mt-1.5" />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                {t("results.modelVersion")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">{t("results.modelVersion")}</span>
                <span className="font-mono text-foreground text-[10px] break-all text-right">
                  {scan.modelVersion ?? "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {t("results.inferenceTime")}
                </span>
                <span className="font-medium text-foreground">{formatMs(scan.inferenceTimeMs)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: image quality, top predictions, weather, advisory */}
        <div className="lg:col-span-2 space-y-4">
          {/* Image quality */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                {quality?.status === "suitable" ? (
                  <ShieldCheck className="w-4 h-4 text-primary" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                )}
                {t("results.imageQuality")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {quality ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <QualityBadge status={quality.status} />
                    <span className="text-sm text-foreground">{quality.message}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-border">
                    <Metric label="Blur score" value={quality.blur_score?.toFixed(1) ?? "—"} />
                    <Metric label="Brightness" value={quality.brightness?.toFixed(1) ?? "—"} />
                    <Metric label="Dimensions" value={quality.width && quality.height ? `${quality.width}×${quality.height}` : "—"} />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Image quality data unavailable (inference service was unreachable).
                </p>
              )}
            </CardContent>
          </Card>

          {/* Top predictions */}
          {scan.topPredictions && scan.topPredictions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("results.topPredictions")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {scan.topPredictions.slice(0, 5).map((p, i) => (
                    <li key={p.class_name} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-4">#{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-foreground truncate">
                          {displayClassName(p.class_name)}
                        </div>
                        <Progress value={p.confidence * 100} className="h-1.5 mt-1" />
                      </div>
                      <span className="text-xs font-medium text-foreground tabular-nums">
                        {formatPercent(p.confidence)}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Weather context */}
          {weather && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <CloudRain className="w-4 h-4 text-primary" />
                  {t("results.weatherContext")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <WeatherStat
                    icon={Sun}
                    label={t("weather.temp")}
                    value={`${weather.snapshot.current.temperatureC.toFixed(1)}°C`}
                  />
                  <WeatherStat
                    icon={Droplets}
                    label={t("weather.humidity")}
                    value={`${weather.snapshot.current.relativeHumidity.toFixed(0)}%`}
                  />
                  <WeatherStat
                    icon={CloudRain}
                    label={t("weather.precip")}
                    value={`${weather.snapshot.current.precipitationMm.toFixed(1)} mm`}
                  />
                  <WeatherStat
                    icon={Wind}
                    label={t("weather.wind")}
                    value={`${weather.snapshot.current.windSpeedKmh.toFixed(0)} km/h`}
                  />
                </div>

                <div className="flex items-start gap-2 pt-2 border-t border-border">
                  <CalendarClock className="w-3.5 h-3.5 text-muted-foreground mt-0.5" />
                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium">{describeWeatherCode(weather.snapshot.current.weatherCode)}</span>
                    {" · "}
                    {t("common.freshness")}: {formatDateTime(weather.snapshot.observationTime, locale)}
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <div className="flex items-center gap-2 mb-1.5">
                    <AlertTriangle
                      className={
                        "w-3.5 h-3.5 " +
                        (weather.assessment.level === "high"
                          ? "text-red-600"
                          : weather.assessment.level === "moderate"
                            ? "text-amber-600"
                            : "text-primary")
                      }
                    />
                    <span className="text-xs font-medium text-foreground">
                      {t("weather.assessment")}: {describeWeatherAssessmentLevel(weather.assessment.level, locale)}
                    </span>
                  </div>
                  <ul className="text-xs text-muted-foreground space-y-1 ml-5 list-disc">
                    {weather.assessment.observations.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-[10px] text-muted-foreground/70 italic pt-1">
                  {t("weather.disclaimer")}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Advisory */}
          {advisory && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  {t("results.advisory")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <AdvisoryStatusBadge status={advisory.advisoryStatus} />
                </div>

                <p className="text-sm text-foreground leading-relaxed">{advisory.recommendation}</p>

                {advisory.preventiveMeasures && advisory.preventiveMeasures.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                      <FlaskConical className="w-3.5 h-3.5 text-primary" />
                      {t("results.preventiveMeasures")}
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1 ml-5 list-disc">
                      {advisory.preventiveMeasures.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {advisory.sourceReferences && advisory.sourceReferences.length > 0 && (
                  <div className="pt-3 border-t border-border">
                    <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-primary" />
                      {t("results.sources")}
                    </h4>
                    <ul className="space-y-1.5">
                      {advisory.sourceReferences.map((s, i) => (
                        <li key={i} className="text-xs">
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline inline-flex items-center gap-1"
                          >
                            {s.title}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <span className="text-muted-foreground"> — {s.publisher}{s.year ? `, ${s.year}` : ""}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <FeedbackBar scanId={scan.id} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function PredictionStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const map: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; key: string }> = {
    supported: { variant: "default", key: "results.status.supported" },
    uncertain: { variant: "secondary", key: "results.status.uncertain" },
    unsupported: { variant: "secondary", key: "results.status.unsupported" },
    invalid: { variant: "outline", key: "results.status.invalid" },
    model_not_ready: { variant: "outline", key: "results.status.model_not_ready" },
    service_unavailable: { variant: "outline", key: "results.status.service_unavailable" },
    pending: { variant: "outline", key: "results.status.pending" },
  };
  const e = map[status] ?? map.pending;
  return <Badge variant={e.variant}>{t(e.key)}</Badge>;
}

function QualityBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const map: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; key: string }> = {
    suitable: { variant: "default", key: "results.quality.suitable" },
    blurry: { variant: "secondary", key: "results.quality.blurry" },
    dark: { variant: "secondary", key: "results.quality.dark" },
    bright: { variant: "secondary", key: "results.quality.bright" },
    invalid: { variant: "outline", key: "results.quality.invalid" },
    no_leaf: { variant: "outline", key: "results.quality.no_leaf" },
  };
  const e = map[status] ?? map.invalid;
  return <Badge variant={e.variant}>{t(e.key)}</Badge>;
}

function AdvisoryStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const map: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
    info: { variant: "default", label: "Info" },
    watch: { variant: "secondary", label: "Watch" },
    warning: { variant: "destructive", label: "Warning" },
    expert: { variant: "destructive", label: "Expert consult" },
    unsupported: { variant: "outline", label: "Unsupported" },
  };
  const e = map[status] ?? map.info;
  return <Badge variant={e.variant}>{e.label}</Badge>;
}

function WeatherStat({ icon: Icon, label, value }: { icon: typeof Sun; label: string; value: string }) {
  return (
    <div className="rounded-md bg-secondary/60 p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </div>
      <div className="text-sm font-semibold text-foreground">{value}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-muted-foreground">{label}</div>
      <div className="font-medium text-foreground">{value}</div>
    </div>
  );
}

function FeedbackBar({ scanId }: { scanId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<"bug" | "suggestion" | "incorrect_prediction" | "other">("incorrect_prediction");
  const [sending, setSending] = useState(false);

  async function send() {
    if (!message.trim()) return;
    setSending(true);
    try {
      await api.sendFeedback(category, message.trim(), scanId);
      toast.success("Feedback sent. Thank you.");
      setOpen(false);
      setMessage("");
    } catch (err: any) {
      toast.error(err.message || "Failed to send feedback.");
    } finally {
      setSending(false);
    }
  }

  if (!open) {
    return (
      <div className="pt-3 border-t border-border">
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
          Report an issue with this result
        </Button>
      </div>
    );
  }

  return (
    <div className="pt-3 border-t border-border space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {(["incorrect_prediction", "bug", "suggestion", "other"] as const).map((c) => (
          <Button
            key={c}
            size="sm"
            variant={category === c ? "default" : "outline"}
            className="text-xs h-7"
            onClick={() => setCategory(c)}
          >
            {c.replace(/_/g, " ")}
          </Button>
        ))}
      </div>
      <textarea
        className="w-full rounded-md border border-border bg-background p-2 text-sm"
        rows={3}
        placeholder="Tell us what's wrong…"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={500}
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={send} disabled={sending || !message.trim()}>
          {sending ? "Sending…" : "Send feedback"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}
