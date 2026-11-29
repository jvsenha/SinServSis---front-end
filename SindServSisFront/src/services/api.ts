export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

export const AUTH_TOKEN_STORAGE_KEY = "authToken";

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

  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}
