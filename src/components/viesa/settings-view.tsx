"use client";

import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { type User } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatDateTime } from "@/lib/format";
import { User as UserIcon, Globe, Info, Languages } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";

export function SettingsView({ user }: { user: User }) {
  const { t, locale, setLocale, supported } = useI18n();
  const { navigate } = useRouter();
  const [health, setHealth] = useState<any>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  return (
    <div className="max-w-screen-xl mx-auto w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t("settings.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("settings.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {/* Account */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-primary" />
              {t("settings.account")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label={t("auth.field.name")} value={user.name} />
            <Row label={t("auth.field.email")} value={user.email} />
            <Row label="User ID" value={<span className="font-mono text-xs">{user.id}</span>} />
            <Row
              label="Account created"
              value={formatDateTime(user.createdAt, locale)}
            />
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              {t("settings.preferences")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex items-center gap-1.5 mb-2 text-sm font-medium">
                <Languages className="w-4 h-4" />
                {t("settings.language")}
              </div>
              <div className="flex gap-2">
                {supported.map((l) => (
                  <Button
                    key={l}
                    variant={locale === l ? "default" : "outline"}
                    onClick={() => setLocale(l)}
                  >
                    {l === "en" ? "English" : "ಕನ್ನಡ (Kannada)"}
                    {locale === l && <Badge variant="secondary" className="ml-2 text-[10px] uppercase">{l}</Badge>}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Scientific disease names are kept in English across all locales so their meaning is never changed by translation.
              </p>
            </div>
            <Separator />
            <div>
              <div className="text-sm font-medium mb-2">Quick navigation</div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => navigate("dashboard")}>
                  {t("nav.dashboard")}
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate("fields")}>
                  {t("nav.fields")}
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate("scanner")}>
                  {t("nav.scanner")}
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate("history")}>
                  {t("nav.history")}
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate("weather")}>
                  {t("nav.weather")}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System health */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Info className="w-4 h-4 text-primary" />
              System health
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {health === null ? (
              <p className="text-muted-foreground">Loading…</p>
            ) : (
              <>
                <Row label="Web server" value={<Badge variant="default">{health.status}</Badge>} />
                <Row
                  label="AI inference"
                  value={
                    <Badge variant={health.components?.ai_inference?.status === "ok" ? "default" : "secondary"}>
                      {health.components?.ai_inference?.status ?? "—"}
                    </Badge>
                  }
                />
                <Row
                  label="Model ready"
                  value={
                    <Badge variant={health.components?.ai_inference?.model_ready ? "default" : "outline"}>
                      {health.components?.ai_inference?.model_ready ? "Yes" : "No — awaiting training"}
                    </Badge>
                  }
                />
                <Row
                  label="Model version"
                  value={<span className="font-mono text-xs">{health.components?.ai_inference?.model_version ?? "—"}</span>}
                />
              </>
            )}
          </CardContent>
        </Card>

        {/* About */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Info className="w-4 h-4 text-primary" />
              {t("settings.about")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground leading-relaxed">{t("settings.about.body")}</p>
            <Separator />
            <div className="text-xs text-muted-foreground">
              <div className="font-medium text-foreground mb-1">Stack</div>
              Next.js 16 · TypeScript · Prisma + SQLite · FastAPI · PyTorch · MobileNetV3 · Open-Meteo · shadcn/ui · Recharts
            </div>
            <div className="text-xs text-muted-foreground">
              <div className="font-medium text-foreground mb-1">Sources</div>
              ICAR-IARI · ICAR-IIHR · ICAR-ATARI KVK · TNAU · IRRI · EPPO · CABI · PlantVillage (Penn State)
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-foreground font-medium text-right text-sm">{value}</span>
    </div>
  );
}
