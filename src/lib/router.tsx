"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";

export type View =
  | "landing"
  | "signin"
  | "register"
  | "dashboard"
  | "fields"
  | "scanner"
  | "results"
  | "history"
  | "weather"
  | "assistant"
  | "settings";

interface RouterState {
  view: View;
  params: Record<string, string>;
  navigate: (view: View, params?: Record<string, string>) => void;
}

const RouterContext = createContext<RouterState | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>("landing");
  const [params, setParams] = useState<Record<string, string>>({});

  const navigate = useCallback(
    (next: View, nextParams: Record<string, string> = {}) => {
      setView(next);
      setParams(nextParams);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    },
    [],
  );

  return (
    <RouterContext.Provider value={{ view, params, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter must be used inside RouterProvider");
  return ctx;
}

✕Merlin

