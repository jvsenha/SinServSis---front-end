export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

export const AUTH_TOKEN_STORAGE_KEY = "authToken";
export const AUTH_SESSION_EXPIRED_EVENT = "auth:session-expired";

export function getValidAuthToken(): string | null {
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (!token) return null;

  const segments = token.split(".");
  if (segments.length === 3) {
    try {
      const payload = JSON.parse(
        atob(segments[1].replace(/-/g, "+").replace(/_/g, "/")),
      ) as { exp?: unknown };
      if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
        localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        return null;
      }
    } catch {
      // The API remains responsible for validating tokens with unreadable claims.
    }
  }

  return token;
}

function collectErrorMessages(value: unknown): string[] {
  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }
  if (Array.isArray(value)) {
    return value.flatMap(collectErrorMessages);
  }
  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap(collectErrorMessages);
  }
  return [];
}

export function getApiErrorMessage(
  payload: unknown,
  status: number,
  fallback?: string,
): string {
  if (typeof payload === "object" && payload !== null && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>;
    const dataMessages = [...new Set(collectErrorMessages(record.data))];
    if (dataMessages.length) return dataMessages.join("; ");
    const responseMessages = collectErrorMessages(record.message);
    if (responseMessages.length) return responseMessages.join("; ");
  }
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }
  return fallback ?? `A API retornou o status ${status}.`;
}

export async function apiFetch(
  path: string,
  init?: RequestInit,
  authenticated = true,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = authenticated
    ? localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
    : null;
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (
    authenticated &&
    token &&
    response.status === 401 &&
    localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) === token
  ) {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
  }
  return response;
}
