"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { api, type User, type Field, type Scan, type Analytics } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Camera,
  Map as MapIcon,
  Scan as ScanIcon,
  Leaf,
  CloudSun,
  AlertTriangle,
  ArrowRight,
  Activity,
  TrendingUp,
  Mic,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatRelative } from "@/lib/format";
import { motion } from "framer-motion";
import { Tilt3D, RevealOnScroll, MagneticButton, FloatingBadge } from "@/components/motion-3d";

export function DashboardView({ user }: { user: User }) {
  const { t, locale } = useI18n();
  const { navigate } = useRouter();
  const [fields, setFields] = useState<Field[] | null>(null);
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [weatherAlert, setWeatherAlert] = useState<{
    field: Field;
    level: string;
    summary: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.listFields(), api.listScans(), api.getAnalytics()])
      .then(async ([fieldsRes, scansRes, analyticsRes]) => {
        if (cancelled) return;
        setFields(fieldsRes.fields);
        setScans(scansRes.scans);
        setAnalytics(analyticsRes);

        const fieldWithLoc = fieldsRes.fields.find((f) => f.latitude && f.longitude);
        if (fieldWithLoc) {
          const w = await api.getWeather(fieldWithLoc.latitude!, fieldWithLoc.longitude!, fieldWithLoc.cropType);
          if (!cancelled && w.available && w.assessment && w.assessment.level !== "low") {
            setWeatherAlert({
              field: fieldWithLoc,
              level: w.assessment.level,
              summary: w.assessment.summary,
            });
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFields([]);
          setScans([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalFields = fields?.length ?? 0;
  const totalScans = scans?.length ?? 0;
  const healthyScans = analytics?.healthyScans ?? 0;

  return (
    <div className="max-w-screen-xl mx-auto w-full space-y-6">
      {/* Header with Voice Assistant spotlight */}
      <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2"
        >
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            {t("dashboard.welcome")}, {user.name.split(" ")[0]}.
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("dashboard.subtitle")}</p>

          {/* Big touch-friendly quick actions for less-literate farmers */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <BigQuickAction
              icon={Mic}
              label={t("nav.assistant")}
              sub={locale === "kn" ? "ಮಾತನಾಡಿ" : "Speak"}
              onClick={() => navigate("assistant")}
              highlight
            />
            <BigQuickAction
              icon={Camera}
              label={t("dashboard.quickScan")}
              sub={locale === "kn" ? "ಚಿತ್ರ ಸ್ಕ್ಯಾನ್" : "Scan"}
              onClick={() => navigate("scanner")}
            />
            <BigQuickAction
              icon={MapIcon}
              label={t("nav.fields")}
              sub={locale === "kn" ? "ಹೊಲಗಳು" : "Fields"}
              onClick={() => navigate("fields")}
            />
            <BigQuickAction
              icon={CloudSun}
              label={t("nav.weather")}
              sub={locale === "kn" ? "ಹವಾಮಾನ" : "Weather"}
              onClick={() => navigate("weather")}
            />
          </div>
        </motion.div>

        {/* Voice Assistant promo card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, rotateY: 10 }}
          animate={{ opacity: 1, scale: 1, rotateY: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformStyle: "preserve-3d", transformPerspective: 1000 }}
        >
          <Tilt3D intensity={8} className="h-full">
            <div className="relative h-full rounded-2xl bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground shadow-xl overflow-hidden">
              <FloatingBadge className="absolute top-3 right-3 px-2 py-1 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                New
              </FloatingBadge>
              <motion.div
                animate={{ scale: [1, 1.08, 1], boxShadow: ["0 0 0 0 rgba(255,255,255,0.5)", "0 0 0 16px rgba(255,255,255,0)", "0 0 0 0 rgba(255,255,255,0)"] }}
                transition={{ duration: 2.4, repeat: Infinity }}
                className="w-14 h-14 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mb-4"
              >
                <Mic className="w-7 h-7" />
              </motion.div>
              <h3 className="text-lg font-bold mb-1">{t("voice.title")}</h3>
              <p className="text-xs opacity-90 mb-4">{t("voice.subtitle")}</p>
              <MagneticButton
                onClick={() => navigate("assistant")}
                className="inline-flex items-center px-3 h-9 rounded-md bg-white text-primary text-xs font-bold shadow"
              >
                <Mic className="w-3.5 h-3.5 mr-1" />
                {t("voice.listen")}
              </MagneticButton>
            </div>
          </Tilt3D>
        </motion.div>
      </div>

      {/* Weather alert */}
      {weatherAlert && (
        <Alert
          variant={weatherAlert.level === "high" ? "destructive" : "default"}
          className="border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800"
        >
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{t("dashboard.weatherAlert.title")} — {weatherAlert.field.fieldName}</AlertTitle>
          <AlertDescription>{weatherAlert.summary}</AlertDescription>
        </Alert>
      )}

      {/* Stat cards — Nike-style bold numbers with 3D tilt */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <StatCard3D
          icon={MapIcon}
          label={t("dashboard.stat.fields")}
          value={fields === null ? null : String(totalFields)}
          onClick={() => navigate("fields")}
        />
        <StatCard3D
          icon={ScanIcon}
          label={t("dashboard.stat.scans")}
          value={scans === null ? null : String(totalScans)}
          onClick={() => navigate("history")}
        />
        <StatCard3D
          icon={Leaf}
          label={t("dashboard.stat.healthy")}
          value={analytics === null ? null : String(healthyScans)}
        />
        <StatCard3D
          icon={AlertTriangle}
          label={t("dashboard.stat.alerts")}
          value={weatherAlert ? "1" : "0"}
          accent={weatherAlert ? "warning" : undefined}
          onClick={() => navigate("weather")}
        />
      </div>

      {/* Recent activity + Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="w-4 h-4 text-primary" />
              {t("dashboard.recent")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scans === null ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : scans.length === 0 ? (
              <EmptyState
                title={t("dashboard.noActivity")}
                cta={t("dashboard.openScanner")}
                onCta={() => navigate("scanner")}
              />
            ) : (
              <ul className="divide-y divide-border max-h-96 overflow-y-auto scroll-thin">
                {scans.slice(0, 12).map((scan) => (
                  <li key={scan.id}>
                    <button
                      onClick={() => navigate("results", { scanId: scan.id })}
                      className="w-full flex items-center gap-3 py-3 px-1 text-left hover:bg-muted/40 rounded-md"
                    >
                      <div className="w-12 h-12 rounded-md bg-secondary overflow-hidden shrink-0 flex items-center justify-center">
                        {scan.imagePath ? (
                          <img
                            src={scan.imagePath}
                            alt={scan.cropType}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Leaf className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {scan.predictedClass?.replace(/___/g, " — ") ||
                            scan.predictionStatus}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {scan.cropType} · {formatRelative(scan.createdAt, locale)}
                        </div>
                      </div>
                      <StatusBadge status={scan.predictionStatus} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="w-4 h-4 text-primary" />
              {t("analytics.scansPerDay")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics === null ? (
              <Skeleton className="h-40 w-full" />
            ) : analytics.scansPerDay.length === 0 ? (
              <EmptyState title={t("dashboard.noActivity")} />
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={analytics.scansPerDay} margin={{ top: 4, right: 4, bottom: 0, left: -28 }}>
                  <defs>
                    <linearGradient id="scansGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.55 0.13 150)" stopOpacity={0.6} />
                      <stop offset="100%" stopColor="oklch(0.55 0.13 150)" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.9 0.015 150)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10 }}
                    tickFormatter={(s: string) => s.slice(5)}
                    stroke="oklch(0.6 0.02 150)"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} stroke="oklch(0.6 0.02 150)" />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      background: "white",
                      border: "1px solid oklch(0.9 0.015 150)",
                      borderRadius: 6,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="oklch(0.42 0.09 150)"
                    strokeWidth={2}
                    fill="url(#scansGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick links to fields */}
      {fields && fields.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                <MapIcon className="w-4 h-4 text-primary" />
                {t("dashboard.allFields")}
              </span>
              <Button size="sm" variant="ghost" onClick={() => navigate("fields")}>
                {t("nav.fields")}
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {fields.slice(0, 6).map((f, i) => (
                <RevealOnScroll key={f.id} delay={i * 0.05}>
                  <button
                    onClick={() => navigate("history", { fieldId: f.id })}
                    className="w-full text-left rounded-lg border border-border bg-card p-3 hover:border-primary/40 hover:shadow-sm transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-medium truncate">{f.fieldName}</div>
                      <Badge variant="secondary" className="shrink-0">{f.cropType}</Badge>
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <ScanIcon className="w-3 h-3" />
                        {f.scanCount ?? 0} {t("fields.card.scans")}
                      </span>
                      {f.growthStage && (
                        <span className="inline-flex items-center gap-1">
                          <Leaf className="w-3 h-3" />
                          {f.growthStage}
                        </span>
                      )}
                    </div>
                  </button>
                </RevealOnScroll>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function BigQuickAction({
  icon: Icon,
  label,
  sub,
  onClick,
  highlight,
}: {
  icon: typeof Mic;
  label: string;
  sub: string;
  onClick: () => void;
  highlight?: boolean;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={
        "rounded-xl p-4 text-left border transition-all flex flex-col gap-1 min-h-[88px] justify-between " +
        (highlight
          ? "bg-gradient-to-br from-primary to-accent text-primary-foreground border-transparent shadow-md"
          : "bg-card border-border hover:border-primary/40 hover:shadow-sm")
      }
    >
      <Icon className="w-6 h-6" />
      <div>
        <div className="text-sm font-bold leading-tight">{label}</div>
        <div className={"text-[10px] " + (highlight ? "opacity-80" : "text-muted-foreground")}>{sub}</div>
      </div>
    </motion.button>
  );
}

function StatCard3D({
  icon: Icon,
  label,
  value,
  onClick,
  accent,
}: {
  icon: typeof Leaf;
  label: string;
  value: string | null;
  onClick?: () => void;
  accent?: "warning";
}) {
  return (
    <Tilt3D intensity={6}>
      <button
        onClick={onClick}
        disabled={!onClick}
        className="text-left w-full rounded-lg border border-border bg-card p-4 hover:border-primary/40 hover:shadow-md transition disabled:cursor-default"
        style={{ transform: "translateZ(0)" }}
      >
        <div className="flex items-center justify-between">
          <div className={"w-9 h-9 rounded-md flex items-center justify-center " + (accent === "warning" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" : "bg-primary/10 text-primary")}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 text-2xl md:text-3xl font-black text-foreground" style={{ transform: "translateZ(15px)" }}>
          {value === null ? <Skeleton className="h-7 w-10" /> : value}
        </div>
        <div className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wide">{label}</div>
      </button>
    </Tilt3D>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; labelKey: string }> = {
    supported: { variant: "default", labelKey: "results.status.supported" },
    uncertain: { variant: "secondary", labelKey: "results.status.uncertain" },
    unsupported: { variant: "secondary", labelKey: "results.status.unsupported" },
    invalid: { variant: "outline", labelKey: "results.status.invalid" },
    model_not_ready: { variant: "outline", labelKey: "results.status.model_not_ready" },
    service_unavailable: { variant: "outline", labelKey: "results.status.service_unavailable" },
    pending: { variant: "outline", labelKey: "results.status.pending" },
  };
  const { t } = useI18n();
  const entry = map[status] ?? map.pending;
  return <Badge variant={entry.variant}>{t(entry.labelKey)}</Badge>;
}

function EmptyState({ title, cta, onCta }: { title: string; cta?: string; onCta?: () => void }) {
  return (
    <div className="text-center py-10 px-4">
      <p className="text-sm text-muted-foreground mb-3">{title}</p>
      {cta && onCta && (
        <Button size="sm" onClick={onCta}>
          {cta}
        </Button>
      )}
    </div>
  );
}
