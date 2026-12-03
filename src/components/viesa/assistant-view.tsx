"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useRouter } from "@/lib/router";
import { api, type Field, type AdvisorySource } from "@/lib/api-client";
import { SUGGESTED_QUESTIONS_EN, SUGGESTED_QUESTIONS_KN } from "@/lib/advisor-shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Square,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  ExternalLink,
  Trash2,
  Camera,
  CloudSun,
  Map as MapIcon,
  Bot,
  User as UserIcon,
} from "lucide-react";
import { formatRelative } from "@/lib/format";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  sources?: AdvisorySource[];
  expertConsultationRecommended?: boolean;
  usedFallback?: boolean;
  spoken?: boolean;
}

// Minimal type for the Web Speech Recognition API (not in lib.dom yet)
interface SpeechRecognitionResultLike {
  0: { transcript: string; confidence: number };
  isFinal: boolean;
  length: number;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [i: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getBrowserSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as SpeechRecognitionCtor | null;
}

function localeToBcp47(locale: "en" | "kn"): string {
  return locale === "kn" ? "kn-IN" : "en-US";
}

export function AssistantView({ user }: { user: { id: string; name: string; email: string } }) {
  const { t, locale, setLocale } = useI18n();
  const { navigate, params } = useRouter();

  const [fields, setFields] = useState<Field[] | null>(null);
  const [fieldId, setFieldId] = useState<string>(params.fieldId || "");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const browserRecRef = useRef<SpeechRecognitionLike | null>(null);
  const interimTextRef = useRef<string>("");
  const audioEleRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load fields + conversation history
  useEffect(() => {
    let cancelled = false;
    api.listFields().then(({ fields }) => {
      if (cancelled) return;
      setFields(fields);
      if (params.fieldId && fields.some((f) => f.id === params.fieldId)) {
        setFieldId(params.fieldId);
      } else if (fields[0]) {
        setFieldId(fields[0].id);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [params.fieldId]);

  // Welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: locale === "kn" ? t("voice.welcomeKn") : t("voice.welcome"),
          createdAt: new Date().toISOString(),
        },
      ]);
    }
  }, [locale, messages.length, t]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages, thinking]);

  // Stop everything on unmount
  useEffect(() => {
    return () => {
      stopBrowserSpeech();
      stopMediaRecorder();
      stopAudioPlayback();
    };
  }, []);

  function stopBrowserSpeech() {
    if (browserRecRef.current) {
      try {
        browserRecRef.current.onresult = null;
        browserRecRef.current.onerror = null;
        browserRecRef.current.onend = null;
        browserRecRef.current.abort();
      } catch {}
      browserRecRef.current = null;
    }
    setListening(false);
  }

  function stopMediaRecorder() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    setRecording(false);
  }

  function stopAudioPlayback() {
    if (audioEleRef.current) {
      audioEleRef.current.pause();
      audioEleRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingId(null);
  }

  // ---- Send a message to the advisor ----
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || thinking) return;
      setError(null);
      setInput("");

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setThinking(true);

      try {
        const history = messages
          .filter((m) => m.id !== "welcome")
          .slice(-8)
          .map((m) => ({
            role: m.role,
            content: m.content,
            createdAt: m.createdAt,
          }));

        const res = await api.askAdvisor({
          message: trimmed,
          locale,
          fieldId: fieldId || undefined,
          history,
        });

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          createdAt: new Date().toISOString(),
          sources: res.sources,
          expertConsultationRecommended: res.expertConsultationRecommended,
          usedFallback: res.usedFallback,
        };
        setMessages((prev) => [...prev, assistantMsg]);

        // Auto-play the response if not muted
        if (!muted) {
          setTimeout(() => speakMessage(assistantMsg), 300);
        }
      } catch (err: any) {
        setError(err.message || "Advisor failed.");
        toast.error(err.message || "Advisor failed.");
      } finally {
        setThinking(false);
      }
    },
    [thinking, messages, locale, fieldId, muted],
  );

  // ---- Speech-to-text (browser first, server fallback) ----
  async function startListening() {
    setError(null);
    stopAudioPlayback();

    const Ctor = getBrowserSpeechRecognition();
    if (Ctor) {
      // Use browser SpeechRecognition (supports kn-IN via OS voices)
      const rec = new Ctor();
      rec.lang = localeToBcp47(locale);
      rec.continuous = false;
      rec.interimResults = true;
      interimTextRef.current = "";

      rec.onstart = () => setListening(true);
      rec.onerror = (e: any) => {
        setListening(false);
        const errType = e?.error || "unknown";
        if (errType === "not-allowed" || errType === "service-not-allowed") {
          setError(t("voice.micDenied"));
        } else if (errType === "no-speech") {
          // Silent — just stopped listening
        } else {
          setError(`Speech recognition error: ${errType}`);
        }
      };
      rec.onresult = (e: SpeechRecognitionEventLike) => {
        let interim = "";
        let final = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) final += r[0].transcript;
          else interim += r[0].transcript;
        }
        interimTextRef.current = final || interim;
        setInput(interimTextRef.current);
      };
      rec.onend = () => {
        setListening(false);
        const finalText = interimTextRef.current.trim();
        if (finalText) {
          sendMessage(finalText);
        }
      };

      browserRecRef.current = rec;
      try {
        rec.start();
      } catch (err: any) {
        setError(t("voice.micDenied"));
        setListening(false);
      }
      return;
    }

    // Fallback: MediaRecorder → server /api/voice/transcribe
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t("voice.micUnsupported"));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const mr = new MediaRecorder(stream, { mimeType: mime });
      audioChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        setRecording(false);
        stream.getTracks().forEach((tr) => tr.stop());
        if (audioChunksRef.current.length === 0) return;
        const blob = new Blob(audioChunksRef.current, { type: mime });
        try {
          const res = await api.transcribeAudio(blob, locale);
          if (res.text && res.text.trim()) {
            sendMessage(res.text.trim());
          } else if (res.provider === "none") {
            setError(t("voice.transcribeFailed"));
          }
        } catch (err: any) {
          setError(err.message || t("voice.transcribeFailed"));
        }
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch (err: any) {
      if (err?.name === "NotAllowedError") {
        setError(t("voice.micDenied"));
      } else {
        setError(t("voice.micUnsupported"));
      }
    }
  }

  function stopListening() {
    if (browserRecRef.current) {
      try {
        browserRecRef.current.stop();
      } catch {}
      return;
    }
    stopMediaRecorder();
  }

  // ---- Text-to-speech ----
  async function speakMessage(msg: ChatMessage) {
    if (msg.role !== "assistant") return;
    if (playingId === msg.id) {
      stopAudioPlayback();
      return;
    }
    stopAudioPlayback();

    // For Kannada, prefer browser SpeechSynthesis (better Indic voice coverage).
    // For English, try server TTS first; if it fails, fall back to browser.
    const useBrowserTTS =
      locale === "kn" ||
      (typeof window !== "undefined" && !("speechSynthesis" in window) === false && locale === "kn");

    if (useBrowserTTS && typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(msg.content);
      utter.lang = localeToBcp47(locale);
      utter.rate = 1.0;
      // Try to find a matching voice
      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) => v.lang === localeToBcp47(locale)) ||
        voices.find((v) => v.lang.startsWith(locale === "kn" ? "kn" : "en"));
      if (match) utter.voice = match;
      utter.onstart = () => setPlayingId(msg.id);
      utter.onend = () => setPlayingId(null);
      utter.onerror = () => {
        setPlayingId(null);
        toast.error(t("voice.ttsFailed"));
      };
      window.speechSynthesis.speak(utter);
      return;
    }

    // Server TTS for English
    try {
      const blob = await api.speak(msg.content, locale);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onplay = () => setPlayingId(msg.id);
      audio.onended = () => {
        setPlayingId(null);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlayingId(null);
        URL.revokeObjectURL(url);
        toast.error(t("voice.ttsFailed"));
      };
      audioEleRef.current = audio;
      await audio.play();
    } catch (err: any) {
      // Fall back to browser TTS
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(msg.content);
        utter.lang = localeToBcp47(locale);
        utter.onstart = () => setPlayingId(msg.id);
        utter.onend = () => setPlayingId(null);
        window.speechSynthesis.speak(utter);
      } else {
        toast.error(err?.message || t("voice.ttsFailed"));
      }
    }
  }

  const suggestedQuestions = locale === "kn" ? SUGGESTED_QUESTIONS_KN : SUGGESTED_QUESTIONS_EN;

  return (
    <div className="max-w-5xl mx-auto w-full space-y-4 pb-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            {t("voice.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("voice.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <Button
              size="sm"
              variant={locale === "en" ? "default" : "outline"}
              onClick={() => setLocale("en")}
            >
              English
            </Button>
            <Button
              size="sm"
              variant={locale === "kn" ? "default" : "outline"}
              onClick={() => setLocale("kn")}
            >
              ಕನ್ನಡ
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Field selector + quick actions */}
      <Card>
        <CardContent className="py-3 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[180px]">
            {fields === null ? (
              <Skeleton className="h-9 w-full" />
            ) : fields.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("voice.noField")}</p>
            ) : (
              <Select value={fieldId} onValueChange={setFieldId}>
                <SelectTrigger className="h-9">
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
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate("scanner", { fieldId })}>
              <Camera className="w-3.5 h-3.5 mr-1" />
              {t("voice.quickAction.scan")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("weather", { fieldId })}>
              <CloudSun className="w-3.5 h-3.5 mr-1" />
              {t("voice.quickAction.weather")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("fields")}>
              <MapIcon className="w-3.5 h-3.5 mr-1" />
              {t("voice.quickAction.fields")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Chat surface */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Bot className="w-4 h-4 text-primary" />
              {t("voice.assistant")}
              {fieldId && fields?.find((f) => f.id === fieldId) && (
                <Badge variant="secondary" className="ml-2 text-[10px] font-normal">
                  {t("voice.connectedField")}: {fields?.find((f) => f.id === fieldId)?.fieldName}
                </Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0"
                onClick={() => {
                  setMuted((m) => !m);
                  if (!muted) stopAudioPlayback();
                }}
                aria-label={muted ? t("voice.unmute") : t("voice.mute")}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0"
                onClick={() => {
                  stopAudioPlayback();
                  setMessages([
                    {
                      id: "welcome",
                      role: "assistant",
                      content: locale === "kn" ? t("voice.welcomeKn") : t("voice.welcome"),
                      createdAt: new Date().toISOString(),
                    },
                  ]);
                }}
                aria-label={t("voice.clear")}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Messages */}
          <div
            ref={scrollRef}
            className="max-h-[460px] min-h-[280px] overflow-y-auto scroll-thin p-4 space-y-3"
          >
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className={
                    "flex gap-2.5 " +
                    (msg.role === "user" ? "flex-row-reverse" : "flex-row")
                  }
                >
                  <div
                    className={
                      "w-8 h-8 rounded-full shrink-0 flex items-center justify-center " +
                      (msg.role === "user"
                        ? "bg-secondary text-secondary-foreground"
                        : "bg-primary text-primary-foreground")
                    }
                  >
                    {msg.role === "user" ? (
                      <UserIcon className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                  </div>
                  <div
                    className={
                      "max-w-[78%] rounded-2xl px-4 py-2.5 " +
                      (msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-secondary/70 text-foreground rounded-tl-sm")
                    }
                  >
                    {/* Assistant reply with simple Markdown rendering */}
                    {msg.role === "assistant" ? (
                      <MessageMarkdown text={msg.content} />
                    ) : (
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    )}
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] opacity-70">
                        {formatRelative(msg.createdAt, locale)}
                      </span>
                      {msg.role === "assistant" && msg.id !== "welcome" && (
                        <>
                          <button
                            onClick={() => speakMessage(msg)}
                            className="text-[10px] inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-foreground/10"
                          >
                            {playingId === msg.id ? (
                              <>
                                <Square className="w-2.5 h-2.5" />
                                {t("voice.pause")}
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-2.5 h-2.5" />
                                {t("voice.play")}
                              </>
                            )}
                          </button>
                          {msg.expertConsultationRecommended && (
                            <Badge variant="destructive" className="text-[10px] py-0 px-1.5 h-4">
                              <AlertTriangle className="w-2.5 h-2.5 mr-0.5" />
                              {t("voice.expertNotice")}
                            </Badge>
                          )}
                          {msg.usedFallback && (
                            <span className="text-[10px] text-amber-600 dark:text-amber-400">
                              {t("voice.fallbackNote")}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    {/* Sources */}
                    {msg.role === "assistant" && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-foreground/10">
                        <div className="text-[10px] text-muted-foreground mb-1">
                          {t("voice.sources")}
                        </div>
                        <ul className="space-y-0.5">
                          {msg.sources.map((s, i) => (
                            <li key={i} className="text-[10px]">
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-primary hover:underline"
                              >
                                {s.title}
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                              <span className="text-muted-foreground"> — {s.publisher}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Thinking indicator */}
            <AnimatePresence>
              {thinking && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex gap-2.5 flex-row"
                >
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-secondary/70 rounded-2xl rounded-tl-sm px-4 py-3">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="w-1.5 h-1.5 rounded-full bg-foreground/60"
                          animate={{ y: [0, -4, 0] }}
                          transition={{
                            duration: 0.6,
                            repeat: Infinity,
                            delay: i * 0.15,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Error */}
          {error && (
            <div className="px-4 pb-2">
              <Alert variant="destructive" className="py-2">
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            </div>
          )}

          {/* Suggested questions (only on first turn) */}
          {messages.length <= 1 && !thinking && (
            <div className="px-4 pb-3">
              <div className="text-xs text-muted-foreground mb-2">{t("voice.suggested")}</div>
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(q)}
                    className="text-xs px-3 py-1.5 rounded-full bg-secondary/60 hover:bg-secondary text-foreground border border-border transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input row */}
          <div className="border-t border-border p-3 bg-card/40">
            <div className="flex items-end gap-2">
              {/* Mic button — large, primary action */}
              <motion.button
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.04 }}
                onClick={listening || recording ? stopListening : startListening}
                disabled={thinking}
                className={
                  "relative w-14 h-14 rounded-full flex items-center justify-center shrink-0 shadow-lg transition-colors " +
                  (listening || recording
                    ? "bg-red-500 text-white"
                    : "bg-primary text-primary-foreground hover:bg-primary/90")
                }
                aria-label={listening || recording ? t("voice.stopListening") : t("voice.listen")}
              >
                {(listening || recording) && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-red-400/50"
                    animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                )}
                {listening || recording ? (
                  <MicOff className="w-6 h-6 relative" />
                ) : (
                  <Mic className="w-6 h-6 relative" />
                )}
              </motion.button>

              {/* Text input */}
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                placeholder={
                  listening
                    ? t("voice.listening")
                    : recording
                      ? t("voice.listening")
                      : t("voice.askPlaceholder")
                }
                rows={1}
                className="flex-1 resize-none rounded-2xl border border-border bg-background px-4 py-3 text-sm min-h-[56px] max-h-24 focus:outline-none focus:ring-2 focus:ring-primary/30"
                disabled={thinking}
              />

              {/* Send button */}
              <Button
                size="icon"
                className="w-14 h-14 rounded-full shrink-0 shadow-lg"
                onClick={() => sendMessage(input)}
                disabled={thinking || !input.trim()}
                aria-label={t("voice.send")}
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="text-[10px] text-muted-foreground">
                {listening || recording ? (
                  <span className="inline-flex items-center gap-1 text-red-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    {t("voice.listening")}
                  </span>
                ) : (
                  <span>{locale === "kn" ? "ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ಪ್ರಶ್ನೆ ಕೇಳಿ" : "Ask by voice or text"}</span>
                )}
              </div>
              {locale === "kn" && (
                <div className="text-[10px] text-muted-foreground italic">
                  {t("voice.ttsKannadaNote")}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** Minimal Markdown renderer for advisor replies (bold, bullets, paragraphs). */
function MessageMarkdown({ text }: { text: string }) {
  // Split into lines, then into segments by paragraph
  const lines = text.split(/\n/);
  const blocks: React.ReactNode[] = [];
  let list: React.ReactNode[] = [];

  function flushList() {
    if (list.length === 0) return;
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="list-disc ml-4 my-1 space-y-0.5">
        {list.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>,
    );
    list = [];
  }

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      list.push(<RenderInline key={list.length} text={trimmed.slice(2)} />);
    } else if (trimmed === "") {
      flushList();
    } else {
      flushList();
      blocks.push(
        <p key={`p-${blocks.length}`} className="my-0.5">
          <RenderInline text={trimmed} />
        </p>,
      );
    }
  }
  flushList();

  return <div className="text-sm leading-relaxed">{blocks}</div>;
}

/** Render **bold** spans inline. */
function RenderInline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i} className="font-semibold">
            {p.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
