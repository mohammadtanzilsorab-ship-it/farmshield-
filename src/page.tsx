"use client";

import { useEffect, useState } from "react";
import { I18nProvider } from "@/lib/i18n-context";
import { RouterProvider, useRouter, type View } from "@/lib/router";
import { api, type User } from "@/lib/api-client";
import { LandingView } from "@/components/views/landing-view";
import { AuthView } from "@/components/views/auth-view";
import { DashboardView } from "@/components/views/dashboard-view";
import { FieldsView } from "@/components/views/fields-view";
import { ScannerView } from "@/components/views/scanner-view";
import { ResultsView } from "@/components/views/results-view";
import { HistoryView } from "@/components/views/history-view";
import { WeatherView } from "@/components/views/weather-view";
import { AssistantView } from "@/components/views/assistant-view";
import { SettingsView } from "@/components/views/settings-view";
import { AppShell } from "@/components/app-shell";

function AppRouter() {
  const { view, navigate } = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userLoading, setUserLoading] = useState(true);

  // Load current user on mount and whenever a view changes.
  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then(({ user }) => {
        if (!cancelled) setUser(user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setUserLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [view]);

  // Public landing page
  if (view === "landing") {
    return <LandingView onEnter={() => navigate(user ? "dashboard" : "signin")} />;
  }

  // Auth views
  if (view === "signin" || view === "register") {
    return (
      <AuthView
        mode={view}
        onAuthed={(u) => {
          setUser(u);
          navigate("dashboard");
        }}
        onSwitchMode={(m) => navigate(m as View)}
      />
    );
  }

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">Loading FarmShield AI…</p>
        </div>
      </div>
    );
  }

  // All remaining views require authentication
  if (!user) {
    return (
      <AuthView
        mode="signin"
        onAuthed={(u) => {
          setUser(u);
          navigate("dashboard");
        }}
        onSwitchMode={(m) => navigate(m as View)}
      />
    );
  }

  return (
    <AppShell user={user} onSignout={async () => {
      await api.logout();
      setUser(null);
      navigate("landing");
    }}>
      {view === "dashboard" && <DashboardView user={user} />}
      {view === "fields" && <FieldsView user={user} />}
      {view === "scanner" && <ScannerView user={user} />}
      {view === "results" && <ResultsView user={user} />}
      {view === "history" && <HistoryView user={user} />}
      {view === "weather" && <WeatherView user={user} />}
      {view === "assistant" && <AssistantView user={user} />}
      {view === "settings" && <SettingsView user={user} />}
    </AppShell>
  );
}

export default function Home() {
  return (
    <I18nProvider>
      <RouterProvider>
        <AppRouter />
      </RouterProvider>
    </I18nProvider>
  );
}
