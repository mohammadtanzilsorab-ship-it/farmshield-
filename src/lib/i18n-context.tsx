"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { translations, type Locale, SUPPORTED_LOCALES } from "./i18n";

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, fallback?: string) => string;
  supported: Locale[];
  hydrated: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = "farmshield.locale";

export function I18nProvider({ children }: { children: ReactNode }) {
  // Always start with "en" on both server and first client render to
  // avoid hydration mismatches. After mount, read the stored locale.
  const [locale, setLocaleState] = useState<Locale>("en");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Read the stored locale AFTER mount to avoid SSR hydration mismatch.
    // Wrapped in a microtask so we never call setState synchronously in
    // the effect body (React 19 strict rule).
    Promise.resolve().then(() => {
      const stored = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (stored && SUPPORTED_LOCALES.includes(stored)) {
        setLocaleState(stored);
      }
      setHydrated(true);
    });
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, l);
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return (
        translations[locale]?.[key] ??
        translations.en[key] ??
        fallback ??
        key
      );
    },
    [locale],
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, supported: SUPPORTED_LOCALES, hydrated }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

✕Merlin

