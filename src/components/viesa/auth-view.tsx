"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Leaf, Mail, Lock, User as UserIcon, Languages, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import type { View } from "@/lib/router";
import type { User } from "@/lib/api-client";

export function AuthView({
  mode,
  onAuthed,
  onSwitchMode,
}: {
  mode: "signin" | "register";
  onAuthed: (user: User) => void;
  onSwitchMode: (m: View) => void;
}) {
  const { t, locale, setLocale, supported } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = isRegister
        ? await api.register(name.trim(), email.trim().toLowerCase(), password)
        : await api.login(email.trim().toLowerCase(), password);
      toast.success(isRegister ? "Account created." : "Signed in.");
      onAuthed(user);
    } catch (err: any) {
      const msg =
        err?.code === "invalid_credentials"
          ? t("auth.error.invalid_credentials")
          : err?.code === "email_taken"
            ? t("auth.error.email_taken")
            : err?.message || t("auth.error.generic");
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border bg-card/60">
        <div className="max-w-screen-md mx-auto flex h-14 items-center justify-between px-4">
          <button
            onClick={() => onSwitchMode("landing")}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("nav.landing")}
          </button>
          <div className="flex items-center gap-2">
            <Languages className="w-4 h-4 text-muted-foreground" />
            <div className="flex gap-1">
              {supported.map((l) => (
                <button
                  key={l}
                  onClick={() => setLocale(l)}
                  className={
                    "px-2 py-0.5 text-xs rounded uppercase font-medium " +
                    (locale === l
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground")
                  }
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center mb-3">
              <Leaf className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-foreground text-center">
              {isRegister ? t("auth.register.title") : t("auth.signin.title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground text-center">
              {isRegister ? t("auth.register.subtitle") : t("auth.signin.subtitle")}
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {isRegister ? t("auth.register.title") : t("auth.signin.title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4">
                {isRegister && (
                  <div className="space-y-2">
                    <Label htmlFor="name">{t("auth.field.name")}</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="name"
                        className="pl-9"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        required
                        maxLength={80}
                      />
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="email">{t("auth.field.email")}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      className="pl-9"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                      maxLength={254}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">{t("auth.field.password")}</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      className="pl-9"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      required
                      minLength={8}
                      maxLength={128}
                    />
                  </div>
                  {isRegister && (
                    <p className="text-xs text-muted-foreground">{t("auth.field.password.hint")}</p>
                  )}
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertTitle>{t("common.error")}</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading
                    ? t("common.loading")
                    : isRegister
                      ? t("auth.submit.register")
                      : t("auth.submit.signin")}
                </Button>
              </form>

              <div className="mt-4 text-center text-sm">
                {isRegister ? (
                  <button
                    type="button"
                    onClick={() => onSwitchMode("signin")}
                    className="text-muted-foreground hover:text-foreground underline"
                  >
                    {t("auth.have_account")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSwitchMode("register")}
                    className="text-muted-foreground hover:text-foreground underline"
                  >
                    {t("auth.no_account")}
                  </button>
                )}
              </div>
            </CardContent>
          </Card>

          <p className="mt-6 text-xs text-muted-foreground text-center">
            {t("settings.about.body")}
          </p>
        </div>
      </div>
    </div>
  );
}
