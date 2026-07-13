"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Bot,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Store,
  Users,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { clearSession, syncSessionCookieFromStorage } from "@/lib/auth-api";
import { WorkspaceProvider } from "@/lib/workspace-context";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/dashboard/reservations", label: "Reservas", icon: CalendarDays },
  { href: "/dashboard/inventory", label: "Inventario", icon: Package },
  { href: "/dashboard/sales", label: "Ventas", icon: ShoppingCart },
  { href: "/dashboard/pos", label: "POS", icon: Store },
  { href: "/dashboard/crm", label: "CRM", icon: Users },
  { href: "/dashboard/automation", label: "Auto", icon: Zap },
  { href: "/dashboard/ai", label: "IA", icon: Bot },
  { href: "/dashboard/analytics", label: "Datos", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Ajustes", icon: Settings },
];

export function DashboardChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [workspaceLabel, setWorkspaceLabel] = useState<string>("Workspace demo");

  useEffect(() => {
    syncSessionCookieFromStorage();
    try {
      const raw = localStorage.getItem("sipply_session");
      if (raw) {
        const s = JSON.parse(raw) as { tenant?: { slug?: string; name?: string } };
        if (s.tenant?.slug) {
          setWorkspaceLabel(s.tenant.name ?? s.tenant.slug);
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  const onLogout = () => {
    clearSession();
    router.push("/login");
    router.refresh();
  };

  return (
    <WorkspaceProvider>
    <div className="flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card/40 backdrop-blur-xl md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-sm font-bold text-accent ring-1 ring-accent/25">
            S
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Sipply</p>
            <p className="text-xs text-muted">{workspaceLabel}</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
          {nav.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
                  active
                    ? "bg-accent/10 font-medium text-foreground ring-1 ring-accent/20"
                    : "text-muted hover:bg-foreground/5 hover:text-foreground",
                )}
              >
                <item.icon className="h-4 w-4 shrink-0 opacity-80" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-3 space-y-2">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted transition hover:bg-foreground/5 hover:text-foreground"
          >
            <LogOut className="h-4 w-4 shrink-0 opacity-80" />
            Cerrar sesión
          </button>
          <div className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-2 py-2">
            <span className="text-xs text-muted">Tema</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border bg-background/80 px-4 backdrop-blur md:hidden">
          <Link href="/dashboard" className="text-sm font-semibold">
            Sipply
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg p-2 text-muted hover:bg-foreground/5 hover:text-foreground"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
            <ThemeToggle />
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-border bg-background/90 px-2 py-2 md:hidden">
          {nav.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 flex-col items-center gap-0.5 rounded-lg px-2.5 py-1.5 text-[10px] font-medium",
                  active ? "bg-accent/15 text-foreground" : "text-muted",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
    </WorkspaceProvider>
  );
}
