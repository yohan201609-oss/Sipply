const DEFAULT_API = "http://localhost:4000";

export const AUTH_TOKEN_KEY = "sipply_access_token";

/** Cookie que lee el middleware para saber si el workspace completó onboarding. */
export const ONBOARDING_COMPLETED_KEY = "sipply_onboarding_completed";

/** Misma ventana que el JWT por defecto (7 días); el middleware usa esta cookie. */
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function writeSessionCookie(token: string) {
  if (typeof document === "undefined") return;
  const secure = typeof window !== "undefined" && window.location?.protocol === "https:";
  const tail = secure ? ";Secure" : "";
  document.cookie = `${AUTH_TOKEN_KEY}=${encodeURIComponent(token)};path=/;max-age=${SESSION_MAX_AGE_SECONDS};SameSite=Lax${tail}`;
}

function writeOnboardingCookie(completed: boolean) {
  if (typeof document === "undefined") return;
  const secure = typeof window !== "undefined" && window.location?.protocol === "https:";
  const tail = secure ? ";Secure" : "";
  if (completed) {
    document.cookie = `${ONBOARDING_COMPLETED_KEY}=true;path=/;max-age=${SESSION_MAX_AGE_SECONDS};SameSite=Lax${tail}`;
  } else {
    document.cookie = `${ONBOARDING_COMPLETED_KEY}=;path=/;max-age=0`;
  }
}

export function getOnboardingStorageKey(tenantId: string) {
  return `${ONBOARDING_COMPLETED_KEY}_${tenantId}`;
}

export function readSessionTenantId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("sipply_session");
    if (!raw) return null;
    const session = JSON.parse(raw) as { tenant?: { id?: string } };
    return session.tenant?.id ?? null;
  } catch {
    return null;
  }
}

export function isOnboardingCompletedForTenant(tenantId: string | null): boolean {
  if (!tenantId || typeof window === "undefined") return false;
  return localStorage.getItem(getOnboardingStorageKey(tenantId)) === "true";
}

/** Marca onboarding completado (localStorage por tenant + cookie para middleware). */
export function markOnboardingCompleted(tenantId: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(getOnboardingStorageKey(tenantId), "true");
  // Compatibilidad con flag plano usado antes de tenant-scoping
  localStorage.setItem(ONBOARDING_COMPLETED_KEY, "true");
  writeOnboardingCookie(true);
}

/** Alinea la cookie de onboarding con localStorage tras login/registro. */
export function syncOnboardingCookieFromStorage() {
  if (typeof window === "undefined") return;
  const tenantId = readSessionTenantId();
  writeOnboardingCookie(isOnboardingCompletedForTenant(tenantId));
}

export function getPostAuthPath(from?: string | null): string {
  if (typeof window !== "undefined") {
    syncSessionCookieFromStorage();
    syncOnboardingCookieFromStorage();
  }
  const tenantId = readSessionTenantId();
  const completed = isOnboardingCompletedForTenant(tenantId);

  if (from?.startsWith("/") && from !== "/login" && from !== "/register") {
    if (from.startsWith("/dashboard") && !completed) return "/onboarding";
    if (from.startsWith("/onboarding") && completed) return "/dashboard";
    return from;
  }

  return completed ? "/dashboard" : "/onboarding";
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem("sipply_session");
  document.cookie = `${AUTH_TOKEN_KEY}=;path=/;max-age=0`;
  writeOnboardingCookie(false);
}

/** Si hay token en localStorage pero no cookie (sesiones anteriores), alinea la cookie para el middleware. */
export function syncSessionCookieFromStorage() {
  if (typeof window === "undefined") return;
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) return;
  const has = document.cookie.split(";").some((c) => c.trim().startsWith(`${AUTH_TOKEN_KEY}=`));
  if (!has) {
    writeSessionCookie(token);
  }
}

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API).replace(/\/$/, "");
}

export type AuthSuccess = {
  accessToken: string;
  user: { id: string; email: string; name: string | null };
  tenant: { id: string; slug: string; name: string };
};

function parseErrorMessage(data: unknown): string {
  if (!data || typeof data !== "object") return "Error de red o respuesta inválida.";
  const d = data as { message?: string | string[]; error?: string };
  if (Array.isArray(d.message)) return d.message.join(" · ");
  if (typeof d.message === "string") return d.message;
  if (typeof d.error === "string") return d.error;
  return "No se pudo completar la operación.";
}

export async function registerRequest(body: {
  name: string;
  workspace: string;
  email: string;
  password: string;
}): Promise<AuthSuccess> {
  const res = await fetch(`${getApiBaseUrl()}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(parseErrorMessage(data));
  }
  return data as AuthSuccess;
}

export async function loginRequest(body: { email: string; password: string }): Promise<AuthSuccess> {
  const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(parseErrorMessage(data));
  }
  return data as AuthSuccess;
}

export function persistSession(result: AuthSuccess) {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_TOKEN_KEY, result.accessToken);
  localStorage.setItem(
    "sipply_session",
    JSON.stringify({ user: result.user, tenant: result.tenant }),
  );
  writeSessionCookie(result.accessToken);
  syncOnboardingCookieFromStorage();
}
