"use client";

import { useI18n } from "@/lib/i18n-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Leaf,
  Camera,
  ShieldCheck,
  CloudSun,
  BookOpen,
  History,
  ArrowRight,
  Scan,
  Brain,
  Database,
  Languages,
  Mic,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import {
  Tilt3D,
  KineticHeading,
  ParallaxLayer,
  MagneticButton,
  RevealOnScroll,
  MarqueeStrip,
  FloatingBadge,
} from "@/components/motion-3d";
import { motion } from "framer-motion";

export function LandingView({ onEnter }: { onEnter: () => void }) {
  const { t, locale, setLocale, supported } = useI18n();

  const features = [
    { icon: Brain, key: "1" },
    { icon: Scan, key: "2" },
    { icon: ShieldCheck, key: "3" },
    { icon: CloudSun, key: "4" },
    { icon: BookOpen, key: "5" },
    { icon: History, key: "6" },
  ];

  const steps = [
    { num: "01", key: "1" },
    { num: "02", key: "2" },
    { num: "03", key: "3" },
    { num: "04", key: "4" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-hidden">
      {/* Top bar */}
      <header className="border-b border-border bg-card/60 backdrop-blur sticky top-0 z-20">
        <div className="max-w-screen-xl mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <FloatingBadge className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-md">
              <Leaf className="w-5 h-5" />
            </FloatingBadge>
            <div>
              <div className="text-sm font-semibold leading-tight">{t("brand.name")}</div>
              <div className="text-[10px] text-muted-foreground leading-tight">
                {t("brand.tagline")}
              </div>
            </div>
          </motion.div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {supported.map((l) => (
                <button
                  key={l}
                  onClick={() => setLocale(l)}
                  className={
                    "px-2 py-1 text-xs rounded uppercase font-medium " +
                    (locale === l
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-secondary")
                  }
                >
                  {l}
                </button>
              ))}
            </div>
            <MagneticButton
              onClick={onEnter}
              className="inline-flex items-center px-3 h-9 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              {t("nav.signin")}
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </MagneticButton>
          </div>
        </div>
      </header>

      {/* Hero — Nike-style bold 3D */}
      <section className="relative overflow-hidden border-b border-border">
        {/* Background gradient layers with parallax */}
        <ParallaxLayer
          distance={120}
          className="absolute inset-0 pointer-events-none"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-accent/25" />
          <div
            className="absolute -top-32 -right-24 w-96 h-96 rounded-full bg-primary/20 blur-3xl"
            aria-hidden
          />
          <div
            className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-accent/20 blur-3xl"
            aria-hidden
          />
        </ParallaxLayer>

        {/* Decorative grid lines */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: "60px 60px",
            color: "var(--foreground)",
          }}
        />

        <div className="relative max-w-screen-xl mx-auto px-4 md:px-6 py-20 md:py-32">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary text-secondary-foreground px-3 py-1 text-xs font-medium mb-6"
              >
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                FarmShield AI 2.0 · 21 classes · 4 crops · Voice in EN + ಕನ್ನಡ
              </motion.div>

              <KineticHeading
                text={t("landing.hero.title")}
                className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight text-foreground leading-[0.95]"
              />

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.6 }}
                className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-xl"
              >
                {t("landing.hero.subtitle")}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.6 }}
                className="mt-8 flex flex-wrap gap-3"
              >
                <MagneticButton
                  onClick={onEnter}
                  className="inline-flex items-center px-5 h-12 rounded-lg bg-primary text-primary-foreground text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow"
                >
                  <Mic className="w-4 h-4 mr-2" />
                  {t("landing.hero.cta.primary")}
                </MagneticButton>
                <MagneticButton
                  onClick={() => {
                    document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center px-5 h-12 rounded-lg border border-border bg-card text-foreground text-sm font-semibold hover:bg-muted/40 transition-colors"
                >
                  {t("landing.hero.cta.secondary")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </MagneticButton>
              </motion.div>

              {/* Stat strip — Nike-style bold numbers */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 0.6 }}
                className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4"
              >
                {[
                  { label: "Crops", value: "4" },
                  { label: "Disease classes", value: "21" },
                  { label: "Languages", value: "2" },
                  { label: "Sources cited", value: "8+" },
                ].map((stat, i) => (
                  <Tilt3D
                    key={stat.label}
                    intensity={8}
                    className="rounded-lg border border-border bg-card p-4"
                  >
                    <div
                      className="text-3xl md:text-4xl font-black text-primary"
                      style={{ transform: "translateZ(20px)" }}
                    >
                      {stat.value}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">
                      {stat.label}
                    </div>
                  </Tilt3D>
                ))}
              </motion.div>
            </div>

            {/* Right — floating 3D mock of the mic button */}
            <div className="lg:col-span-5 hidden lg:flex justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.8, rotateY: -20 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformStyle: "preserve-3d", transformPerspective: 1200 }}
              >
                <Tilt3D intensity={18} className="relative">
                  <FloatingBadge>
                    <div className="w-72 h-80 rounded-3xl bg-gradient-to-br from-primary to-accent shadow-2xl flex flex-col items-center justify-center gap-6 p-8 text-primary-foreground">
                      <motion.div
                        animate={{
                          scale: [1, 1.06, 1],
                          boxShadow: [
                            "0 0 0 0 rgba(255,255,255,0.4)",
                            "0 0 0 20px rgba(255,255,255,0)",
                            "0 0 0 0 rgba(255,255,255,0)",
                          ],
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-24 h-24 rounded-full bg-white/20 backdrop-blur flex items-center justify-center"
                      >
                        <Mic className="w-12 h-12" />
                      </motion.div>
                      <div className="text-center">
                        <div className="text-lg font-bold">FarmShield Voice</div>
                        <div className="text-xs opacity-80 mt-1">
                          Tap to speak — English · ಕನ್ನಡ
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-medium">EN</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-medium">ಕನ್ನಡ</span>
                      </div>
                    </div>
                  </FloatingBadge>

                  {/* Floating accent cards */}
                  <motion.div
                    className="absolute -top-6 -left-10 rounded-lg bg-card border border-border px-3 py-2 shadow-lg"
                    animate={{ y: [0, -8, 0], rotate: [-4, 0, -4] }}
                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                    style={{ transform: "translateZ(60px)" }}
                  >
                    <div className="text-[10px] text-muted-foreground">Confidence</div>
                    <div className="text-base font-bold text-primary">91.2%</div>
                  </motion.div>

                  <motion.div
                    className="absolute -bottom-6 -right-10 rounded-lg bg-card border border-border px-3 py-2 shadow-lg"
                    animate={{ y: [0, 8, 0], rotate: [4, 0, 4] }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                    style={{ transform: "translateZ(40px)" }}
                  >
                    <div className="text-[10px] text-muted-foreground">Crop</div>
                    <div className="text-base font-bold text-foreground">Tomato</div>
                  </motion.div>
                </Tilt3D>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Marquee strip */}
        <div className="border-t border-border py-3 bg-card/40">
          <MarqueeStrip
            items={[
              "Predict. Protect. Preserve.",
              "PyTorch · MobileNetV3",
              "PlantVillage · 21 classes",
              "Open-Meteo · Live weather",
              "ICAR · KVK · IIHR · TNAU · IRRI · EPPO · CABI",
              "English · ಕನ್ನಡ",
              "Voice assistant",
            ]}
          />
        </div>
      </section>

      {/* Features */}
      <section className="max-w-screen-xl mx-auto w-full px-4 md:px-6 py-16 md:py-24">
        <RevealOnScroll>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight text-foreground text-center">
            {t("landing.features.title")}
          </h2>
        </RevealOnScroll>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <RevealOnScroll key={f.key} delay={i * 0.06} y={40} rotateX={10}>
                <Tilt3D intensity={6} className="h-full">
                  <Card className="h-full bg-card border-border hover:shadow-xl transition-shadow overflow-hidden">
                    <CardContent className="p-6">
                      <motion.div
                        className="w-12 h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center mb-4 shadow-md"
                        style={{ transform: "translateZ(30px)" }}
                      >
                        <Icon className="w-6 h-6" />
                      </motion.div>
                      <h3 className="text-lg font-bold text-foreground mb-2">
                        {t(`landing.feature.${f.key}.title`)}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {t(`landing.feature.${f.key}.body`)}
                      </p>
                    </CardContent>
                  </Card>
                </Tilt3D>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-secondary/40 border-y border-border">
        <div className="max-w-screen-xl mx-auto w-full px-4 md:px-6 py-16 md:py-24">
          <RevealOnScroll>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight text-foreground text-center">
              {t("landing.how.title")}
            </h2>
          </RevealOnScroll>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {steps.map((s, i) => (
              <RevealOnScroll key={s.key} delay={i * 0.08} y={50} rotateX={12}>
                <Card className="bg-card border-border h-full">
                  <CardContent className="p-6">
                    <div
                      className="text-5xl font-black text-primary/80 mb-3"
                      style={{ transform: "translateZ(20px)" }}
                    >
                      {s.num}
                    </div>
                    <h3 className="text-lg font-bold text-foreground mb-2">
                      {t(`landing.how.${s.key}.title`)}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t(`landing.how.${s.key}.body`)}
                    </p>
                  </CardContent>
                </Card>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* Voice assistant spotlight */}
      <section className="max-w-screen-xl mx-auto w-full px-4 md:px-6 py-16 md:py-24">
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <RevealOnScroll y={40} rotateX={8}>
            <Tilt3D intensity={10}>
              <div className="rounded-2xl bg-gradient-to-br from-primary to-accent p-8 md:p-12 text-primary-foreground shadow-2xl">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                  className="w-20 h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mb-6"
                >
                  <Mic className="w-10 h-10" />
                </motion.div>
                <h3 className="text-2xl md:text-3xl font-black mb-3">
                  Talk to FarmShield. In your language.
                </h3>
                <p className="text-sm opacity-90 leading-relaxed mb-6">
                  Press the mic, ask your question in English or Kannada, and the AI advisor
                  replies with evidence-backed recommendations — then reads the answer aloud.
                </p>
                <MagneticButton
                  onClick={onEnter}
                  className="inline-flex items-center px-4 h-10 rounded-lg bg-white text-primary text-sm font-semibold"
                >
                  Try it now
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </MagneticButton>
              </div>
            </Tilt3D>
          </RevealOnScroll>

          <div>
            <RevealOnScroll delay={0.1}>
              <h2 className="text-3xl md:text-4xl font-black tracking-tight text-foreground">
                Voice-first. <br />
                <span className="text-primary">Built for every farmer.</span>
              </h2>
            </RevealOnScroll>
            <RevealOnScroll delay={0.2}>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                Many farmers in India have limited literacy or prefer to speak in their native
                language. FarmShield Voice Assistant lets them ask crop questions out loud, hear
                the answer spoken back, and act on clear next steps — without typing a word.
              </p>
            </RevealOnScroll>
            <RevealOnScroll delay={0.3}>
              <ul className="mt-6 space-y-3">
                {[
                  { icon: Mic, title: "Press. Speak. Listen.", body: "Microphone button → speech recognition → AI advisor → spoken reply." },
                  { icon: Languages, title: "English + ಕನ್ನಡ", body: "Switch language anytime. Scientific names stay in Latin script." },
                  { icon: ShieldCheck, title: "Trustworthy answers", body: "Recommendations cite ICAR, KVK, TNAU, IRRI, EPPO, CABI — no invented dosages." },
                ].map((item, i) => (
                  <li key={i} className="flex gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <item.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-foreground">{item.title}</div>
                      <div className="text-xs text-muted-foreground">{item.body}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* Tech highlights */}
      <section className="max-w-screen-xl mx-auto w-full px-4 md:px-6 pb-16 md:pb-24">
        <RevealOnScroll>
          <Tilt3D intensity={4}>
            <div className="rounded-2xl border border-border bg-card p-6 md:p-10">
              <div className="flex flex-col md:flex-row items-start gap-6">
                <div className="w-12 h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                  <Database className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl md:text-2xl font-bold text-foreground mb-2">
                    {t("landing.tech.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                    {t("landing.tech.body")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Next.js 16",
                      "TypeScript",
                      "Prisma + SQLite",
                      "FastAPI",
                      "PyTorch",
                      "MobileNetV3",
                      "Open-Meteo",
                      "z-ai SDK · LLM",
                      "z-ai SDK · ASR",
                      "z-ai SDK · TTS",
                      "shadcn/ui",
                      "Recharts",
                      "Framer Motion",
                    ].map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground text-xs font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Tilt3D>
        </RevealOnScroll>
      </section>

      {/* Final CTA */}
      <section className="border-t border-border bg-gradient-to-br from-primary to-accent text-primary-foreground">
        <div className="max-w-screen-xl mx-auto w-full px-4 md:px-6 py-16 md:py-24 text-center">
          <RevealOnScroll>
            <KineticHeading
              text="Predict. Protect. Preserve."
              className="text-4xl md:text-6xl font-black tracking-tight leading-none"
              delay={0.05}
            />
          </RevealOnScroll>
          <RevealOnScroll delay={0.2}>
            <p className="mt-6 text-base md:text-lg opacity-90 max-w-2xl mx-auto">
              Open the dashboard, scan a leaf, or just ask FarmShield Voice.
            </p>
          </RevealOnScroll>
          <RevealOnScroll delay={0.3}>
            <MagneticButton
              onClick={onEnter}
              className="inline-flex items-center px-6 h-12 mt-8 rounded-lg bg-white text-primary text-sm font-bold shadow-lg"
            >
              Open the dashboard
              <ArrowRight className="w-4 h-4 ml-2" />
            </MagneticButton>
          </RevealOnScroll>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/40 py-6 px-4 md:px-6">
        <div className="max-w-screen-xl mx-auto flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </div>
            <div className="text-sm font-semibold">{t("brand.full")}</div>
          </div>
          <p className="text-xs text-muted-foreground max-w-2xl">{t("landing.footer")}</p>
          <div className="text-xs text-muted-foreground/70">
            Sources:{" "}
            <Link className="underline hover:text-foreground" href="https://kvk.icar.gov.in" target="_blank">KVK</Link>
            {" · "}
            <Link className="underline hover:text-foreground" href="https://www.iari.res.in" target="_blank">IARI</Link>
            {" · "}
            <Link className="underline hover:text-foreground" href="https://www.iihr.res.in" target="_blank">IIHR</Link>
            {" · "}
            <Link className="underline hover:text-foreground" href="https://agritech.tnau.ac.in" target="_blank">TNAU</Link>
            {" · "}
            <Link className="underline hover:text-foreground" href="https://www.knowledgebank.irri.org" target="_blank">IRRI</Link>
            {" · "}
            <Link className="underline hover:text-foreground" href="https://gd.eppo.int" target="_blank">EPPO</Link>
            {" · "}
            <Link className="underline hover:text-foreground" href="https://www.cabi.org" target="_blank">CABI</Link>
            {" · "}
            <Link className="underline hover:text-foreground" href="https://open-meteo.com" target="_blank">Open-Meteo</Link>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Languages className="w-3.5 h-3.5" />
            <span>{locale === "en" ? "English" : "ಕನ್ನಡ"}</span>
            <span className="text-muted-foreground/40">·</span>
            <button onClick={onEnter} className="underline hover:text-foreground">
              {t("nav.signin")}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
