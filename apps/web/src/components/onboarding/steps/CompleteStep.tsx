"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useOnboardingStore } from "@/lib/onboarding-store";
import {
  BUSINESS_TYPE_OPTIONS,
  ONBOARDING_COUNTRIES,
  TEAM_ROLE_LABELS,
} from "@/components/onboarding/onboarding-data";
import { CURRENCY_OPTIONS } from "@/lib/workspace-options";

type CompleteStepProps = {
  onFinish: () => void;
  isSubmitting: boolean;
};

export function CompleteStep({ onFinish, isSubmitting }: CompleteStepProps) {
  const state = useOnboardingStore();

  const businessLabel =
    BUSINESS_TYPE_OPTIONS.find((b) => b.value === state.businessType)?.label ?? "—";
  const countryLabel = ONBOARDING_COUNTRIES.find((c) => c.code === state.country)?.label ?? state.country;
  const currencyLabel = CURRENCY_OPTIONS.find((c) => c.value === state.currency)?.label ?? state.currency;

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h2 className="text-xl font-semibold tracking-tight">Todo listo</h2>
        <p className="text-sm text-muted">Revisa tu configuración antes de entrar al panel.</p>
      </div>

      <Card className="border-border/80 bg-card/60 shadow-none">
        <CardContent className="space-y-4 pt-6">
          <SummaryRow icon={Building2} label="Negocio">
            <p className="font-medium">{state.businessName || "—"}</p>
            <p className="text-xs text-muted">
              {businessLabel} · {countryLabel} · {currencyLabel}
            </p>
          </SummaryRow>

          <SummaryRow icon={MapPin} label="Sucursal">
            <p className="font-medium">{state.branchName || "—"}</p>
            <p className="text-xs text-muted">
              {state.branchAddress || "—"} · {state.openTime}–{state.closeTime}
            </p>
          </SummaryRow>

          <SummaryRow icon={Users} label="Equipo">
            {state.skippedTeam || state.teamInvites.length === 0 ? (
              <p className="text-sm text-muted">Sin invitaciones por ahora</p>
            ) : (
              <ul className="space-y-1">
                {state.teamInvites.map((invite) => (
                  <li key={invite.email} className="flex flex-wrap items-center gap-2 text-sm">
                    <span>{invite.email}</span>
                    <Badge variant="outline">{TEAM_ROLE_LABELS[invite.role]}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </SummaryRow>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <Button type="button" className="w-full" size="lg" disabled={isSubmitting} onClick={onFinish}>
          {isSubmitting ? "Guardando…" : "Ir al dashboard"}
          {!isSubmitting ? <ArrowRight className="h-4 w-4" /> : null}
        </Button>
        <Button type="button" variant="outline" className="w-full" asChild>
          <Link href="https://sipply.app/tutorial" target="_blank" rel="noopener noreferrer">
            Ver tutorial de 2 minutos
          </Link>
        </Button>
      </div>
    </div>
  );
}

function SummaryRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Building2;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-foreground/5 text-muted">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
        {children}
      </div>
    </div>
  );
}
