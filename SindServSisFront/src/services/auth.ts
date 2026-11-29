import {
  apiFetch,
  AUTH_TOKEN_STORAGE_KEY,
  getApiErrorMessage,
} from "./api";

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

  if (!response.ok || resultRecord?.success === false) {
    throw new Error(
      getApiErrorMessage(result, response.status, "Não foi possível entrar."),
    );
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

export async function logout(): Promise<void> {
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);

  try {
    if (!token) return;

    const response = await apiFetch(
      "/auth/logout",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      },
      false,
    );
    const responseText = await response.text();
    let result: unknown = responseText;

    if (responseText) {
      try {
        result = JSON.parse(responseText) as unknown;
      } catch {
        result = responseText;
      }
    } else {
      result = null;
    }

    if (
      !response.ok ||
      (isRecord(result) && result.success === false)
    ) {
      throw new Error(
        getApiErrorMessage(
          result,
          response.status,
          "O servidor não confirmou a revogação da sessão.",
        ),
      );
    }
  } finally {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  }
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
  if (!response.ok || resultRecord?.success === false) {
    throw new Error(
      getApiErrorMessage(
        result ?? responseText,
        response.status,
        "Não foi possível cadastrar o associado.",
      ),
    );
  }
}
