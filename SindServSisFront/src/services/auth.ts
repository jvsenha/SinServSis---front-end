import { apiFetch, AUTH_TOKEN_STORAGE_KEY } from "./api";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function login(email: string, senha: string): Promise<void> {
  const response = await apiFetch(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, senha }),
    },
    false,
  );
  const responseText = await response.text();
  let result: unknown;

  try {
    result = JSON.parse(responseText) as unknown;
  } catch {
    throw new Error(
      responseText || `A API retornou o status ${response.status}.`,
    );
  }

  const resultRecord = isRecord(result) ? result : null;
  const message =
    resultRecord && typeof resultRecord.message === "string"
      ? resultRecord.message
      : null;

  if (!response.ok) {
    throw new Error(message || `A API retornou o status ${response.status}.`);
  }

  const data = resultRecord && isRecord(resultRecord.data) ? resultRecord.data : null;
  const token = data?.token;

  if (
    resultRecord?.success !== true ||
    typeof token !== "string" ||
    token.trim() === ""
  ) {
    throw new Error(message || "A resposta da API não contém um token válido.");
  }

  localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
}

export async function registerAssoc(cadastro: unknown): Promise<void> {
  const response = await apiFetch(
    "/auth/register/assoc",
    {
      method: "POST",
      body: JSON.stringify(cadastro),
    },
    false,
  );
  const responseText = await response.text();
  let result: unknown;

  try {
    result = responseText ? (JSON.parse(responseText) as unknown) : null;
  } catch {
    result = null;
  }

  const resultRecord = isRecord(result) ? result : null;
  const message =
    resultRecord && typeof resultRecord.message === "string"
      ? resultRecord.message
      : responseText;

  if (!response.ok || resultRecord?.success === false) {
    throw new Error(message || `A API retornou o status ${response.status}.`);
  }
}
