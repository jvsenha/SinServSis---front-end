import type { Operadora } from "../pages/Planos/ListarOperadoras";
import type { Plano } from "../pages/Planos/ListaPlano";
import { apiFetch, getApiErrorMessage } from "./api";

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

  const endereco = isRecord(value.endereco) ? value.endereco : null;
  return {
    id,
    nome,
    ...(readText(value, "cnpj") ? { cnpj: readText(value, "cnpj") } : {}),
    ...(endereco && readText(endereco, "cidade")
      ? { cidade: readText(endereco, "cidade") }
      : {}),
    ...(endereco && readText(endereco, "estado")
      ? { estado: readText(endereco, "estado") }
      : {}),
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
    value.operadoraId ?? value.operadoraid ?? operadora?.id ?? value.idOperadora;
  const faixas = Array.isArray(value.faixasEtarias)
    ? value.faixasEtarias
    : Array.isArray(value.faixas)
      ? value.faixas
      : [];
  const faixasEtarias = faixas.flatMap((faixa) => {
    if (!isRecord(faixa)) {
      throw new Error("A API retornou uma faixa etária em formato inválido.");
    }

    const rawIdadeMinima = faixa.idadeMinima ?? faixa.idadeMin;
    const rawIdadeMaxima = faixa.idadeMaxima ?? faixa.idadeMax;
    const rawPreco =
      faixa.preco ?? faixa.valorMensalidade ?? faixa.valor;
    const idadeMinima =
      rawIdadeMinima === null || rawIdadeMinima === undefined
        ? null
        : Number(rawIdadeMinima);
    const idadeMaxima =
      rawIdadeMaxima === null || rawIdadeMaxima === undefined || rawIdadeMaxima === ""
        ? null
        : Number(rawIdadeMaxima);
    const preco =
      rawPreco === null || rawPreco === undefined || rawPreco === ""
        ? null
        : Number(rawPreco);

    if (
      (idadeMinima !== null && !Number.isFinite(idadeMinima)) ||
      (idadeMaxima !== null && !Number.isFinite(idadeMaxima)) ||
      (preco !== null && !Number.isFinite(preco))
    ) {
      throw new Error("A resposta da API contém uma faixa etária inválida.");
    }
    return [{ idadeMinima, idadeMaxima, preco }];
  });

  return {
    id,
    ...(typeof operadoraId === "number" || typeof operadoraId === "string"
      ? { operadoraId }
      : {}),
    operadoraNome:
      readText(value, "operadoraNome") ||
      (operadora
        ? readText(operadora, "nome", "name")
        : readText(value, "operadora", "nomeOperadora")) ||
      readText(value, "nomeOperadora"),
    nome: readText(value, "nome", "name"),
    registroANS: readText(value, "registroANS", "registroAns"),
    acomodacao: readText(value, "acomodacao"),
    abrangencia: readText(value, "abrangencia"),
    coparticipacao:
      typeof value.coparticipacao === "boolean"
        ? value.coparticipacao
        : undefined,
    faixasEtarias,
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
      getApiErrorMessage(
        result,
        response.status,
        `Não foi possível listar ${entity} (status ${response.status}).`,
      ),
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

export type OperadoraCadastro = {
  nome: string;
  cnpj: string;
  telefone: string;
  email: string;
  registroANS: string;
  endereco: {
    rua: string;
    numero: string;
    complemento: string;
    bairro: string;
    cidade: string;
    estado: string;
    cep: string;
  };
};

export type OperadoraDetalhe = OperadoraCadastro & {
  id: number | string;
};

function parseOperadoraDetalhe(value: unknown): OperadoraDetalhe {
  if (!isRecord(value)) {
    throw new Error("A API retornou uma operadora em formato inválido.");
  }
  const id = value.id ?? value.operadoraId;
  const endereco = isRecord(value.endereco) ? value.endereco : null;
  if ((typeof id !== "number" && typeof id !== "string") || !endereco) {
    throw new Error("A resposta da API não contém os dados completos da operadora.");
  }

  const requiredText = (record: Record<string, unknown>, key: string) => {
    const field = record[key];
    if (typeof field !== "string") {
      throw new Error(`A resposta da API não contém ${key} da operadora.`);
    }
    return field;
  };
  const optionalText = (record: Record<string, unknown>, key: string) => {
    const field = record[key];
    return typeof field === "string" ? field : "";
  };

  return {
    id,
    nome: requiredText(value, "nome"),
    cnpj: requiredText(value, "cnpj"),
    telefone: requiredText(value, "telefone"),
    email: requiredText(value, "email"),
    registroANS: requiredText(value, "registroANS"),
    endereco: {
      rua: requiredText(endereco, "rua"),
      numero: requiredText(endereco, "numero"),
      complemento: optionalText(endereco, "complemento"),
      bairro: requiredText(endereco, "bairro"),
      cidade: requiredText(endereco, "cidade"),
      estado: requiredText(endereco, "estado"),
      cep: requiredText(endereco, "cep"),
    },
  };
}

export async function buscarOperadora(
  id: number | string,
): Promise<OperadoraDetalhe> {
  const response = await apiFetch(
    `/operadoras/buscar/${encodeURIComponent(String(id))}`,
  );
  const text = await response.text();
  let result: unknown = null;
  try {
    result = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    throw new Error(
      text || `A API retornou uma resposta inválida (status ${response.status}).`,
    );
  }

  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(
        result,
        response.status,
        "Não foi possível carregar a operadora.",
      ),
    );
  }
  if (!isRecord(result) || !("data" in result)) {
    throw new Error("A resposta da API não contém os dados da operadora.");
  }
  return parseOperadoraDetalhe(result.data);
}

export async function alterarOperadora(
  id: number | string,
  operadora: OperadoraCadastro,
): Promise<void> {
  const response = await apiFetch(
    `/operadoras/alterar/${encodeURIComponent(String(id))}`,
    {
      method: "PUT",
      body: JSON.stringify(operadora),
    },
  );
  const text = await response.text();
  let result: unknown = null;
  if (text) {
    try {
      result = JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            text,
            response.status,
            "Não foi possível alterar a operadora.",
          ),
        );
      }
    }
  }
  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(
        result,
        response.status,
        "Não foi possível alterar a operadora.",
      ),
    );
  }
}

export async function cadastrarOperadora(
  operadora: OperadoraCadastro,
): Promise<void> {
  const response = await apiFetch("/operadoras/register", {
    method: "POST",
    body: JSON.stringify(operadora),
  });
  const text = await response.text();
  let result: unknown = null;

  if (text) {
    try {
      result = JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            text,
            response.status,
            "Não foi possível cadastrar a operadora.",
          ),
        );
      }
    }
  }

  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(
        result,
        response.status,
        "Não foi possível cadastrar a operadora.",
      ),
    );
  }
}

export async function listarPlanosApi(): Promise<Plano[]> {
  return (await getList("/planos/listar", "planos")).map(normalizePlano);
}

export async function alterarStatusPlano(
  id: number | string,
): Promise<boolean | null> {
  const response = await apiFetch(
    `/planos/alterarStatus/${encodeURIComponent(String(id))}`,
  );
  const text = await response.text();
  let result: unknown = null;
  if (text) {
    try {
      result = JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            text,
            response.status,
            "Não foi possível alterar o status do plano.",
          ),
        );
      }
    }
  }

  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(
        result,
        response.status,
        "Não foi possível alterar o status do plano.",
      ),
    );
  }

  if (isRecord(result) && typeof result.data === "string") {
    const status = result.data.toLocaleUpperCase("pt-BR");
    if (status === "STATUS_ATIVO" || status === "ATIVO") return true;
    if (status === "STATUS_INATIVO" || status === "INATIVO") return false;
  }

  return null;
}

export async function contarPlanosApi(): Promise<number> {
  return (await getList("/planos/listar", "planos")).length;
}

export async function contarOperadorasApi(): Promise<number> {
  return (await getList("/operadoras/listar", "operadoras")).length;
}

export type PlanoCadastro = {
  nome: string;
  coparticipacao: boolean;
  status: "STATUS_ATIVO" | "STATUS_INATIVO";
  operadoraid: number;
  faixasEtarias: Array<{
    idadeMin: number;
    idadeMax: number | null;
    valorMensalidade: number;
  }>;
};

export type PlanoAlteracao = {
  nome: string;
  coparticipacao: boolean;
  operadoraid: number;
  faixasEtarias: Array<{
    idadeMin: number;
    idadeMax: number | null;
    valorMensalidade: number;
  }>;
};

export async function alterarPlano(
  id: number | string,
  plano: PlanoAlteracao,
): Promise<void> {
  const response = await apiFetch(
    `/planos/alterar/${encodeURIComponent(String(id))}`,
    {
      method: "PUT",
      body: JSON.stringify(plano),
    },
  );
  const text = await response.text();
  let result: unknown = null;
  if (text) {
    try {
      result = JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            text,
            response.status,
            "Não foi possível alterar o plano.",
          ),
        );
      }
    }
  }
  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(
        result,
        response.status,
        "Não foi possível alterar o plano.",
      ),
    );
  }
}

export async function cadastrarPlano(plano: PlanoCadastro): Promise<void> {
  const response = await apiFetch("/planos/register", {
    method: "POST",
    body: JSON.stringify(plano),
  });
  const text = await response.text();
  let result: unknown = null;
  if (text) {
    try {
      result = JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            text,
            response.status,
            "Não foi possível cadastrar o plano.",
          ),
        );
      }
    }
  }
  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(
        result,
        response.status,
        "Não foi possível cadastrar o plano.",
      ),
    );
  }
}
