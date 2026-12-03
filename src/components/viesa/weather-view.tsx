"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { api, type User, type Field, type WeatherSnapshot, type WeatherAssessment } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatDateTime } from "@/lib/format";
import { describeWeatherCode, describeWeatherAssessmentLevel } from "@/lib/format-weather";
import {
  Sun,
  Droplets,
  CloudRain,
  Wind,
  Search,
  MapPin,
  AlertTriangle,
  Info,
  CloudSun,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";

interface WeatherData {
  snapshot: WeatherSnapshot;
  assessment: WeatherAssessment;
}

export function WeatherView({ user }: { user: User }) {
  const { t, locale } = useI18n();
  const { params, navigate } = useRouter();
  const [fields, setFields] = useState<Field[]>([]);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [crop, setCrop] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<WeatherData | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    api.listFields().then(({ fields }) => {
      setFields(fields);
      const field = fields.find((f) => f.id === params.fieldId) || fields.find((f) => f.latitude && f.longitude);
      if (field?.latitude && field?.longitude) {
        setLat(field.latitude.toString());
        setLng(field.longitude.toString());
        setCrop(field.cropType);
        fetchWeather(field.latitude, field.longitude, field.cropType);
      }
    });
  }, [params.fieldId]);

  async function fetchWeather(latitude: number, longitude: number, cropType?: string) {
    setLoading(true);
    setUnavailable(false);
    try {
      const res = await api.getWeather(latitude, longitude, cropType);
      if (res.available && res.snapshot && res.assessment) {
        setData({ snapshot: res.snapshot, assessment: res.assessment });
        setUnavailable(false);
      } else {
        setData(null);
        setUnavailable(true);
      }
    } catch {
      setData(null);
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const la = parseFloat(lat);
    const ln = parseFloat(lng);
    if (isNaN(la) || isNaN(ln)) return;
    fetchWeather(la, ln, crop || undefined);
  }

  // Geocode a place name via Open-Meteo's free geocoding endpoint
  async function searchPlace(query: string) {
    if (!query.trim()) return;
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`,
      );
      const json = await res.json();
      const hit = json?.results?.[0];
      if (hit) {
        setLat(hit.latitude.toFixed(4));
        setLng(hit.longitude.toFixed(4));
        fetchWeather(hit.latitude, hit.longitude, crop || undefined);
      } else {
        setUnavailable(true);
        setData(null);
      }
    } catch {
      setUnavailable(true);
      setData(null);
    }
  }

  const [placeQuery, setPlaceQuery] = useState("");

  return (
    <div className="max-w-screen-xl mx-auto w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t("weather.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("weather.subtitle")}</p>
      </div>

      {/* Search + manual coords */}
      <Card>
        <CardContent className="py-4 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              searchPlace(placeQuery);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                placeholder={t("weather.search.placeholder")}
                className="pl-9"
              />
            </div>
            <Button type="submit" disabled={!placeQuery.trim()}>
              {t("weather.search")}
            </Button>
          </form>
          <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <div className="space-y-1">
              <Label htmlFor="lat" className="text-xs">{t("fields.form.latitude")}</Label>
              <Input id="lat" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="12.9716" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="lng" className="text-xs">{t("fields.form.longitude")}</Label>
              <Input id="lng" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="77.5946" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="crop" className="text-xs">{t("scanner.selectCrop")}</Label>
              <Input id="crop" value={crop} onChange={(e) => setCrop(e.target.value)} placeholder="(optional)" />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={loading || !lat || !lng} className="w-full">
                {loading ? t("common.loading") : "Fetch"}
              </Button>
            </div>
          </form>

          {fields.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
              <span className="text-xs text-muted-foreground mr-1 self-center">{t("weather.useField")}:</span>
              {fields.filter((f) => f.latitude && f.longitude).map((f) => (
                <Button
                  key={f.id}
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => {
                    setLat(f.latitude!.toString());
                    setLng(f.longitude!.toString());
                    setCrop(f.cropType);
                    fetchWeather(f.latitude!, f.longitude!, f.cropType);
                  }}
                >
                  <MapPin className="w-3 h-3 mr-1" />
                  {f.fieldName}
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!loading && unavailable && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{t("weather.unavailable")}</AlertTitle>
          <AlertDescription>{t("weather.disclaimer")}</AlertDescription>
        </Alert>
      )}

      {!loading && data && (
        <>
          {/* Current conditions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <CloudSun className="w-4 h-4 text-primary" />
                    {t("weather.current")}
                  </span>
                  <Badge variant="outline" className="font-normal">
                    {data.snapshot.timezone}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center py-4">
                  <div className="text-5xl font-bold text-primary">
                    {data.snapshot.current.temperatureC.toFixed(1)}°C
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {describeWeatherCode(data.snapshot.current.weatherCode)}
                    {" · "}
                    Feels like {data.snapshot.current.apparentTemperatureC.toFixed(1)}°C
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {t("common.freshness")}: {formatDateTime(data.snapshot.observationTime, locale)}
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <WeatherStat icon={Sun} label={t("weather.temp")} value={`${data.snapshot.current.temperatureC.toFixed(1)}°C`} />
                  <WeatherStat icon={Droplets} label={t("weather.humidity")} value={`${data.snapshot.current.relativeHumidity.toFixed(0)}%`} />
                  <WeatherStat icon={CloudRain} label={t("weather.precip")} value={`${data.snapshot.current.precipitationMm.toFixed(1)} mm`} />
                  <WeatherStat icon={Wind} label={t("weather.wind")} value={`${data.snapshot.current.windSpeedKmh.toFixed(0)} km/h`} />
                </div>
              </CardContent>
            </Card>

            {/* Assessment */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle
                    className={
                      "w-4 h-4 " +
                      (data.assessment.level === "high"
                        ? "text-red-600"
                        : data.assessment.level === "moderate"
                          ? "text-amber-600"
                          : "text-primary")
                      }
                    />
                  {t("weather.assessment")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-3">
                  <Badge
                    variant={
                      data.assessment.level === "high"
                        ? "destructive"
                        : data.assessment.level === "moderate"
                          ? "secondary"
                          : "default"
                    }
                  >
                    {describeWeatherAssessmentLevel(data.assessment.level, locale)}
                  </Badge>
                </div>
                <p className="text-sm text-foreground mb-3">{data.assessment.summary}</p>
                <ul className="text-xs text-muted-foreground space-y-1.5 list-disc ml-4">
                  {data.assessment.observations.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* 5-day forecast */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("weather.forecast")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {data.snapshot.daily.map((d, i) => (
                  <div key={d.date} className="rounded-md border border-border bg-card p-3 text-center">
                    <div className="text-xs text-muted-foreground mb-1">
                      {i === 0 ? "Today" : new Date(d.date).toLocaleDateString(locale === "kn" ? "kn-IN" : "en-GB", { weekday: "short" })}
                    </div>
                    <div className="text-xs font-medium mb-2">{describeWeatherCode(d.weatherCode)}</div>
                    <div className="text-xs text-muted-foreground">
                      <span className="text-foreground font-semibold">{d.tempMaxC.toFixed(0)}°</span>
                      {" / "}
                      {d.tempMinC.toFixed(0)}°
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1 flex items-center justify-center gap-0.5">
                      <CloudRain className="w-3 h-3" />
                      {d.precipitationSumMm.toFixed(1)} mm
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Hourly temperature chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Next 24h temperature (°C)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={data.snapshot.hourly.slice(0, 24)} margin={{ top: 4, right: 4, bottom: 0, left: -28 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.015 150)" />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10 }}
                    tickFormatter={(s: string) => s.slice(11, 16)}
                    stroke="oklch(0.6 0.02 150)"
                  />
                  <YAxis tick={{ fontSize: 10 }} stroke="oklch(0.6 0.02 150)" />
                  <Tooltip
                    contentStyle={{ fontSize: 12, background: "white", border: "1px solid oklch(0.9 0.015 150)", borderRadius: 6 }}
                    labelFormatter={(s: string) => s.slice(11, 16)}
                    formatter={(v: number) => [`${v.toFixed(1)}°C`, "Temperature"]}
                  />
                  <Line type="monotone" dataKey="temperatureC" stroke="oklch(0.42 0.09 150)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Hourly precipitation probability */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Next 24h precipitation probability (%)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data.snapshot.hourly.slice(0, 24)} margin={{ top: 4, right: 4, bottom: 0, left: -28 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.015 150)" />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10 }}
                    tickFormatter={(s: string) => s.slice(11, 16)}
                    stroke="oklch(0.6 0.02 150)"
                  />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="oklch(0.6 0.02 150)" />
                  <Tooltip
                    contentStyle={{ fontSize: 12, background: "white", border: "1px solid oklch(0.9 0.015 150)", borderRadius: 6 }}
                    labelFormatter={(s: string) => s.slice(11, 16)}
                    formatter={(v: number | null) => [v === null ? "—" : `${v.toFixed(0)}%`, "Precip prob."]}
                  />
                  <Bar dataKey="precipitationProbabilityPct" fill="oklch(0.7 0.16 160)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Alert className="border-primary/30 bg-primary/5">
            <Info className="h-4 w-4 text-primary" />
            <AlertDescription className="text-xs text-muted-foreground">
              {t("weather.disclaimer")}
            </AlertDescription>
          </Alert>
        </>
      )}
    </div>
  );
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
