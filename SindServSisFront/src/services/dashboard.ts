import { apiFetch, getApiErrorMessage } from "./api";
import { listarDependentes } from "./dependentes";
import { contarOperadorasApi, contarPlanosApi } from "./catalogos";

export type DashboardChartItem = {
  label: string;
  value: number;
};

export type DashboardMonthlySeriesItem = {
  mes: string;
  quantidade: number;
};

export type DashboardResumo = {
  totalAssociadosAtivos: number;
  totalAssociadosInativos: number;
  totalBeneficiariosPlano: number;
  fichasEmitidasMesAtual: number;
  associadosPorStatus: DashboardChartItem[];
  associadosPorLocalDeTrabalho: DashboardChartItem[];
  associadosPorVinculo: DashboardChartItem[];
  beneficiariosPorPlano: DashboardChartItem[];
  beneficiariosTitularesVsDependentes: DashboardChartItem[];
  beneficiariosPorFaixaEtaria: DashboardChartItem[];
  evolucaoAdesoesPlano: DashboardMonthlySeriesItem[];
  evolucaoFichasEmitidas: DashboardMonthlySeriesItem[];
};

export type DashboardData = {
  resumo: DashboardResumo | null;
  totalDependentes: number | null;
  totalPlanos: number | null;
  totalOperadoras: number | null;
  errors: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readCount(value: unknown, field: string): number {
  const count = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(count) || count < 0) {
    throw new Error(`O campo ${field} retornou um total inválido.`);
  }
  return count;
}

function readChartItems(value: unknown, field: string): DashboardChartItem[] {
  if (!Array.isArray(value)) {
    throw new Error(`O campo ${field} retornou uma lista inválida.`);
  }
  return value.map((item, index) => {
    if (!isRecord(item) || typeof item.label !== "string") {
      throw new Error(`O item ${index + 1} de ${field} é inválido.`);
    }
    return {
      label: item.label,
      value: readCount(item.value, `${field}.value`),
    };
  });
}

function readMonthlySeries(
  value: unknown,
  field: string,
): DashboardMonthlySeriesItem[] {
  if (!Array.isArray(value)) {
    throw new Error(`O campo ${field} retornou uma lista inválida.`);
  }
  return value.map((item, index) => {
    if (!isRecord(item) || typeof item.mes !== "string") {
      throw new Error(`O item ${index + 1} de ${field} é inválido.`);
    }
    return {
      mes: item.mes,
      quantidade: readCount(item.quantidade, `${field}.quantidade`),
    };
  });
}

function parseResumo(value: unknown): DashboardResumo {
  if (!isRecord(value)) {
    throw new Error("A API retornou um resumo de dashboard inválido.");
  }
  return {
    totalAssociadosAtivos: readCount(
      value.totalAssociadosAtivos,
      "totalAssociadosAtivos",
    ),
    totalAssociadosInativos: readCount(
      value.totalAssociadosInativos,
      "totalAssociadosInativos",
    ),
    totalBeneficiariosPlano: readCount(
      value.totalBeneficiariosPlano,
      "totalBeneficiariosPlano",
    ),
    fichasEmitidasMesAtual: readCount(
      value.fichasEmitidasMesAtual,
      "fichasEmitidasMesAtual",
    ),
    associadosPorStatus: readChartItems(
      value.associadosPorStatus,
      "associadosPorStatus",
    ),
    associadosPorLocalDeTrabalho: readChartItems(
      value.associadosPorLocalDeTrabalho,
      "associadosPorLocalDeTrabalho",
    ),
    associadosPorVinculo: readChartItems(
      value.associadosPorVinculo,
      "associadosPorVinculo",
    ),
    beneficiariosPorPlano: readChartItems(
      value.beneficiariosPorPlano,
      "beneficiariosPorPlano",
    ),
    beneficiariosTitularesVsDependentes: readChartItems(
      value.beneficiariosTitularesVsDependentes,
      "beneficiariosTitularesVsDependentes",
    ),
    beneficiariosPorFaixaEtaria: readChartItems(
      value.beneficiariosPorFaixaEtaria,
      "beneficiariosPorFaixaEtaria",
    ),
    evolucaoAdesoesPlano: readMonthlySeries(
      value.evolucaoAdesoesPlano,
      "evolucaoAdesoesPlano",
    ),
    evolucaoFichasEmitidas: readMonthlySeries(
      value.evolucaoFichasEmitidas,
      "evolucaoFichasEmitidas",
    ),
  };
}

async function buscarResumo(): Promise<DashboardResumo> {
  const response = await apiFetch("/dashboard/resumo");
  const text = await response.text();
  let result: unknown;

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
        `Não foi possível carregar o dashboard (status ${response.status}).`,
      ),
    );
  }
  if (!isRecord(result) || !("data" in result)) {
    throw new Error("A resposta da API não contém o resumo do dashboard.");
  }
  return parseResumo(result.data);
}

export async function carregarDashboard(): Promise<DashboardData> {
  const results = await Promise.allSettled([
    buscarResumo(),
    listarDependentes(),
    contarPlanosApi(),
    contarOperadorasApi(),
  ]);
  const errors: string[] = [];

  const resumo =
    results[0].status === "fulfilled" ? results[0].value : null;
  if (results[0].status === "rejected") {
    errors.push(
      results[0].reason instanceof Error
        ? results[0].reason.message
        : "Não foi possível carregar as estatísticas do dashboard.",
    );
  }

  const totalDependentes =
    results[1].status === "fulfilled" ? results[1].value.length : null;
  if (results[1].status === "rejected") {
    errors.push(
      results[1].reason instanceof Error
        ? results[1].reason.message
        : "Não foi possível carregar a quantidade de dependentes.",
    );
  }

  const totalPlanos =
    results[2].status === "fulfilled" ? results[2].value : null;
  if (results[2].status === "rejected") {
    errors.push(
      results[2].reason instanceof Error
        ? results[2].reason.message
        : "Não foi possível carregar a quantidade de planos.",
    );
  }

  const totalOperadoras =
    results[3].status === "fulfilled" ? results[3].value : null;
  if (results[3].status === "rejected") {
    errors.push(
      results[3].reason instanceof Error
        ? results[3].reason.message
        : "Não foi possível carregar a quantidade de operadoras.",
    );
  }

  return { resumo, totalDependentes, totalPlanos, totalOperadoras, errors };
}
