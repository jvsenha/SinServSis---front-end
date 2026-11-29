import { apiFetch, getApiErrorMessage } from "./api";

export interface FichaRequest {
  idAssociado: number;
  mesReferente: string;
  descricao?: string;
}

export interface FichaResponse {
  id: number;
  idAssociado: number;
  nomeAssociado: string;
  mesReferente: string;
  dataRetirada: string;
  descricao: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await apiFetch(path, init);
  if (response.status === 204) return null;

  const text = await response.text();
  let result: unknown = null;
  if (text) {
    try {
      result = JSON.parse(text) as unknown;
    } catch {
      throw new Error(
        getApiErrorMessage(
          text,
          response.status,
          "A API retornou uma resposta inválida.",
        ),
      );
    }
  }

  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(result, response.status, "A solicitação falhou."),
    );
  }
  return result;
}

function unwrapData(value: unknown): unknown {
  if (!isRecord(value) || !("data" in value)) return value;
  return value.data;
}

function unwrapList(value: unknown): unknown[] {
  const data = unwrapData(value);
  if (Array.isArray(data)) return data;
  if (isRecord(data)) {
    for (const key of ["fichas", "content", "items"]) {
      if (Array.isArray(data[key])) return data[key];
    }
  }
  throw new Error("A resposta da API não contém uma lista de fichas.");
}

function normalizeFicha(value: unknown): FichaResponse {
  if (!isRecord(value)) {
    throw new Error("A API retornou uma ficha em formato inválido.");
  }

  const id = Number(value.id);
  const idAssociado = Number(value.idAssociado);
  if (!Number.isInteger(id) || !Number.isInteger(idAssociado)) {
    throw new Error("A resposta da API contém um ID de ficha inválido.");
  }

  const fields = [
    "nomeAssociado",
    "mesReferente",
    "dataRetirada",
    "descricao",
  ] as const;
  for (const field of fields) {
    if (typeof value[field] !== "string") {
      throw new Error(`A resposta da API não contém ${field} válido.`);
    }
  }

  const nomeAssociado = value.nomeAssociado;
  const mesReferente = value.mesReferente;
  const dataRetirada = value.dataRetirada;
  const descricao = value.descricao;
  if (
    typeof nomeAssociado !== "string" ||
    typeof mesReferente !== "string" ||
    typeof dataRetirada !== "string" ||
    typeof descricao !== "string"
  ) {
    throw new Error("A resposta da API contém campos inválidos.");
  }

  return {
    id,
    idAssociado,
    nomeAssociado,
    mesReferente,
    dataRetirada,
    descricao,
  };
}

function normalizeFichaList(value: unknown): FichaResponse[] {
  return unwrapList(value).map(normalizeFicha);
}

export async function cadastrarFicha(
  payload: FichaRequest,
): Promise<FichaResponse> {
  const response = await request("/fichas/cadastrar", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const data = unwrapData(response);
  if (isRecord(data) && isRecord(data.ficha)) {
    return normalizeFicha(data.ficha);
  }
  return normalizeFicha(data);
}

export async function listarFichas(filtros?: {
  idAssociado?: number;
  mes?: string;
}): Promise<FichaResponse[]> {
  const params = new URLSearchParams();
  if (filtros?.idAssociado !== undefined) {
    params.set("idAssociado", String(filtros.idAssociado));
  }
  if (filtros?.mes) params.set("mes", filtros.mes);
  const query = params.toString();
  const response = await request(`/fichas/listar${query ? `?${query}` : ""}`);
  return normalizeFichaList(response);
}

export async function listarFichasPorMes(
  mesReferente: string,
): Promise<FichaResponse[]> {
  const response = await request(
    `/fichas/mes/${encodeURIComponent(mesReferente)}`,
  );
  return normalizeFichaList(response);
}

export async function listarFichasPorAssociado(
  idAssociado: number,
): Promise<FichaResponse[]> {
  const response = await request(
    `/fichas/associado/${encodeURIComponent(String(idAssociado))}`,
  );
  return normalizeFichaList(response);
}

export async function deletarFicha(idFicha: number): Promise<void> {
  await request(`/fichas/deletar/${encodeURIComponent(String(idFicha))}`, {
    method: "DELETE",
  });
}
