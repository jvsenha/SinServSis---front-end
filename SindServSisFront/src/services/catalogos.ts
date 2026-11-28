import type { Operadora } from "../pages/Planos/ListarOperadoras";
import type { Plano } from "../pages/Planos/ListaPlano";
import { apiFetch } from "./api";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function findList(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return null;

  for (const key of ["data", "operadoras", "planos", "content"]) {
    const list = findList(value[key]);
    if (list) return list;
  }
  return null;
}

function readText(
  record: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" || typeof value === "number") {
      return String(value);
    }
  }
  return "";
}

function readStatus(record: Record<string, unknown>): boolean {
  const value = record.ativo ?? record.status;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.toLocaleLowerCase("pt-BR");
    return ["ativo", "active", "true", "sim", "status_ativo"].includes(
      normalized,
    );
  }
  return true;
}

function normalizeOperadora(value: unknown): Operadora {
  if (!isRecord(value)) {
    throw new Error("A API retornou uma operadora em formato inválido.");
  }

  const id = value.id ?? value.operadoraId;
  if (typeof id !== "number" && typeof id !== "string") {
    throw new Error("A resposta da API não contém o ID da operadora.");
  }
  const nome = readText(value, "nome", "name");
  if (!nome) {
    throw new Error("A resposta da API não contém o nome da operadora.");
  }

  return {
    id,
    nome,
    registroANS: readText(value, "registroANS", "registroAns"),
    telefone: readText(value, "telefone"),
    email: readText(value, "email"),
    ativo: readStatus(value),
  };
}

function normalizePlano(value: unknown): Plano {
  if (!isRecord(value)) {
    throw new Error("A API retornou um plano em formato inválido.");
  }

  const id = value.id ?? value.planoId;
  if (typeof id !== "number" && typeof id !== "string") {
    throw new Error("A resposta da API não contém o ID do plano.");
  }
  const operadora = isRecord(value.operadora) ? value.operadora : null;
  const operadoraId =
    value.operadoraId ?? operadora?.id ?? value.idOperadora;
  const faixas = Array.isArray(value.faixasEtarias)
    ? value.faixasEtarias
    : Array.isArray(value.faixas)
      ? value.faixas
      : [];

  return {
    id,
    ...(typeof operadoraId === "number" || typeof operadoraId === "string"
      ? { operadoraId }
      : {}),
    operadoraNome:
      readText(value, "operadoraNome") ||
      (operadora ? readText(operadora, "nome", "name") : "") ||
      readText(value, "nomeOperadora"),
    nome: readText(value, "nome", "name"),
    acomodacao: readText(value, "acomodacao"),
    abrangencia: readText(value, "abrangencia"),
    coparticipacao:
      typeof value.coparticipacao === "boolean"
        ? value.coparticipacao
        : undefined,
    faixasEtarias: faixas.map((faixa) => {
      if (!isRecord(faixa)) {
        throw new Error("A API retornou uma faixa etária em formato inválido.");
      }
      const idadeMinima = Number(faixa.idadeMinima ?? faixa.idadeMin);
      const rawIdadeMaxima = faixa.idadeMaxima ?? faixa.idadeMax;
      const idadeMaxima =
        rawIdadeMaxima === null || rawIdadeMaxima === undefined || rawIdadeMaxima === ""
          ? null
          : Number(rawIdadeMaxima);
      const preco = Number(
        faixa.preco ?? faixa.valorMensalidade ?? faixa.valor,
      );
      if (!Number.isFinite(idadeMinima) || !Number.isFinite(preco)) {
        throw new Error("A resposta da API contém uma faixa etária inválida.");
      }
      return {
        idadeMinima,
        idadeMaxima:
          idadeMaxima !== null && Number.isFinite(idadeMaxima)
            ? idadeMaxima
            : null,
        preco,
      };
    }),
    ativo: readStatus(value),
  };
}

async function getList(path: string, entity: string): Promise<unknown[]> {
  const response = await apiFetch(path);
  const text = await response.text();
  let result: unknown;
  try {
    result = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    const isHtml =
      response.headers.get("content-type")?.includes("text/html") ||
      /^\s*<!doctype html/i.test(text);
    throw new Error(
      isHtml
        ? `A URL ${path} retornou HTML em vez de JSON. Confira VITE_API_URL e se o backend está em execução.`
        : text || `A API retornou o status ${response.status}.`,
    );
  }

  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      isRecord(result) && typeof result.message === "string"
        ? result.message
        : `Não foi possível listar ${entity} (status ${response.status}).`,
    );
  }

  const list = findList(result);
  if (!list) {
    throw new Error(`A resposta da API não contém uma lista de ${entity}.`);
  }
  return list;
}

export async function listarOperadoras(): Promise<Operadora[]> {
  return (await getList("/operadoras/listar", "operadoras")).map(
    normalizeOperadora,
  );
}

export async function listarPlanosApi(): Promise<Plano[]> {
  return (await getList("/planos/listar", "planos")).map(normalizePlano);
}
