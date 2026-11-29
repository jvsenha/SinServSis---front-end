import { apiFetch, getApiErrorMessage } from "./api";

export const PARENTESCOS = [
  { value: "CONJUGE", label: "Cônjuge" },
  { value: "FILHO", label: "Filho(a)" },
  { value: "AGREGADO", label: "Agregado" },
] as const;

export type Parentesco = (typeof PARENTESCOS)[number]["value"];

export function isParentesco(value: string): value is Parentesco {
  return PARENTESCOS.some((parentesco) => parentesco.value === value);
}

export function getParentescoLabel(value: string): string {
  return PARENTESCOS.find((parentesco) => parentesco.value === value)?.label ?? value;
}

export type Dependente = {
  id: number | string;
  associadoId: number | null;
  nome: string;
  nomeAssociado: string;
  parentesco: string;
  data: string;
  status: boolean | null;
};

export type DependenteInput = {
  associadoId: number;
  nome: string;
  parentesco: Parentesco;
  dataNasc: string;
};

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await apiFetch(path, {
    ...init,
  });

  if (response.status === 204) return null;

  const text = await response.text();
  if (!text) {
    if (!response.ok) {
      throw new Error(getApiErrorMessage(null, response.status));
    }
    return null;
  }
  let result: unknown;
  try {
    result = JSON.parse(text) as unknown;
  } catch {
    if (!response.ok) {
      throw new Error(getApiErrorMessage(text, response.status));
    }
    return text;
  }

  if (!response.ok || (isRecord(result) && result.success === false)) {
    throw new Error(
      getApiErrorMessage(result, response.status, "A solicitação falhou."),
    );
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function unwrapList(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return null;
  for (const key of ["dependentes", "data", "content"]) {
    const list = unwrapList(value[key]);
    if (list) return list;
  }
  return null;
}

function parseStatus(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.toLocaleLowerCase("pt-BR");
    if (["ativo", "active", "true"].includes(normalized)) return true;
    if (["inativo", "inactive", "false"].includes(normalized)) return false;
  }
  return null;
}

function parseDependente(value: unknown): Dependente {
  if (!isRecord(value)) {
    throw new Error("A API retornou um dependente em formato inválido.");
  }
  const id = value.id ?? value.dependenteId;
  if (typeof id !== "number" && typeof id !== "string") {
    throw new Error("A resposta da API não contém o ID do dependente.");
  }

  const associado = isRecord(value.associado) ? value.associado : null;
  const associatedId = value.associadoId ?? associado?.id;
  const parsedAssociatedId =
    typeof associatedId === "number" || typeof associatedId === "string"
      ? Number(associatedId)
      : null;

  return {
    id,
    associadoId:
      parsedAssociatedId !== null && Number.isFinite(parsedAssociatedId)
        ? parsedAssociatedId
        : null,
    nome: String(value.nome ?? ""),
    nomeAssociado: String(value.nomeAssociado ?? associado?.nome ?? ""),
    parentesco: String(value.parentesco ?? ""),
    data: String(value.dataNasc ?? value.data ?? value.dataNascimento ?? ""),
    status: parseStatus(value.status ?? value.ativo),
  };
}

export async function listarDependentes(): Promise<Dependente[]> {
  const response = await request("/dependente/listar");
  if (isRecord(response) && response.success === false) {
    throw new Error(
      getApiErrorMessage(
        response,
        200,
        "A API não conseguiu listar os dependentes.",
      ),
    );
  }
  const list = unwrapList(response);

  if (!list) {
    throw new Error("A resposta da API não contém uma lista de dependentes.");
  }
  return list.map(parseDependente);
}

export async function cadastrarDependente(
  dependente: DependenteInput,
): Promise<void> {
  await request("/dependente/register", {
    method: "POST",
    body: JSON.stringify(dependente),
  });
}

export async function alterarDependente(
  id: Dependente["id"],
  dependente: DependenteInput,
): Promise<void> {
  await request(`/dependente/alterarDependente/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(dependente),
  });
}

export function toDependenteApiDate(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

export function toDependenteInputDate(value: string): string {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value.slice(0, 10);
}
