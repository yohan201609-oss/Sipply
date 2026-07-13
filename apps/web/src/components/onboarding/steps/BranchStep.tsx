"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { FieldError } from "@/components/onboarding/field-error";

type BranchStepProps = {
  errors: Record<string, string>;
  onClearError?: (field: string) => void;
};

export function BranchStep({ errors, onClearError }: BranchStepProps) {
  const branchName = useOnboardingStore((s) => s.branchName);
  const branchAddress = useOnboardingStore((s) => s.branchAddress);
  const branchPhone = useOnboardingStore((s) => s.branchPhone);
  const openTime = useOnboardingStore((s) => s.openTime);
  const closeTime = useOnboardingStore((s) => s.closeTime);
  const setBranchName = useOnboardingStore((s) => s.setBranchName);
  const setBranchAddress = useOnboardingStore((s) => s.setBranchAddress);
  const setBranchPhone = useOnboardingStore((s) => s.setBranchPhone);
  const setOpenTime = useOnboardingStore((s) => s.setOpenTime);
  const setCloseTime = useOnboardingStore((s) => s.setCloseTime);

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">Primera sucursal</h2>
        <p className="text-sm text-muted">
          Puedes agregar más sucursales después en{" "}
          <span className="font-medium text-foreground">Ajustes</span>.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="branchName">Nombre de la sucursal</Label>
        <Input
          id="branchName"
          value={branchName}
          onChange={(e) => {
            setBranchName(e.target.value);
            onClearError?.("branchName");
          }}
          placeholder="Ej. Casa Matriz"
          maxLength={80}
          aria-invalid={!!errors.branchName}
        />
        <FieldError message={errors.branchName} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="branchAddress">Dirección</Label>
        <Input
          id="branchAddress"
          value={branchAddress}
          onChange={(e) => {
            setBranchAddress(e.target.value);
            onClearError?.("branchAddress");
          }}
          placeholder="Calle, número, ciudad"
          maxLength={200}
          aria-invalid={!!errors.branchAddress}
        />
        <FieldError message={errors.branchAddress} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="branchPhone">Teléfono</Label>
        <Input
          id="branchPhone"
          type="tel"
          inputMode="tel"
          value={branchPhone}
          onChange={(e) => {
            setBranchPhone(e.target.value);
            onClearError?.("branchPhone");
          }}
          placeholder="+1 809 555 0100"
          aria-invalid={!!errors.branchPhone}
        />
        <FieldError message={errors.branchPhone} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="openTime">Apertura</Label>
          <Input
            id="openTime"
            type="time"
            value={openTime}
            onChange={(e) => {
              setOpenTime(e.target.value);
              onClearError?.("openTime");
              onClearError?.("closeTime");
            }}
            aria-invalid={!!errors.openTime}
          />
          <FieldError message={errors.openTime} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="closeTime">Cierre</Label>
          <Input
            id="closeTime"
            type="time"
            value={closeTime}
            onChange={(e) => {
              setCloseTime(e.target.value);
              onClearError?.("closeTime");
            }}
            aria-invalid={!!errors.closeTime}
          />
          <FieldError message={errors.closeTime} />
        </div>
      </div>
    </div>
  );
}
