"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { api, type User, type Field } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Camera,
  Upload,
  Image as ImageIcon,
  X,
  Loader2,
  Info,
  Scan,
} from "lucide-react";

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ScannerView({ user }: { user: User }) {
  const { t } = useI18n();
  const { navigate, params } = useRouter();
  const [fields, setFields] = useState<Field[] | null>(null);
  const [fieldId, setFieldId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api
      .listFields()
      .then(({ fields }) => {
        setFields(fields);
        // Preselect field from router params if provided
        const preselected = params.fieldId && fields.some((f) => f.id === params.fieldId);
        if (preselected) setFieldId(params.fieldId!);
        else if (fields.length > 0) setFieldId(fields[0].id);
      })
      .catch(() => setFields([]));
  }, [params.fieldId]);

  // Clean up preview URL on unmount / file change
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => stopCamera();
  }, []);

  function onFileSelected(f: File | null | undefined) {
    setError(null);
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setError(t("scanner.error.tooLarge"));
      return;
    }
    if (!ACCEPTED_TYPES.includes(f.type)) {
      setError(t("scanner.error.format"));
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    onFileSelected(f);
  }

  async function openCamera() {
    setError(null);
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      setCameraOpen(false);
      setError(
        err?.name === "NotAllowedError"
          ? "Camera permission denied."
          : "Camera unavailable on this device.",
      );
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

  function capture() {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 1024;
    canvas.height = videoRef.current.videoHeight || 1024;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const f = new File([blob], "capture.jpg", { type: "image/jpeg" });
        onFileSelected(f);
        stopCamera();
      },
      "image/jpeg",
      0.9,
    );
  }

  function clearFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setError(null);
  }

  async function analyze() {
    setError(null);
    if (!fieldId) {
      setError(t("scanner.error.noField"));
      return;
    }
    if (!file) {
      setError(t("scanner.error.noImage"));
      return;
    }
    setAnalyzing(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("fieldId", fieldId);
      const { scan } = await api.createScan(form);
      toast.success("Analysis complete.");
      navigate("results", { scanId: scan.id });
    } catch (err: any) {
      setError(err.message || "Analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="max-w-screen-xl mx-auto w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t("scanner.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("scanner.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left: image capture */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Scan className="w-4 h-4 text-primary" />
                {t("scanner.drop.title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!cameraOpen ? (
                previewUrl ? (
                  <div className="relative rounded-lg overflow-hidden border border-border bg-muted">
                    <img
                      src={previewUrl}
                      alt="Selected leaf"
                      className="w-full max-h-[420px] object-contain bg-black/5"
                    />
                    <button
                      onClick={clearFile}
                      className="absolute top-2 right-2 rounded-md bg-black/60 text-white p-1.5 hover:bg-black/80"
                      aria-label="Remove image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onDrop={onDrop}
                    onDragOver={(e) => e.preventDefault()}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition min-h-[260px] flex flex-col items-center justify-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-foreground">{t("scanner.drop.title")}</p>
                    <p className="text-xs text-muted-foreground mt-1">{t("scanner.drop.body")}</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ACCEPTED_TYPES.join(",")}
                      className="hidden"
                      onChange={(e) => onFileSelected(e.target.files?.[0])}
                    />
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div className="rounded-lg overflow-hidden bg-black aspect-video max-h-[420px]">
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                      autoPlay
                      playsInline
                      muted
                    />
                  </div>
                  <div className="flex justify-center gap-2">
                    <Button onClick={capture}>
                      <Camera className="w-4 h-4 mr-1.5" />
                      {t("scanner.capture")}
                    </Button>
                    <Button variant="outline" onClick={stopCamera}>
                      {t("common.cancel")}
                    </Button>
                  </div>
                </div>
              )}

              {!cameraOpen && !previewUrl && (
                <div className="mt-4 flex flex-col sm:flex-row gap-2 justify-center">
                  <Button variant="outline" onClick={openCamera}>
                    <Camera className="w-4 h-4 mr-1.5" />
                    {t("scanner.camera")}
                  </Button>
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                    <ImageIcon className="w-4 h-4 mr-1.5" />
                    {t("scanner.drop.body")}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Alert className="border-primary/30 bg-primary/5">
            <Info className="h-4 w-4 text-primary" />
            <AlertDescription className="text-xs text-muted-foreground">
              {t("scanner.tip")}
            </AlertDescription>
          </Alert>
        </div>

        {/* Right: field + analyze */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("scanner.selectField")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="field">{t("scanner.selectField")}</Label>
                {fields === null ? (
                  <Skeleton className="h-10 w-full" />
                ) : fields.length === 0 ? (
                  <Alert>
                    <AlertDescription className="text-xs">
                      {t("fields.empty.body")}{" "}
                      <Button
                        size="sm"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => {
                          const event = new CustomEvent("farmshield:nav-fields");
                          window.dispatchEvent(event);
                          navigate("fields");
                        }}
                      >
                        {t("fields.add")}
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Select value={fieldId} onValueChange={setFieldId}>
                    <SelectTrigger id="field">
                      <SelectValue placeholder={t("scanner.selectField")} />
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
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertTitle>{t("common.error")}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                className="w-full"
                size="lg"
                disabled={analyzing || !file || !fieldId}
                onClick={analyze}
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t("scanner.analyzing")}
                  </>
                ) : (
                  <>
                    <Scan className="w-4 h-4 mr-2" />
                    {t("scanner.analyze")}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Health of the inference pipeline */}
          <PipelineStatusCard />
        </div>
      </div>
    </div>
  );
}

function PipelineStatusCard() {
  const { t } = useI18n();
  const [health, setHealth] = useState<{
    status: string;
    components?: { ai_inference: { status: string; model_ready: boolean; model_version: string | null } };
  } | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  const ai = health?.components?.ai_inference;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Pipeline status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Web</span>
          <span className="text-foreground font-medium">{health?.status ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">AI inference service</span>
          <span className={"font-medium " + (ai?.status === "ok" ? "text-primary" : "text-amber-600")}>
            {ai?.status ?? "—"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Model ready</span>
          <span className={"font-medium " + (ai?.model_ready ? "text-primary" : "text-amber-600")}>
            {ai ? (ai.model_ready ? "Yes" : "No — awaiting training") : "—"}
          </span>
        </div>
        {ai?.model_version && (
          <div className="text-[10px] text-muted-foreground/80 break-all pt-1 border-t border-border mt-2">
            {ai.model_version}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
