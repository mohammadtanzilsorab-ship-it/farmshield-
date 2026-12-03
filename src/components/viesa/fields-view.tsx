"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { api, type User, type Field } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Plus,
  MapPin,
  Trash2,
  Edit,
  Camera,
  History,
  Leaf,
  Sprout,
  LocateFixed,
  CalendarDays,
} from "lucide-react";
import { formatDate } from "@/lib/format";

const CROPS = ["Tomato", "Potato", "Corn", "Rice"];
const STAGES = ["Seedling", "Vegetative", "Flowering", "Fruiting", "Maturity", "Post-harvest"];

export function FieldsView({ user }: { user: User }) {
  const { t, locale } = useI18n();
  const { navigate } = useRouter();
  const [fields, setFields] = useState<Field[] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Field | null>(null);

  async function reload() {
    const { fields } = await api.listFields();
    setFields(fields);
  }

  useEffect(() => {
    let cancelled = false;
    api
      .listFields()
      .then(({ fields }) => {
        if (!cancelled) setFields(fields);
      })
      .catch(() => {
        if (!cancelled) setFields([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function openAdd() {
    setEditing(null);
    setDialogOpen(true);
  }
  function openEdit(f: Field) {
    setEditing(f);
    setDialogOpen(true);
  }

  async function onDelete(f: Field) {
    if (!confirm(t("fields.card.deleteConfirm"))) return;
    try {
      await api.deleteField(f.id);
      toast.success("Field deleted.");
      reload();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete field.");
    }
  }

  return (
    <div className="max-w-screen-xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t("fields.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("fields.subtitle")}</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4 mr-1.5" />
          {t("fields.add")}
        </Button>
      </div>

      {fields === null ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      ) : fields.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Sprout className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-foreground mb-1">{t("fields.empty.title")}</h3>
            <p className="text-sm text-muted-foreground mb-4">{t("fields.empty.body")}</p>
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4 mr-1.5" />
              {t("fields.empty.cta")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {fields.map((f) => (
            <Card key={f.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{f.fieldName}</CardTitle>
                    {f.location && (
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" />
                        {f.location}
                      </div>
                    )}
                  </div>
                  <Badge variant="secondary" className="shrink-0">{f.cropType}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-3">
                <div className="text-xs text-muted-foreground space-y-1">
                  <div className="flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5" />
                    {t("fields.form.plantingDate")}: {formatDate(f.plantingDate, locale)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5" />
                    {t("fields.form.growthStage")}: {f.growthStage}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    {f.scanCount ?? 0} {t("fields.card.scans")}
                    {f.lastScan && (
                      <span className="text-muted-foreground/70">
                        · {t("fields.card.lastScan")}: {formatDate(f.lastScan.createdAt, locale)}
                      </span>
                    )}
                  </div>
                </div>
                {f.notes && (
                  <p className="text-xs text-muted-foreground italic line-clamp-2">{f.notes}</p>
                )}
                <div className="mt-auto pt-3 flex items-center gap-2 border-t border-border">
                  <Button
                    size="sm"
                    variant="default"
                    className="flex-1"
                    onClick={() => navigate("scanner", { fieldId: f.id })}
                  >
                    <Camera className="w-3.5 h-3.5 mr-1" />
                    {t("fields.card.scanNow")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("history", { fieldId: f.id })}
                  >
                    <History className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openEdit(f)}
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onDelete(f)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FieldDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSaved={() => {
          setDialogOpen(false);
          reload();
        }}
      />
    </div>
  );
}

function FieldDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Field | null;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [fieldName, setFieldName] = useState("");
  const [cropType, setCropType] = useState<string>("Tomato");
  const [plantingDate, setPlantingDate] = useState("");
  const [growthStage, setGrowthStage] = useState<string>("Vegetative");
  const [location, setLocation] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Reset fields when dialog opens
  useEffect(() => {
    if (!open) return;
    if (editing) {
      setFieldName(editing.fieldName);
      setCropType(editing.cropType);
      setPlantingDate(editing.plantingDate.slice(0, 10));
      setGrowthStage(editing.growthStage);
      setLocation(editing.location || "");
      setLatitude(editing.latitude ? String(editing.latitude) : "");
      setLongitude(editing.longitude ? String(editing.longitude) : "");
      setNotes(editing.notes || "");
    } else {
      setFieldName("");
      setCropType("Tomato");
      setPlantingDate(new Date().toISOString().slice(0, 10));
      setGrowthStage("Vegetative");
      setLocation("");
      setLatitude("");
      setLongitude("");
      setNotes("");
    }
    setError(null);
  }, [open, editing]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError(t("fields.form.location.unsupported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(4));
        setLongitude(pos.coords.longitude.toFixed(4));
      },
      () => setError(t("fields.form.location.denied")),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data: any = {
        fieldName: fieldName.trim(),
        cropType,
        plantingDate,
        growthStage,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
      };
      if (latitude && longitude) {
        data.latitude = parseFloat(latitude);
        data.longitude = parseFloat(longitude);
      }
      if (editing) {
        await api.updateField(editing.id, data);
        toast.success("Field updated.");
      } else {
        await api.createField(data);
        toast.success("Field registered.");
      }
      onSaved();
    } catch (err: any) {
      setError(err.message || "Failed to save field.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? t("fields.form.editTitle") : t("fields.form.title")}</DialogTitle>
          <DialogDescription>{t("fields.subtitle")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fieldName">{t("fields.form.fieldName")}</Label>
            <Input
              id="fieldName"
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              placeholder={t("fields.form.fieldName.placeholder")}
              required
              maxLength={100}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="cropType">{t("fields.form.cropType")}</Label>
              <Select value={cropType} onValueChange={setCropType}>
                <SelectTrigger id="cropType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CROPS.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="growthStage">{t("fields.form.growthStage")}</Label>
              <Select value={growthStage} onValueChange={setGrowthStage}>
                <SelectTrigger id="growthStage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="plantingDate">{t("fields.form.plantingDate")}</Label>
            <Input
              id="plantingDate"
              type="date"
              value={plantingDate}
              onChange={(e) => setPlantingDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">{t("fields.form.location")}</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t("fields.form.location.placeholder")}
              maxLength={120}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="lat">
                {t("fields.form.latitude")} / {t("fields.form.longitude")}
              </Label>
              <Button type="button" size="sm" variant="ghost" onClick={useMyLocation} className="h-7 px-2 text-xs">
                <LocateFixed className="w-3.5 h-3.5 mr-1" />
                {t("fields.form.useMyLocation")}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                id="lat"
                inputMode="decimal"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="12.9716"
              />
              <Input
                inputMode="decimal"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="77.5946"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">{t("fields.form.notes")}</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("fields.form.notes.placeholder")}
              rows={3}
              maxLength={500}
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? t("common.loading") : t("fields.form.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
