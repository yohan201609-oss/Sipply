import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BusinessType = "restaurant" | "cafe" | "bar" | "food_truck" | "other";

export type TeamRole = "admin" | "cashier" | "waiter";

export type TeamInvite = {
  email: string;
  role: TeamRole;
};

export type OnboardingData = {
  step: number;
  businessType: BusinessType | null;
  businessName: string;
  logoDataUrl: string | null;
  country: string;
  currency: string;
  timezone: string;
  branchName: string;
  branchAddress: string;
  branchPhone: string;
  openTime: string;
  closeTime: string;
  teamInvites: TeamInvite[];
  skippedTeam: boolean;
};

type OnboardingActions = {
  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setBusinessType: (type: BusinessType) => void;
  setBusinessName: (name: string) => void;
  setLogoDataUrl: (url: string | null) => void;
  setCountry: (country: string, currency: string, timezone: string) => void;
  setCurrency: (currency: string) => void;
  setTimezone: (timezone: string) => void;
  setBranchName: (name: string) => void;
  setBranchAddress: (address: string) => void;
  setBranchPhone: (phone: string) => void;
  setOpenTime: (time: string) => void;
  setCloseTime: (time: string) => void;
  addTeamInvite: (invite: TeamInvite) => void;
  removeTeamInvite: (email: string) => void;
  setSkippedTeam: (skipped: boolean) => void;
  reset: () => void;
};

export type OnboardingState = OnboardingData & OnboardingActions;

export const ONBOARDING_STORAGE_KEY = "sipply_onboarding";

const initialData: OnboardingData = {
  step: 1,
  businessType: null,
  businessName: "",
  logoDataUrl: null,
  country: "DO",
  currency: "DOP",
  timezone: "America/Santo_Domingo",
  branchName: "",
  branchAddress: "",
  branchPhone: "",
  openTime: "09:00",
  closeTime: "22:00",
  teamInvites: [],
  skippedTeam: false,
};

export function buildSetupPayload(state: OnboardingData) {
  return {
    businessType: state.businessType,
    business: {
      name: state.businessName,
      logoDataUrl: state.logoDataUrl,
      country: state.country,
      currency: state.currency,
      timezone: state.timezone,
    },
    branch: {
      name: state.branchName,
      address: state.branchAddress,
      phone: state.branchPhone,
      openTime: state.openTime,
      closeTime: state.closeTime,
    },
    team: state.skippedTeam ? [] : state.teamInvites,
    skippedTeam: state.skippedTeam,
  };
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      ...initialData,
      setStep: (step) => set({ step: Math.min(5, Math.max(1, step)) }),
      nextStep: () => set((s) => ({ step: Math.min(5, s.step + 1) })),
      prevStep: () => set((s) => ({ step: Math.max(1, s.step - 1) })),
      setBusinessType: (businessType) => set({ businessType }),
      setBusinessName: (businessName) => set({ businessName }),
      setLogoDataUrl: (logoDataUrl) => set({ logoDataUrl }),
      setCountry: (country, currency, timezone) => set({ country, currency, timezone }),
      setCurrency: (currency) => set({ currency }),
      setTimezone: (timezone) => set({ timezone }),
      setBranchName: (branchName) => set({ branchName }),
      setBranchAddress: (branchAddress) => set({ branchAddress }),
      setBranchPhone: (branchPhone) => set({ branchPhone }),
      setOpenTime: (openTime) => set({ openTime }),
      setCloseTime: (closeTime) => set({ closeTime }),
      addTeamInvite: (invite) =>
        set((s) => ({
          teamInvites: s.teamInvites.some((i) => i.email === invite.email)
            ? s.teamInvites
            : [...s.teamInvites, invite],
          skippedTeam: false,
        })),
      removeTeamInvite: (email) =>
        set((s) => ({
          teamInvites: s.teamInvites.filter((i) => i.email !== email),
        })),
      setSkippedTeam: (skippedTeam) => set({ skippedTeam }),
      reset: () => set({ ...initialData }),
    }),
    {
      name: ONBOARDING_STORAGE_KEY,
      partialize: (state) => ({
        step: state.step,
        businessType: state.businessType,
        businessName: state.businessName,
        logoDataUrl: state.logoDataUrl,
        country: state.country,
        currency: state.currency,
        timezone: state.timezone,
        branchName: state.branchName,
        branchAddress: state.branchAddress,
        branchPhone: state.branchPhone,
        openTime: state.openTime,
        closeTime: state.closeTime,
        teamInvites: state.teamInvites,
        skippedTeam: state.skippedTeam,
      }),
    },
  ),
);

/** Limpia el borrador persistido sin provocar un flash visual en la UI. */
export function clearOnboardingDraft() {
  useOnboardingStore.persist.clearStorage();
}

const BUSINESS_NAME_MAX = 80;
const PHONE_MIN_DIGITS = 7;
const PHONE_MAX_DIGITS = 15;

function countDigits(value: string) {
  return value.replace(/\D/g, "").length;
}

export function validateStep1(state: Pick<OnboardingData, "businessType">): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!state.businessType) {
    errors.businessType = "Selecciona un tipo de negocio para continuar.";
  }
  return errors;
}

export function validateStep2(
  state: Pick<OnboardingData, "businessName" | "country" | "currency" | "timezone">,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = state.businessName.trim();

  if (!name) {
    errors.businessName = "El nombre del negocio es obligatorio.";
  } else if (name.length < 2) {
    errors.businessName = "Usa al menos 2 caracteres.";
  } else if (name.length > BUSINESS_NAME_MAX) {
    errors.businessName = `Máximo ${BUSINESS_NAME_MAX} caracteres.`;
  } else if (!/[\p{L}\p{N}]/u.test(name)) {
    errors.businessName = "Incluye al menos una letra o número.";
  }

  if (!state.country) {
    errors.country = "Selecciona un país.";
  }
  if (!state.currency) {
    errors.currency = "Selecciona una moneda.";
  }
  if (!state.timezone) {
    errors.timezone = "Selecciona una zona horaria.";
  }
  return errors;
}

export function validateStep3(
  state: Pick<OnboardingData, "branchName" | "branchAddress" | "branchPhone" | "openTime" | "closeTime">,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const branchName = state.branchName.trim();
  const branchAddress = state.branchAddress.trim();
  const phoneDigits = countDigits(state.branchPhone);

  if (!branchName) {
    errors.branchName = "El nombre de la sucursal es obligatorio.";
  } else if (branchName.length < 2) {
    errors.branchName = "Usa al menos 2 caracteres.";
  }

  if (!branchAddress) {
    errors.branchAddress = "La dirección es obligatoria.";
  } else if (branchAddress.length < 5) {
    errors.branchAddress = "La dirección es demasiado corta.";
  }

  if (!state.branchPhone.trim()) {
    errors.branchPhone = "El teléfono es obligatorio.";
  } else if (phoneDigits < PHONE_MIN_DIGITS) {
    errors.branchPhone = `Incluye al menos ${PHONE_MIN_DIGITS} dígitos.`;
  } else if (phoneDigits > PHONE_MAX_DIGITS) {
    errors.branchPhone = `Máximo ${PHONE_MAX_DIGITS} dígitos.`;
  }

  if (!state.openTime) {
    errors.openTime = "Indica la hora de apertura.";
  }
  if (!state.closeTime) {
    errors.closeTime = "Indica la hora de cierre.";
  } else if (state.openTime && state.closeTime === state.openTime) {
    errors.closeTime = "La hora de cierre debe ser distinta a la de apertura.";
  }

  return errors;
}

export function validateStep4(pendingEmail?: string): Record<string, string> {
  const errors: Record<string, string> = {};
  const pending = pendingEmail?.trim() ?? "";
  if (!pending) return errors;

  const emailErr = validateTeamEmail(pending, []);
  errors.inviteEmail =
    emailErr ?? "Agrega el correo a la lista o bórralo antes de continuar.";
  return errors;
}

export function validateAllSteps(
  state: OnboardingData,
  options?: { pendingTeamEmail?: string },
): { step: number; errors: Record<string, string> } | null {
  const s1 = validateStep1(state);
  if (Object.keys(s1).length > 0) return { step: 1, errors: s1 };

  const s2 = validateStep2(state);
  if (Object.keys(s2).length > 0) return { step: 2, errors: s2 };

  const s3 = validateStep3(state);
  if (Object.keys(s3).length > 0) return { step: 3, errors: s3 };

  const s4 = validateStep4(options?.pendingTeamEmail);
  if (Object.keys(s4).length > 0) return { step: 4, errors: s4 };

  return null;
}

export function validateTeamEmail(email: string, existing: TeamInvite[]): string | null {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) return "Introduce un correo electrónico.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "Correo no válido.";
  if (existing.some((i) => i.email === trimmed)) return "Este correo ya está en la lista.";
  return null;
}
