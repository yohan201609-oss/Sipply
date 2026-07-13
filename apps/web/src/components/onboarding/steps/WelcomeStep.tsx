"use client";

import { cn } from "@/lib/utils";
import type { BusinessType } from "@/lib/onboarding-store";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { BUSINESS_TYPE_OPTIONS } from "@/components/onboarding/onboarding-data";
import { FieldError } from "@/components/onboarding/field-error";

type WelcomeStepProps = {
  userName: string;
  errors: Record<string, string>;
  onClearError?: (field: string) => void;
};

export function WelcomeStep({ userName, errors, onClearError }: WelcomeStepProps) {
  const businessType = useOnboardingStore((s) => s.businessType);
  const setBusinessType = useOnboardingStore((s) => s.setBusinessType);

  const greeting = userName ? `Hola, ${userName}` : "Hola";

  return (
    <div className="space-y-4">
      <div className="space-y-1 text-center">
        <h1 className="text-xl font-semibold tracking-tight">{greeting}</h1>
        <p className="text-sm text-muted">Configuremos Sipply para tu negocio en unos minutos.</p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">¿Qué tipo de negocio tienes?</p>
        <div className="grid grid-cols-2 gap-2">
          {BUSINESS_TYPE_OPTIONS.map((option) => {
            const selected = businessType === option.value;
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setBusinessType(option.value as BusinessType);
                  onClearError?.("businessType");
                }}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-accent/50 bg-accent/10 ring-1 ring-accent/25"
                    : "border-border bg-card/60 hover:border-accent/30 hover:bg-foreground/5",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    selected ? "bg-accent/20 text-accent" : "bg-foreground/5 text-muted",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-sm font-medium leading-tight">{option.label}</span>
              </button>
            );
          })}
        </div>
        <FieldError message={errors.businessType} />
      </div>
    </div>
  );
}
