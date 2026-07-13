import { AUTH_TOKEN_KEY, getApiBaseUrl } from "@/lib/auth-api";

function tenantIdFromSession(): string | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("sipply_session");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { tenant?: { id?: string } };
    return parsed.tenant?.id ?? null;
  } catch {
    return null;
  }
}

/** Petición autenticada a la API Nest (Bearer + opcional `x-tenant-id`). */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = typeof window !== "undefined" ? localStorage.getItem(AUTH_TOKEN_KEY) : null;
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const tenantId = tenantIdFromSession();
  if (tenantId) {
    headers.set("x-tenant-id", tenantId);
  }
  const url = path.startsWith("http") ? path : `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  return fetch(url, { ...init, headers });
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(path, init);
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data as { message?: string | string[] };
    const msg = Array.isArray(d.message) ? d.message.join(" · ") : d.message;
    throw new Error(msg ?? `Error ${res.status}`);
  }
  return data as T;
}
