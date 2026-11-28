import { apiFetch } from "./api";

export type Beneficiario = {
  id: number | string;
  dataInicio: string;
  dataNasc: string;
  titular: boolean;
  planoId: number;
  associadoId: number;
  dependenteId: number | null;
  ativo: boolean | null;
  nomeAssociado?: string;
};

export type BeneficiarioInput = Omit<Beneficiario, "id" | "ativo" | "nomeAssociado">;

export type AssociadoOption = {
  id: number;
  nome: string;
};

export type DependentOption = {
  id: number;
  nome: string;
};

export type PlanOption = {
  id: number;
  nome: string;
};

async function request(path: string, init?: RequestInit) {
  const response = await apiFetch(path, {
    ...init,
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(
      details || `A API retornou o status ${response.status}.`,
    );
  }

  if (response.status === 204) return null;

  const responseText = await response.text();
  if (!responseText) return null;
  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    return responseText;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getNumber(value: unknown, field: string): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`A resposta da API não contém um ${field} válido.`);
  }
  return parsed;
}

function unwrapList(value: unknown, keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  if (isRecord(value)) {
    for (const key of keys) {
      const nested = value[key];
      if (Array.isArray(nested)) return nested;
      if (isRecord(nested)) {
        try {
          return unwrapList(nested, keys);
        } catch {
          continue;
        }
      }
    }
  }
  throw new Error("A resposta da API não contém uma lista válida.");
}

function readStatus(record: Record<string, unknown>): boolean | null {
  const status = record.ativo ?? record.status;
  if (typeof status === "boolean") return status;
  if (typeof status === "string") {
    const normalized = status.toLocaleLowerCase("pt-BR");
    if (["ativo", "active", "true"].includes(normalized)) return true;
    if (["inativo", "inactive", "false"].includes(normalized)) return false;
  }
  return null;
}

function normalizeBeneficiario(value: unknown): Beneficiario {
  if (!isRecord(value)) {
    throw new Error("A API retornou um beneficiário em formato inválido.");
  }

  const record = isRecord(value.beneficiario)
    ? { ...value.beneficiario, ...value }
    : value;
  const associado = isRecord(record.associado) ? record.associado : null;
  const id = record.id ?? record.beneficiarioId;
  if (typeof id !== "number" && typeof id !== "string") {
    throw new Error("A resposta da API não contém o ID do beneficiário.");
  }

  return {
    id,
    dataInicio: String(record.dataInicio ?? ""),
    dataNasc: String(record.dataNasc ?? ""),
    titular: Boolean(record.titular),
    planoId: getNumber(record.planoId ?? (isRecord(record.plano) ? record.plano.id : undefined), "plano"),
    associadoId: getNumber(record.associadoId ?? associado?.id, "associado"),
    dependenteId:
      record.dependenteId === null || record.dependenteId === undefined
        ? null
        : getNumber(record.dependenteId, "dependente"),
    ativo: readStatus(record),
    nomeAssociado:
      typeof record.nomeAssociado === "string"
        ? record.nomeAssociado
        : typeof associado?.nome === "string"
          ? associado.nome
          : undefined,
  };
}

export async function listarBeneficiarios(): Promise<Beneficiario[]> {
  const response = await request("/beneficiario/listar");
  if (isRecord(response) && response.success === false) {
    throw new Error(
      typeof response.message === "string"
        ? response.message
        : "A API não conseguiu listar os beneficiários.",
    );
  }
  return unwrapList(response, ["beneficiarios", "data", "content"]).map(
    normalizeBeneficiario,
  );
}

export async function listarAssociados(): Promise<AssociadoOption[]> {
  const response = await request("/associado/listar");
  return unwrapList(response, ["associados", "data", "content"]).map((item) => {
    if (!isRecord(item)) {
      throw new Error("A API retornou um associado em formato inválido.");
    }
    return {
      id: getNumber(item.id ?? item.associadoId, "associado"),
      nome: String(item.nome ?? item.name ?? `Associado #${item.id}`),
    };
  });
}

export async function listarDependentes(
  associadoId: number,
): Promise<DependentOption[]> {
  const response = await request("/dependente/listar");
  if (isRecord(response) && response.success === false) {
    throw new Error(
      typeof response.message === "string"
        ? response.message
        : "A API não conseguiu listar os dependentes.",
    );
  }
  return unwrapList(response, ["dependentes", "data", "content"])
    .filter((item) => {
      if (!isRecord(item)) return true;
      const associated = isRecord(item.associado) ? item.associado : null;
      const id = item.associadoId ?? associated?.id;
      return id === undefined || Number(id) === associadoId;
    })
    .map((item) => {
    if (!isRecord(item)) {
      throw new Error("A API retornou um dependente em formato inválido.");
    }
    return {
      id: getNumber(item.id ?? item.dependenteId, "dependente"),
      nome: String(item.nome ?? item.name ?? `Dependente #${item.id}`),
    };
    });
}

export async function listarPlanos(): Promise<PlanOption[]> {
  const response = await request("/planos/listar");
  if (isRecord(response) && response.success === false) {
    throw new Error(
      typeof response.message === "string"
        ? response.message
        : "A API não conseguiu listar os planos.",
    );
  }
  return unwrapList(response, ["planos", "data", "content"])
    .filter((item) => isRecord(item) && readStatus(item) === true)
    .map((item) => {
    if (!isRecord(item)) {
      throw new Error("A API retornou um plano em formato inválido.");
    }
    return {
      id: getNumber(item.id ?? item.planoId, "plano"),
      nome: String(item.nome ?? item.name ?? `Plano #${item.id}`),
    };
    });
}

export async function cadastrarBeneficiario(
  beneficiario: BeneficiarioInput,
): Promise<void> {
  await request("/beneficiario/register", {
    method: "POST",
    body: JSON.stringify({ beneficiario }),
  });
}

export async function alterarBeneficiario(
  id: Beneficiario["id"],
  beneficiario: BeneficiarioInput,
): Promise<void> {
  await request(`/beneficiario/alterar/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ beneficiario }),
  });
}

export async function alterarStatusBeneficiario(
  id: Beneficiario["id"],
): Promise<void> {
  await request(
    `/beneficiario/alterarStatus/${encodeURIComponent(id)}`,
    { method: "PATCH" },
  );
}

export function toApiDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }
  return value;
}

export function toInputDate(value: string): string {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return value.slice(0, 10);
}
