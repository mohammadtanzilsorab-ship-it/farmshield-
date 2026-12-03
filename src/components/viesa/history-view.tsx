"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { api, type User, type Field, type Scan } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatDateTime, formatPercent, displayClassName } from "@/lib/format";
import { History as HistoryIcon, Camera, Leaf, ArrowRight } from "lucide-react";

export function HistoryView({ user }: { user: User }) {
  const { t, locale } = useI18n();
  const { params, navigate } = useRouter();
  const [fields, setFields] = useState<Field[] | null>(null);
  const [fieldId, setFieldId] = useState<string>(params.fieldId || "");
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listFields()
      .then(({ fields }) => {
        setFields(fields);
        const initial =
          params.fieldId && fields.some((f) => f.id === params.fieldId)
            ? params.fieldId!
            : fields[0]?.id || "";
        setFieldId(initial);
      })
      .catch(() => setFields([]));
  }, [params.fieldId]);

  useEffect(() => {
    if (!fieldId) {
      Promise.resolve().then(() => {
        setScans([]);
        setLoading(false);
      });
      return;
    }
    let cancelled = false;
    Promise.resolve().then(() => setLoading(true));
    api
      .listScansForField(fieldId)
      .then((res) => {
        if (!cancelled) {
          setScans(res.scans);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setScans([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fieldId]);

  const currentField = fields?.find((f) => f.id === fieldId);

  return (
    <div className="max-w-screen-xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t("history.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("history.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          {fields && fields.length > 0 && (
            <Select value={fieldId} onValueChange={setFieldId}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder={t("history.selectField")} />
              </SelectTrigger>
              <SelectContent>
                {fields.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.fieldName} · {f.cropType}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button onClick={() => navigate("scanner", { fieldId })}>
            <Camera className="w-4 h-4 mr-1.5" />
            {t("fields.card.scanNow")}
          </Button>
        </div>
      </div>

      {currentField && (
        <Card>
          <CardContent className="py-4 flex flex-wrap items-center gap-3 text-sm">
            <Leaf className="w-4 h-4 text-primary" />
            <span className="font-medium">{currentField.fieldName}</span>
            <Badge variant="secondary">{currentField.cropType}</Badge>
            <span className="text-muted-foreground">{currentField.growthStage}</span>
            {currentField.location && (
              <span className="text-muted-foreground">{currentField.location}</span>
            )}
          </CardContent>
        </Card>
      )}

      {fields === null ? (
        <Skeleton className="h-64 w-full" />
      ) : fields.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <HistoryIcon className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-3">{t("fields.empty.body")}</p>
            <Button onClick={() => navigate("fields")}>
              {t("fields.empty.cta")}
            </Button>
          </CardContent>
        </Card>
      ) : loading ? (
        <Skeleton className="h-64 w-full" />
      ) : !scans || scans.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Camera className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-3">{t("history.empty")}</p>
            <Button onClick={() => navigate("scanner", { fieldId })}>
              <Camera className="w-4 h-4 mr-1.5" />
              {t("fields.card.scanNow")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {scans.map((scan) => (
            <button
              key={scan.id}
              onClick={() => navigate("results", { scanId: scan.id })}
              className="w-full text-left"
            >
              <Card className="hover:border-primary/40 hover:shadow-sm transition">
                <CardContent className="py-4 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-md overflow-hidden bg-muted shrink-0">
                    <img
                      src={scan.imagePath}
                      alt={scan.cropType}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-foreground truncate">
                        {scan.predictedClass ? displayClassName(scan.predictedClass) : scan.predictionStatus}
                      </span>
                      <StatusBadge status={scan.predictionStatus} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(scan.createdAt, locale)}
                      {scan.confidence !== null && (
                        <> · {t("results.confidence")}: {formatPercent(scan.confidence)}</>
                      )}
                      {scan.advisory && (
                        <> · {scan.advisory.advisoryStatus}</>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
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
