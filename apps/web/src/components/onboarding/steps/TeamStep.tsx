"use client";

import { forwardRef, useImperativeHandle, useState } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TeamRole } from "@/lib/onboarding-store";
import { useOnboardingStore, validateTeamEmail } from "@/lib/onboarding-store";
import { TEAM_ROLE_LABELS } from "@/components/onboarding/onboarding-data";
import { FieldError } from "@/components/onboarding/field-error";
import { OnboardingSelect } from "@/components/onboarding/ui/select";

const ROLE_OPTIONS = (Object.entries(TEAM_ROLE_LABELS) as [TeamRole, string][]).map(([value, label]) => ({
  value,
  label,
}));

export type TeamStepHandle = {
  getPendingEmail: () => string;
};

type TeamStepProps = {
  onSkip: () => void;
  errors: Record<string, string>;
  onClearError?: (field: string) => void;
};

export const TeamStep = forwardRef<TeamStepHandle, TeamStepProps>(function TeamStep(
  { onSkip, errors, onClearError },
  ref,
) {
  const teamInvites = useOnboardingStore((s) => s.teamInvites);
  const addTeamInvite = useOnboardingStore((s) => s.addTeamInvite);
  const removeTeamInvite = useOnboardingStore((s) => s.removeTeamInvite);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("waiter");
  const [emailError, setEmailError] = useState<string | undefined>();

  useImperativeHandle(ref, () => ({
    getPendingEmail: () => email,
  }));

  const handleAdd = () => {
    const err = validateTeamEmail(email, teamInvites);
    if (err) {
      setEmailError(err);
      return;
    }
    addTeamInvite({ email: email.trim().toLowerCase(), role });
    setEmail("");
    setEmailError(undefined);
    onClearError?.("inviteEmail");
  };

  const displayEmailError = emailError ?? errors.inviteEmail;

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">Tu equipo</h2>
        <p className="text-sm text-muted">Invita a quienes operarán contigo. Este paso es opcional.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="inviteEmail">Correo para invitar</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="inviteEmail"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(undefined);
              onClearError?.("inviteEmail");
            }}
            placeholder="compañero@negocio.com"
            className="flex-1"
            aria-invalid={!!displayEmailError}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
          />
          <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={handleAdd}>
            Agregar
          </Button>
        </div>
        <FieldError message={displayEmailError} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="inviteRole">Rol</Label>
        <OnboardingSelect id="inviteRole" value={role} onValueChange={(v) => setRole(v as TeamRole)} options={ROLE_OPTIONS} />
      </div>

      {teamInvites.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Invitaciones pendientes</p>
          <ul className="flex flex-wrap gap-2">
            {teamInvites.map((invite) => (
              <li key={invite.email}>
                <Badge variant="secondary" className="gap-1.5 py-1 pl-2.5 pr-1">
                  <span>
                    {invite.email}{" "}
                    <span className="text-muted">· {TEAM_ROLE_LABELS[invite.role]}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTeamInvite(invite.email)}
                    className="rounded-md p-0.5 hover:bg-foreground/10"
                    aria-label={`Quitar ${invite.email}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Button type="button" variant="ghost" className="w-full text-muted" onClick={onSkip}>
        Saltar por ahora
      </Button>
    </div>
  );
});
