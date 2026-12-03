"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n-context";
import { useRouter, type View } from "@/lib/router";
import { api, type User } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Leaf,
  LayoutDashboard,
  Map,
  Camera,
  History,
  CloudSun,
  Settings,
  Menu,
  X,
  LogOut,
  Languages,
  Mic,
} from "lucide-react";

interface NavItem {
  view: View;
  icon: typeof Leaf;
  key: string;
  highlight?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { view: "dashboard", icon: LayoutDashboard, key: "nav.dashboard" },
  { view: "assistant", icon: Mic, key: "nav.assistant", highlight: true },
  { view: "fields", icon: Map, key: "nav.fields" },
  { view: "scanner", icon: Camera, key: "nav.scanner" },
  { view: "history", icon: History, key: "nav.history" },
  { view: "weather", icon: CloudSun, key: "nav.weather" },
  { view: "settings", icon: Settings, key: "nav.settings" },
];

export function AppShell({
  user,
  onSignout,
  children,
}: {
  user: User;
  onSignout: () => Promise<void>;
  children: ReactNode;
}) {
  const { t, locale, setLocale, supported } = useI18n();
  const { view, navigate } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
        <div className="flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-md hover:bg-muted"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              className="flex items-center gap-2"
              onClick={() => navigate("dashboard")}
            >
              <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <Leaf className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-semibold text-foreground leading-tight">
                  {t("brand.name")}
                </div>
                <div className="text-[10px] text-muted-foreground leading-tight">
                  {t("brand.tagline")}
                </div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="gap-1.5 hidden sm:flex"
              onClick={() => {
                const idx = supported.indexOf(locale);
                const next = supported[(idx + 1) % supported.length];
                setLocale(next);
              }}
              aria-label="Switch language"
            >
              <Languages className="w-4 h-4" />
              <span className="text-xs uppercase">{locale}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="hidden sm:inline-flex border-primary/40 text-primary hover:bg-primary/10"
              onClick={() => navigate("assistant")}
            >
              <Mic className="w-4 h-4 mr-1.5" />
              {t("nav.assistant")}
            </Button>
            <Button
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => navigate("scanner")}
            >
              <Camera className="w-4 h-4 mr-1.5" />
              {t("dashboard.quickScan")}
            </Button>
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-border">
              <div className="text-right">
                <div className="text-sm font-medium leading-tight">{user.name}</div>
                <div className="text-xs text-muted-foreground leading-tight">
                  {user.email}
                </div>
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={onSignout} aria-label={t("nav.signout")}>
              <LogOut className="w-4 h-4" />
              <span className="sr-only">{t("nav.signout")}</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 w-full">
        {/* Sidebar (desktop) */}
        <aside className="hidden lg:flex w-60 flex-col border-r border-border bg-card/40 py-6 px-3">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.view;
              return (
                <button
                  key={item.view}
                  onClick={() => navigate(item.view)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors relative",
                    active
                      ? "bg-primary text-primary-foreground"
                      : item.highlight
                        ? "text-primary bg-primary/10 hover:bg-primary/20"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {t(item.key)}
                  {item.highlight && !active && (
                    <span className="ml-auto text-[9px] uppercase tracking-wider bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">
                      New
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="mt-auto pt-6 border-t border-border">
            <div className="px-3 py-2">
              <div className="text-xs text-muted-foreground mb-1">
                {t("settings.language")}
              </div>
              <div className="flex gap-1">
                {supported.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLocale(l)}
                    className={cn(
                      "px-2 py-1 text-xs rounded uppercase font-medium",
                      locale === l
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-secondary",
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <Link
              href="/api/health"
              target="_blank"
              className="block px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
            >
              API health →
            </Link>
          </div>
        </aside>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div
            className="lg:hidden fixed inset-0 z-30 bg-black/40"
            onClick={() => setMobileOpen(false)}
          >
            <aside
              className="absolute left-0 top-16 bottom-0 w-64 bg-card border-r border-border p-4 shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = view === item.view;
                  return (
                    <button
                      key={item.view}
                      onClick={() => {
                        navigate(item.view);
                        setMobileOpen(false);
                      }}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {t(item.key)}
                    </button>
                  );
                })}
              </nav>
              <div className="mt-6 pt-4 border-t border-border">
                <div className="px-3 py-2 text-xs text-muted-foreground">
                  {user.name} · {user.email}
                </div>
                <div className="flex gap-1 px-3">
                  {supported.map((l) => (
                    <button
                      key={l}
                      onClick={() => setLocale(l)}
                      className={cn(
                        "px-2 py-1 text-xs rounded uppercase font-medium",
                        locale === l
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Main */}
        <main className="flex-1 min-w-0 px-4 md:px-6 lg:px-8 py-6">{children}</main>
      </div>

      {/* Footer (sticky) */}
      <footer className="border-t border-border bg-card/40 py-4 px-4 md:px-6 text-xs text-muted-foreground">
        <div className="max-w-screen-xl mx-auto flex flex-col md:flex-row justify-between gap-2">
          <div>
            {t("brand.full")} · {t("landing.footer")}
          </div>
          <div className="text-muted-foreground/70">
            Open-Meteo · ICAR · KVK · IIHR · TNAU · IRRI · EPPO · CABI
          </div>
        </div>
      </footer>
    </div>
  );
}
