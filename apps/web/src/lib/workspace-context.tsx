"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiJson } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";

const CACHE_KEY = "sipply_workspace_currency";

export const WORKSPACE_UPDATED_EVENT = "sipply-workspace-updated";

type WorkspaceSnapshot = {
  currency: string;
  timezone: string;
};

type WorkspaceContextValue = {
  currency: string;
  timezone: string;
  loading: boolean;
  formatMoney: (amount: number) => string;
  refresh: () => Promise<void>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function readCachedCurrency(): string {
  if (typeof window === "undefined") return "EUR";
  return localStorage.getItem(CACHE_KEY) ?? "EUR";
}

function writeCachedCurrency(currency: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CACHE_KEY, currency);
}

export function notifyWorkspaceUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(WORKSPACE_UPDATED_EVENT));
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>({
    currency: readCachedCurrency(),
    timezone: "Europe/Madrid",
  });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const ws = await apiJson<{
        settings: { currency: string; timezone: string };
      }>("/workspace");
      const currency = ws.settings.currency || "EUR";
      writeCachedCurrency(currency);
      setSnapshot({
        currency,
        timezone: ws.settings.timezone || "Europe/Madrid",
      });
    } catch {
      /* mantener último valor en caché */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onUpdate = () => void refresh();
    window.addEventListener(WORKSPACE_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(WORKSPACE_UPDATED_EVENT, onUpdate);
  }, [refresh]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      currency: snapshot.currency,
      timezone: snapshot.timezone,
      loading,
      formatMoney: (amount: number) => formatMoney(amount, snapshot.currency),
      refresh,
    }),
    [snapshot, loading, refresh],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace debe usarse dentro de WorkspaceProvider.");
  }
  return ctx;
}
