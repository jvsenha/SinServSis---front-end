import type { Associado } from "../pages/Associados/associadosData";
import { apiFetch, getApiErrorMessage } from "./api";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(
  record: Record<string, unknown>,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" || typeof value === "number") {
      return String(value);
    }
  }
  return undefined;
}

function readAssociadoStatus(value: unknown): Associado["status"] {
  if (typeof value === "boolean") return value;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;

  const normalized = value.trim().toLocaleUpperCase("pt-BR");
  if (["STATUS_ATIVO", "ATIVO", "ACTIVE", "TRUE", "SIM"].includes(normalized)) {
    return "STATUS_ATIVO";
  }
  if (
    ["STATUS_INATIVO", "INATIVO", "INACTIVE", "FALSE", "NÃO", "NAO"].includes(
      normalized,
    )
  ) {
    return "STATUS_INATIVO";
  }
  return undefined;
}

function normalizeAssociado(value: unknown): Associado {
  if (!isRecord(value)) {
    throw new Error("A API retornou um associado em formato inválido.");
  }

  const id = value.id ?? value.associadoId;
  if (typeof id !== "number" && typeof id !== "string") {
    throw new Error("A resposta da API não contém o ID do associado.");
  }

  const nome = readText(value, "nome", "name");
  if (!nome) {
    throw new Error("A resposta da API não contém o nome do associado.");
  }

  const status =
    readAssociadoStatus(value.status) ??
    readAssociadoStatus(value.statusAssociado) ??
    readAssociadoStatus(value.ativo);
  const endereco = isRecord(value.endereco) ? value.endereco : {};
  const dependentes = Array.isArray(value.dependentes)
    ? value.dependentes
        .filter(isRecord)
        .map((dependente) => ({
          nome: readText(dependente, "nome") ?? "",
          parentesco: readText(dependente, "parentesco") ?? "",
          dataNasc: readText(dependente, "dataNasc") ?? "",
        }))
    : undefined;
  const plano = isRecord(value.plano) ? value.plano : null;
  const planoIdValue = value.planoId ?? plano?.id;
  const temPlano =
    typeof value.plano === "boolean"
      ? value.plano
      : plano !== null || planoIdValue !== undefined;
  const planoId =
    typeof planoIdValue === "number" || typeof planoIdValue === "string"
      ? Number(planoIdValue)
      : undefined;

  return {
    id,
    nome,
    email: readText(value, "email"),
    matricula: readText(value, "matricula"),
    cargo: readText(value, "cargo"),
    localDeTrabalho: readText(value, "localDeTrabalho"),
    telefone: readText(value, "telefone"),
    status,
    cpf: readText(value, "cpf"),
    plano: temPlano,
    dataNasc: readText(value, "dataNasc", "dataNascimento"),
    rg: readText(value, "rg"),
    rua: readText(endereco, "rua"),
    numero: readText(endereco, "numero"),
    bairro: readText(endereco, "bairro"),
    cidade: readText(endereco, "cidade"),
    estado: readText(endereco, "estado"),
    cep: readText(endereco, "cep"),
    estadoCivil: readText(value, "estadoCivil"),
    nomeDoPai: readText(value, "nomeDoPai"),
    nomeDaMae: readText(value, "nomeDaMae"),
    escolaridade: readText(value, "escolaridade"),
    vinculoDeTrabalho: readText(value, "vinculoDeTrabalho"),
    dependentes,
    ...(planoId !== undefined && Number.isFinite(planoId) ? { planoId } : {}),
  };
}

function findList(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (isRecord(value)) {
    for (const key of ["data", "associados", "content"]) {
      const list = findList(value[key]);
      if (list) return list;
    }
  }
  return null;
}

function unwrapList(value: unknown): unknown[] {
  const list = findList(value);
  if (list) return list;
  throw new Error("A resposta da API não contém uma lista de associados.");
}

async function readApiResponse(response: Response): Promise<unknown> {
  const responseText = await response.text();
  if (!responseText && response.ok) return null;

  let result: unknown;

  try {
    result = JSON.parse(responseText) as unknown;
  } catch {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("text/html") || /^\s*<!doctype html/i.test(responseText)) {
      throw new Error(
        "A URL da API retornou uma página HTML em vez de JSON. Confira VITE_API_URL e se o backend está em execução.",
      );
    }
    throw new Error(responseText || `A API retornou o status ${response.status}.`);
  }

  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(result, response.status, "A solicitação falhou."),
    );
  }

  return result;
}

function unwrapAssociado(value: unknown): Associado {
  if (isRecord(value) && (value.id !== undefined || value.associadoId !== undefined)) {
    return normalizeAssociado(value);
  }

  if (isRecord(value)) {
    for (const key of ["data", "associado"]) {
      if (value[key] !== undefined) return unwrapAssociado(value[key]);
    }
  }

  throw new Error("A resposta da API não contém os dados do associado.");
}

export async function buscarAssociado(
  id: Associado["id"],
): Promise<Associado> {
  const response = await apiFetch(
    `/assoc/buscar/${encodeURIComponent(String(id))}`,
  );
  return unwrapAssociado(await readApiResponse(response));
}

export type AssociadoUpdate = {
  nome: string;
  email: string;
  senha?: string;
  telefone: string;
  matricula: string;
  cpf: string;
  dataNasc: string;
  rg: string;
  endereco: {
    rua: string;
    numero: string;
    bairro: string;
    cidade: string;
    estado: string;
    cep: string;
  };
  estadoCivil: string;
  nomeDoPai: string;
  nomeDaMae: string;
  escolaridade: string;
  localDeTrabalho: string;
  vinculoDeTrabalho: string;
  cargo: string;
  dependentes?: Associado["dependentes"];
  plano: boolean;
};

export async function alterarAssociado(
  id: Associado["id"],
  associado: AssociadoUpdate,
): Promise<void> {
  const response = await apiFetch(
    `/assoc/alterar/${encodeURIComponent(String(id))}`,
    {
      method: "PUT",
      body: JSON.stringify({ associado }),
    },
  );
  await readApiResponse(response);
}

export async function listarAssociados(): Promise<Associado[]> {
  const response = await apiFetch("/assoc/listar");
  return unwrapList(await readApiResponse(response)).map(normalizeAssociado);
}

export async function listarAssociadosSemPlano(): Promise<Associado[]> {
  const response = await apiFetch("/assoc/sem-plano");
  return unwrapList(await readApiResponse(response)).map(normalizeAssociado);
}


export async function alterarStatus(
  id: Associado["id"],
  data: string,
): Promise<void> {
  const response = await apiFetch(
    `/assoc/alterarStatus/${encodeURIComponent(String(id))}`,
    {
      method: "PUT",
      body: JSON.stringify({ data }),
    },
  );
  await readApiResponse(response);
}