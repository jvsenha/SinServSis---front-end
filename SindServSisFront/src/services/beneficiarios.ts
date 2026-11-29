import { apiFetch, getApiErrorMessage } from "./api";

export type Beneficiario = {
  id: number | string;
  dataInicio: string;
  dataNasc?: string;
  titular: boolean;
  planoId?: number;
  nomePlano?: string;
  nomeBeneficiario?: string;
  associadoId?: number;
  ativo: boolean | null;
  nomeAssociado?: string;
  nomeDependente?: string | null;
  dependenteId?: number | null;
  idade?: number | null;
  mensalidade?: number | null;
};

export type BeneficiarioInput = {
  dataInicio: string;
  dataNasc: string;
  titular: boolean;
  planoId: number;
  associadoId: number;
  dependenteId: number | null;
};

export type AssociadoOption = {
  id: number;
  nome: string;
  matricula?: string;
  dataNasc?: string;
};

export type DependentOption = {
  id: number;
  nome: string;
  dataNasc?: string;
};

export type PlanOption = {
  id: number;
  nome: string;
};

async function request(path: string, init?: RequestInit) {
  const response = await apiFetch(path, {
    ...init,
  });
  if (response.status === 204) return null;

  const responseText = await response.text();
  if (!responseText) {
    if (!response.ok) {
      throw new Error(getApiErrorMessage(null, response.status));
    }
    return null;
  }

  let result: unknown;
  try {
    result = JSON.parse(responseText) as unknown;
  } catch {
    if (!response.ok) {
      throw new Error(getApiErrorMessage(responseText, response.status));
    }
    return responseText;
  }

  if (
    !response.ok ||
    (isRecord(result) && result.success === false)
  ) {
    throw new Error(
      getApiErrorMessage(result, response.status, "A solicitação falhou."),
    );
  }
  return result;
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
    const normalized = status.trim().toLocaleUpperCase("pt-BR");
    if (
      ["STATUS_ATIVO", "ATIVO", "ACTIVE", "TRUE"].includes(normalized)
    ) {
      return true;
    }
    if (
      ["STATUS_INATIVO", "INATIVO", "INACTIVE", "FALSE"].includes(normalized)
    ) {
      return false;
    }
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
  const id = record.id ?? record.beneficiarioId;
  if (typeof id !== "number" && typeof id !== "string") {
    throw new Error("A resposta da API não contém o ID do beneficiário.");
  }
  const associado = isRecord(record.associado) ? record.associado : null;
  const plano = isRecord(record.plano) ? record.plano : null;
  const dependente = isRecord(record.dependente) ? record.dependente : null;
  const planoIdValue = record.planoId ?? plano?.id;
  const associadoIdValue = record.associadoId ?? associado?.id;
  const dependenteIdValue = record.dependenteId ?? dependente?.id;
  const optionalNumber = (value: unknown, field: string) =>
    value === null || value === undefined || value === ""
      ? undefined
      : getNumber(value, field);
  const planoId = optionalNumber(planoIdValue, "plano");
  const associadoId = optionalNumber(associadoIdValue, "associado");
  const dependenteId =
    dependenteIdValue === null
      ? null
      : optionalNumber(dependenteIdValue, "dependente");
  const idade = optionalNumber(record.idade, "idade");
  const mensalidade = optionalNumber(record.mensalidade, "mensalidade");

  return {
    id,
    dataInicio: String(record.dataInicio ?? ""),
    ...(typeof record.dataNasc === "string"
      ? { dataNasc: record.dataNasc }
      : {}),
    titular: Boolean(record.titular),
    ...(planoId !== undefined ? { planoId } : {}),
    nomePlano:
      typeof record.nomePlano === "string"
        ? record.nomePlano
        : typeof plano?.nome === "string"
          ? plano.nome
          : undefined,
    nomeBeneficiario:
      typeof record.nomeBeneficiario === "string"
        ? record.nomeBeneficiario
        : typeof record.nomeDependente === "string"
          ? record.nomeDependente
          : typeof record.nomeAssociado === "string"
            ? record.nomeAssociado
            : undefined,
    ...(associadoId !== undefined ? { associadoId } : {}),
    ...(dependenteId !== undefined ? { dependenteId } : {}),
    ativo: readStatus(record),
    nomeAssociado:
      typeof record.nomeAssociado === "string"
        ? record.nomeAssociado
        : typeof associado?.nome === "string"
          ? associado.nome
          : undefined,
    nomeDependente:
      typeof record.nomeDependente === "string"
        ? record.nomeDependente
        : typeof dependente?.nome === "string"
          ? dependente.nome
          : null,
    ...(idade !== undefined ? { idade } : {}),
    ...(mensalidade !== undefined ? { mensalidade } : {}),
  };
}

export async function listarBeneficiarios(): Promise<Beneficiario[]> {
  const response = await request("/beneficiario/listar");
  if (isRecord(response) && response.success === false) {
    throw new Error(
      getApiErrorMessage(
        response,
        200,
        "A API não conseguiu listar os beneficiários.",
      ),
    );
  }
  return unwrapList(response, ["beneficiarios", "data", "content"]).map(
    normalizeBeneficiario,
  );
}

export async function buscarDetalhesBeneficiario(
  id: Beneficiario["id"],
): Promise<Beneficiario> {
  const response = await request(
    `/beneficiario/detalhes/${encodeURIComponent(String(id))}`,
  );
  if (!isRecord(response) || !("data" in response)) {
    throw new Error(
      "A resposta da API não contém os detalhes do beneficiário.",
    );
  }
  return normalizeBeneficiario(response.data);
}

export async function listarAssociados(): Promise<AssociadoOption[]> {
  const response = await request("/assoc/listar");
  return unwrapList(response, ["associados", "data", "content"]).map((item) => {
    if (!isRecord(item)) {
      throw new Error("A API retornou um associado em formato inválido.");
    }
    return {
      id: getNumber(item.id ?? item.associadoId, "associado"),
      nome: String(item.nome ?? item.name ?? `Associado #${item.id}`),
      ...(typeof item.matricula === "string"
        ? { matricula: item.matricula }
        : {}),
      ...(typeof (item.dataNasc ?? item.dataNascimento) === "string"
        ? { dataNasc: String(item.dataNasc ?? item.dataNascimento) }
        : {}),
    };
  });
}

export async function listarDependentes(
  associadoId: number,
): Promise<DependentOption[]> {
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
      ...(typeof (item.dataNasc ?? item.dataNascimento) === "string"
        ? { dataNasc: String(item.dataNasc ?? item.dataNascimento) }
        : typeof item.data === "string"
          ? { dataNasc: item.data }
          : {}),
    };
    });
}

export async function listarPlanos(): Promise<PlanOption[]> {
  const response = await request("/planos/listar");
  if (isRecord(response) && response.success === false) {
    throw new Error(
      getApiErrorMessage(
        response,
        200,
        "A API não conseguiu listar os planos.",
      ),
    );
  }
  return unwrapList(response, ["planos", "data", "content"])
    .filter((item) => isRecord(item) && readStatus(item) !== false)
    .map((item) => {
    if (!isRecord(item)) {
      throw new Error("A API retornou um plano em formato inválido.");
    }
    return {
      id: getNumber(item.id ?? item.planoId, "plano"),
      nome: String(
        item.nome ?? item.nomePlano ?? item.name ?? `Plano #${item.id}`,
      ),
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
): Promise<boolean | null> {
  const response = await request(
    `/beneficiario/alterarStatus/${encodeURIComponent(String(id))}`,
  );
  if (isRecord(response) && typeof response.data === "string") {
    return readStatus({ status: response.data });
  }
  return null;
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
