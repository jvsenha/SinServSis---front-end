export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

export const AUTH_TOKEN_STORAGE_KEY = "authToken";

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
