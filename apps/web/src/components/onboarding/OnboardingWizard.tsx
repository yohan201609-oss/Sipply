"use client";

import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { STEP_TITLES } from "@/components/onboarding/onboarding-data";
import { StepMotion } from "@/components/onboarding/step-motion";
import { WelcomeStep } from "@/components/onboarding/steps/WelcomeStep";
import { BusinessStep } from "@/components/onboarding/steps/BusinessStep";
import { BranchStep } from "@/components/onboarding/steps/BranchStep";
import { TeamStep, type TeamStepHandle } from "@/components/onboarding/steps/TeamStep";
import { CompleteStep } from "@/components/onboarding/steps/CompleteStep";
import {
  AUTH_TOKEN_KEY,
  isOnboardingCompletedForTenant,
  markOnboardingCompleted,
  readSessionTenantId,
  syncOnboardingCookieFromStorage,
  syncSessionCookieFromStorage,
} from "@/lib/auth-api";
import {
  buildSetupPayload,
  clearOnboardingDraft,
  useOnboardingStore,
  validateAllSteps,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
} from "@/lib/onboarding-store";

function readUserName(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem("sipply_session");
    if (!raw) return "";
    const session = JSON.parse(raw) as { user?: { name?: string | null; email?: string } };
    if (session.user?.name?.trim()) return session.user.name.trim();
    if (session.user?.email) return session.user.email.split("@")[0] ?? "";
  } catch {
    /* ignore */
  }
  return "";
}

export function OnboardingWizard() {
  const router = useRouter();
  const teamStepRef = useRef<TeamStepHandle>(null);
  const finishingRef = useRef(false);

  const step = useOnboardingStore((s) => s.step);
  const setStep = useOnboardingStore((s) => s.setStep);
  const nextStep = useOnboardingStore((s) => s.nextStep);
  const prevStep = useOnboardingStore((s) => s.prevStep);
  const setSkippedTeam = useOnboardingStore((s) => s.setSkippedTeam);

  const [userName, setUserName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<"wizard" | "finishing">("wizard");

  const clearError = useCallback((field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  useEffect(() => {
    syncSessionCookieFromStorage();
    syncOnboardingCookieFromStorage();
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      router.replace("/login?from=/onboarding");
      return;
    }
    if (finishingRef.current) return;

    const tenantId = readSessionTenantId();
    if (isOnboardingCompletedForTenant(tenantId)) {
      syncOnboardingCookieFromStorage();
      router.replace("/dashboard");
      return;
    }
    setUserName(readUserName());

    const unsub = useOnboardingStore.persist.onFinishHydration(() => setHydrated(true));
    if (useOnboardingStore.persist.hasHydrated()) {
      setHydrated(true);
    }
    return unsub;
  }, [router]);

  const validateCurrentStep = useCallback((): Record<string, string> => {
    const state = useOnboardingStore.getState();
    switch (step) {
      case 1:
        return validateStep1(state);
      case 2:
        return validateStep2(state);
      case 3:
        return validateStep3(state);
      case 4:
        return validateStep4(teamStepRef.current?.getPendingEmail());
      default:
        return {};
    }
  }, [step]);

  const handleContinue = () => {
    if (step >= 5) return;
    const stepErrors = validateCurrentStep();
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    nextStep();
  };

  const handleBack = () => {
    setErrors({});
    prevStep();
  };

  const handleSkipTeam = () => {
    const pending = teamStepRef.current?.getPendingEmail()?.trim();
    if (pending) {
      setErrors({
        inviteEmail: "Agrega el correo a la lista o bórralo antes de saltar este paso.",
      });
      return;
    }
    setErrors({});
    setSkippedTeam(true);
    setStep(5);
  };

  const handleFinish = async () => {
    const state = useOnboardingStore.getState();
    const failed = validateAllSteps(state, {
      pendingTeamEmail: teamStepRef.current?.getPendingEmail(),
    });

    if (failed) {
      setPhase("wizard");
      setStep(failed.step);
      setErrors(failed.errors);
      return;
    }

    finishingRef.current = true;
    setPhase("finishing");
    setIsSubmitting(true);

    const payload = buildSetupPayload(state);

    // TODO: POST /api/workspace/setup cuando el backend esté disponible
    console.log("[onboarding] POST /api/workspace/setup", payload);

    const tenantId = readSessionTenantId();
    if (tenantId) {
      markOnboardingCompleted(tenantId);
    }

    // TODO: marcar workspace.onboardingCompleted = true en la base de datos
    clearOnboardingDraft();
    router.replace("/dashboard");
    router.refresh();
  };

  const continueLabel = useMemo(() => {
    if (step === 3) return "Guardar y continuar";
    if (step === 4) return "Continuar →";
    return "Continuar →";
  }, [step]);

  if (!hydrated) {
    return (
      <Card className="w-full border-border/80 bg-card/70 shadow-lg backdrop-blur">
        <CardContent className="py-12 text-center text-sm text-muted">Cargando configuración…</CardContent>
      </Card>
    );
  }

  if (phase === "finishing") {
    return (
      <Card className="w-full border-border/80 bg-card/70 shadow-lg backdrop-blur">
        <CardContent className="space-y-3 py-12 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent" aria-hidden />
          <p className="text-sm font-medium">Guardando configuración…</p>
          <p className="text-xs text-muted">Redirigiendo al dashboard</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex w-full min-h-0 flex-col gap-3">
      <div className="shrink-0 space-y-1.5" aria-live="polite">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Paso {step} de 5</span>
          <span>{STEP_TITLES[step - 1]}</span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-foreground/10">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
            style={{ width: `${(step / 5) * 100}%` }}
            role="progressbar"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={5}
            aria-label={`Paso ${step} de 5`}
          />
        </div>
      </div>

      <Card className="flex max-h-[calc(100dvh-7rem)] min-h-0 flex-col border-border/80 bg-card/70 shadow-lg backdrop-blur">
        <CardContent className="min-h-0 overflow-y-auto pt-4 pb-2">
          <StepMotion stepKey={step}>
            {step === 1 ? (
              <WelcomeStep userName={userName} errors={errors} onClearError={clearError} />
            ) : null}
            {step === 2 ? <BusinessStep errors={errors} onClearError={clearError} /> : null}
            {step === 3 ? <BranchStep errors={errors} onClearError={clearError} /> : null}
            {step === 4 ? (
              <TeamStep ref={teamStepRef} onSkip={handleSkipTeam} errors={errors} onClearError={clearError} />
            ) : null}
            {step === 5 ? <CompleteStep onFinish={handleFinish} isSubmitting={isSubmitting} /> : null}
          </StepMotion>
        </CardContent>

        {step < 5 ? (
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border p-4 pt-3 sm:flex-row sm:justify-between">
            {step > 1 ? (
              <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4" />
                Atrás
              </Button>
            ) : (
              <span className="hidden sm:block" />
            )}
            <Button type="button" className="w-full sm:ml-auto sm:w-auto" onClick={handleContinue}>
              {continueLabel}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
