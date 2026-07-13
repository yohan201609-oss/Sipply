"use client";

import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CURRENCY_OPTIONS, TIMEZONE_GROUPS } from "@/lib/workspace-options";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { ONBOARDING_COUNTRIES } from "@/components/onboarding/onboarding-data";
import { FieldError } from "@/components/onboarding/field-error";
import { OnboardingSelect } from "@/components/onboarding/ui/select";

const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

type BusinessStepProps = {
  errors: Record<string, string>;
  onClearError?: (field: string) => void;
};

export function BusinessStep({ errors, onClearError }: BusinessStepProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | undefined>();

  const businessName = useOnboardingStore((s) => s.businessName);
  const logoDataUrl = useOnboardingStore((s) => s.logoDataUrl);
  const country = useOnboardingStore((s) => s.country);
  const currency = useOnboardingStore((s) => s.currency);
  const timezone = useOnboardingStore((s) => s.timezone);
  const setBusinessName = useOnboardingStore((s) => s.setBusinessName);
  const setLogoDataUrl = useOnboardingStore((s) => s.setLogoDataUrl);
  const setCountry = useOnboardingStore((s) => s.setCountry);
  const setCurrency = useOnboardingStore((s) => s.setCurrency);
  const setTimezone = useOnboardingStore((s) => s.setTimezone);

  const countryOptions = ONBOARDING_COUNTRIES.map((c) => ({ value: c.code, label: c.label }));

  const onCountryChange = (code: string) => {
    const match = ONBOARDING_COUNTRIES.find((c) => c.code === code);
    if (match) {
      setCountry(match.code, match.currency, match.timezone);
      onClearError?.("country");
      onClearError?.("currency");
      onClearError?.("timezone");
    }
  };

  const onLogoChange = (file: File | undefined) => {
    setLogoError(undefined);
    if (!file) return;

    if (!ALLOWED_LOGO_TYPES.has(file.type)) {
      setLogoError("Usa PNG, JPG, WebP o GIF.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      setLogoError("El archivo no puede superar 2 MB.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">Tu negocio</h2>
        <p className="text-sm text-muted">Datos básicos que verán tus clientes y tu equipo.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="businessName">Nombre del negocio</Label>
        <Input
          id="businessName"
          value={businessName}
          onChange={(e) => {
            setBusinessName(e.target.value);
            onClearError?.("businessName");
          }}
          placeholder="Ej. La Brasa Dorada"
          maxLength={80}
          aria-invalid={!!errors.businessName}
        />
        <FieldError message={errors.businessName} />
      </div>

      <div className="space-y-2">
        <Label>Logo (opcional)</Label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {logoDataUrl ? (
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoDataUrl} alt="Vista previa del logo" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => {
                  setLogoDataUrl(null);
                  setLogoError(undefined);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="absolute right-1 top-1 rounded-md bg-background/90 p-0.5 text-muted hover:text-foreground"
                aria-label="Quitar logo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-border bg-foreground/5">
              <ImagePlus className="h-6 w-6 text-muted" aria-hidden />
            </div>
          )}
          <div className="flex-1 space-y-2">
            <Input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="cursor-pointer"
              aria-invalid={!!logoError}
              onChange={(e) => onLogoChange(e.target.files?.[0])}
            />
            <p className="text-xs text-muted">PNG, JPG, WebP o GIF · máx. 2 MB · recomendado 512×512 px.</p>
            <FieldError message={logoError} />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="country">País</Label>
        <OnboardingSelect
          id="country"
          value={country}
          onValueChange={onCountryChange}
          options={countryOptions}
          aria-invalid={!!errors.country}
        />
        <FieldError message={errors.country} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="currency">Moneda</Label>
          <OnboardingSelect
            id="currency"
            value={currency}
            onValueChange={(value) => {
              setCurrency(value);
              onClearError?.("currency");
            }}
            options={CURRENCY_OPTIONS}
            aria-invalid={!!errors.currency}
          />
          <FieldError message={errors.currency} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="timezone">Zona horaria</Label>
          <OnboardingSelect
            id="timezone"
            value={timezone}
            onValueChange={(value) => {
              setTimezone(value);
              onClearError?.("timezone");
            }}
            groups={TIMEZONE_GROUPS}
            aria-invalid={!!errors.timezone}
          />
          <FieldError message={errors.timezone} />
        </div>
      </div>
    </div>
  );
}
