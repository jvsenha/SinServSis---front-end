import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { FaixaEtariaPlano } from "./CadastrarPlano";
import type { Operadora } from "./ListarOperadoras";
import {
  alterarPlano,
  alterarStatusPlano,
  listarOperadoras,
  listarPlanosApi,
} from "../../services/catalogos";
import { toast } from "react-toastify";

export type Plano = {
  id: number | string;
  operadoraId?: number | string;
  operadoraNome: string;
  nome: string;
  acomodacao: string;
  abrangencia: string;
  coparticipacao?: boolean;
  faixasEtarias: FaixaEtariaPlano[];
  ativo: boolean;
};

type ListaPlanoProps = {
  planos?: Plano[];
  operadoras?: Operadora[];
  onRequestCreate?: () => void;
  onRefresh?: () => void | Plano[] | Promise<void | Plano[]>;
  onToggleStatus?: (
    id: Plano["id"],
    ativo: boolean,
  ) => void | Promise<void>;
};

type SortColumn =
  | "nome"
  | "operadoraNome"
  | "coparticipacao"
  | "menorPreco"
  | "ativo";

type FaixaEtariaEdicao = {
  chave: number;
  idadeMin: string;
  idadeMax: string;
  valorMensalidade: string;
};

type PlanoEdicao = {
  id: Plano["id"];
  nome: string;
  operadoraId: string;
  coparticipacao: boolean;
  faixasEtarias: FaixaEtariaEdicao[];
};

const columns: { key: SortColumn; label: string }[] = [
  { key: "nome", label: "Plano" },
  { key: "operadoraNome", label: "Operadora" },
  { key: "coparticipacao", label: "Coparticipação" },
  { key: "menorPreco", label: "Preço inicial" },
  { key: "ativo", label: "Status" },
];

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const inputClass =
  "h-11 w-full rounded-lg border border-(--border) bg-white px-3 text-(--text) outline-none focus:ring-2 focus:ring-(--surface)";

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function formatarPreco(valor: number | null) {
  if (valor === null) return "Preço indisponível";
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function faixaEtariaLabel(faixa: FaixaEtariaPlano) {
  if (faixa.idadeMinima === null) return "Idade não informada";
  return faixa.idadeMaxima === null
    ? `${faixa.idadeMinima}+`
    : `${faixa.idadeMinima}-${faixa.idadeMaxima}`;
}

function valorOrdenacao(
  plano: Plano,
  coluna: SortColumn,
  menorPrecoPorPlano?: ReadonlyMap<Plano["id"], number | null>,
): string | number {
  if (coluna === "menorPreco") {
    return menorPrecoPorPlano?.get(plano.id) ?? 0;
  }
  if (coluna === "coparticipacao") {
    return plano.coparticipacao === undefined
      ? ""
      : Number(plano.coparticipacao);
  }
  if (coluna === "ativo") return Number(plano.ativo);
  return plano[coluna];
}

export function ListaPlano({
  planos: planosExternos,
  operadoras = [],
  onRequestCreate,
  onRefresh,
  onToggleStatus,
}: ListaPlanoProps) {
  const [planos, setPlanos] = useState<Plano[]>(
    () => planosExternos ?? [],
  );
  const menorPrecoPorPlano = useMemo(
    () =>
      new Map(
        planos.map((plano) => [
          plano.id,
          plano.faixasEtarias
            .map((faixa) => faixa.preco)
            .filter((preco): preco is number => preco !== null)
            .reduce<number | null>(
              (menor, preco) =>
                menor === null ? preco : Math.min(menor, preco),
              null,
            ),
        ] as const),
      ),
    [planos],
  );
  const [searchTerm, setSearchTerm] = useState("");
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [statusFilter, setStatusFilter] = useState("todos");
  const [operadoraFilter, setOperadoraFilter] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    column: SortColumn;
    descending: boolean;
  }>({ column: "nome", descending: false });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(planosExternos === undefined);
  const [updatingId, setUpdatingId] = useState<Plano["id"] | null>(null);
  const [detailsPlano, setDetailsPlano] = useState<Plano | null>(null);
  const [planoEdicao, setPlanoEdicao] = useState<PlanoEdicao | null>(null);
  const [operadorasEdicao, setOperadorasEdicao] =
    useState<Operadora[]>(operadoras);
  const [isLoadingOperadoras, setIsLoadingOperadoras] = useState(false);
  const [isSavingEdicao, setIsSavingEdicao] = useState(false);
  const [nextFaixaKey, setNextFaixaKey] = useState(1);

  useEffect(() => {
    if (operadoras.length > 0) setOperadorasEdicao(operadoras);
  }, [operadoras]);

  useEffect(() => {
    if (planosExternos !== undefined) setPlanos(planosExternos);
  }, [planosExternos]);

  useEffect(() => {
    if (planosExternos !== undefined) return;
    void listarPlanosApi()
      .then(setPlanos)
      .catch((error: unknown) => {
        toast.error(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os planos.",
        );
      })
      .finally(() => setIsLoading(false));
  }, [planosExternos]);

  const planosFiltrados = useMemo(() => {
    const termo = deferredSearchTerm.trim().toLocaleLowerCase("pt-BR");

    return planos
      .filter((plano) => {
        const correspondeBusca =
          !termo ||
          [
            plano.nome,
            plano.operadoraNome,
            plano.coparticipacao === undefined
              ? ""
              : plano.coparticipacao
                ? "com coparticipacao"
                : "sem coparticipacao",
          ].some((valor) => valor.toLocaleLowerCase("pt-BR").includes(termo));
        const correspondeStatus =
          statusFilter === "todos" ||
          (statusFilter === "ativos" ? plano.ativo : !plano.ativo);
        const correspondeOperadora =
          !operadoraFilter || String(plano.operadoraId) === operadoraFilter;

        return (
          correspondeBusca && correspondeStatus && correspondeOperadora
        );
      })
      .sort((a, b) => {
        const first = valorOrdenacao(a, sortConfig.column, menorPrecoPorPlano);
        const second = valorOrdenacao(b, sortConfig.column, menorPrecoPorPlano);
        const comparison =
          typeof first === "number" && typeof second === "number"
            ? first - second
            : String(first).localeCompare(String(second), "pt-BR", {
                numeric: true,
                sensitivity: "base",
              });
        return comparison * (sortConfig.descending ? -1 : 1);
      });
  }, [
    menorPrecoPorPlano,
    operadoraFilter,
    planos,
    deferredSearchTerm,
    sortConfig,
    statusFilter,
  ]);

  const ordenarPor = (column: SortColumn) => {
    setSortConfig((current) => ({
      column,
      descending: current.column === column ? !current.descending : false,
    }));
  };

  const atualizarLista = async () => {
    setIsRefreshing(true);
    try {
      if (onRefresh) {
        const resultado = await onRefresh();
        if (Array.isArray(resultado)) setPlanos(resultado);
      } else {
        setPlanos(await listarPlanosApi());
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a lista. Tente novamente.",
      );
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  };

  const alternarStatus = async (plano: Plano) => {
    const statusAnterior = plano.ativo;
    const statusOtimista = !statusAnterior;
    setUpdatingId(plano.id);
    setPlanos((atuais) =>
      atuais.map((item) =>
        item.id === plano.id ? { ...item, ativo: statusOtimista } : item,
      ),
    );
    setDetailsPlano((atual) =>
      atual?.id === plano.id ? { ...atual, ativo: statusOtimista } : atual,
    );
    try {
      let statusConfirmado: boolean | null = null;
      if (onToggleStatus) {
        await onToggleStatus(plano.id, statusOtimista);
      } else {
        statusConfirmado = await alterarStatusPlano(plano.id);
      }
      const ativo = statusConfirmado ?? statusOtimista;
      setPlanos((atuais) =>
        atuais.map((item) =>
          item.id === plano.id ? { ...item, ativo } : item,
        ),
      );
      setDetailsPlano((atual) =>
        atual?.id === plano.id ? { ...atual, ativo } : atual,
      );
      toast.success(
        `Plano ${plano.nome} ${ativo ? "ativado" : "inativado"} com sucesso.`,
      );
    } catch (error) {
      setPlanos((atuais) =>
        atuais.map((item) =>
          item.id === plano.id ? { ...item, ativo: statusAnterior } : item,
        ),
      );
      setDetailsPlano((atual) =>
        atual?.id === plano.id
          ? { ...atual, ativo: statusAnterior }
          : atual,
      );
      toast.error(
        error instanceof Error
          ? error.message
          : `Não foi possível alterar o status do plano ${plano.nome}.`,
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const abrirEdicao = async (plano: Plano) => {
    let opcoesOperadoras = operadorasEdicao;
    if (opcoesOperadoras.length === 0) {
      setIsLoadingOperadoras(true);
      try {
        opcoesOperadoras = await listarOperadoras();
        setOperadorasEdicao(opcoesOperadoras);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? `Não foi possível carregar as operadoras: ${error.message}`
            : "Não foi possível carregar as operadoras.",
        );
        setIsLoadingOperadoras(false);
        return;
      }
      setIsLoadingOperadoras(false);
    }

    const faixas = plano.faixasEtarias.map((faixa, index) => ({
      chave: index + 1,
      idadeMin: faixa.idadeMinima === null ? "" : String(faixa.idadeMinima),
      idadeMax: faixa.idadeMaxima === null ? "" : String(faixa.idadeMaxima),
      valorMensalidade: faixa.preco === null ? "" : String(faixa.preco),
    }));
    setNextFaixaKey(faixas.length + 1);
    setPlanoEdicao({
      id: plano.id,
      nome: plano.nome,
      operadoraId: String(plano.operadoraId ?? ""),
      coparticipacao: plano.coparticipacao ?? false,
      faixasEtarias:
        faixas.length > 0
          ? faixas
          : [{ chave: 1, idadeMin: "", idadeMax: "", valorMensalidade: "" }],
    });
  };

  const atualizarFaixaEdicao = (
    chave: number,
    campo: keyof Omit<FaixaEtariaEdicao, "chave">,
    valor: string,
  ) => {
    setPlanoEdicao((atual) =>
      atual
        ? {
            ...atual,
            faixasEtarias: atual.faixasEtarias.map((faixa) =>
              faixa.chave === chave ? { ...faixa, [campo]: valor } : faixa,
            ),
          }
        : atual,
    );
  };

  const salvarEdicao = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!planoEdicao) return;
    const planoOriginal = planos.find((plano) => plano.id === planoEdicao.id);
    if (!planoOriginal) {
      toast.error("O plano selecionado não está mais disponível na lista.");
      setPlanoEdicao(null);
      return;
    }

    const operadoraId = Number(planoEdicao.operadoraId);
    const faixas = planoEdicao.faixasEtarias
      .map((faixa) => ({
        idadeMin: Number(faixa.idadeMin),
        idadeMax: faixa.idadeMax.trim() ? Number(faixa.idadeMax) : null,
        valorMensalidade: Number(faixa.valorMensalidade),
      }))
      .sort((a, b) => a.idadeMin - b.idadeMin);
    const faixaInvalida = planoEdicao.faixasEtarias.some((faixa) => {
      const idadeMin = Number(faixa.idadeMin);
      const idadeMax = faixa.idadeMax.trim() ? Number(faixa.idadeMax) : null;
      const valor = Number(faixa.valorMensalidade);
      return (
        !faixa.idadeMin.trim() ||
        !faixa.valorMensalidade.trim() ||
        !Number.isInteger(idadeMin) ||
        idadeMin < 0 ||
        (idadeMax !== null &&
          (!Number.isInteger(idadeMax) || idadeMax < idadeMin)) ||
        !Number.isFinite(valor) ||
        valor < 0
      );
    });
    const faixasSobrepostas = faixas.some((faixa, index) => {
      const proximaFaixa = faixas[index + 1];
      return (
        proximaFaixa !== undefined &&
        (faixa.idadeMax === null || proximaFaixa.idadeMin <= faixa.idadeMax)
      );
    });

    if (!planoEdicao.nome.trim()) {
      toast.error("Informe o nome do plano.");
      return;
    }
    if (
      !Number.isInteger(operadoraId) ||
      !operadorasEdicao.some((operadora) => String(operadora.id) === planoEdicao.operadoraId)
    ) {
      toast.error("Selecione uma operadora válida.");
      return;
    }
    if (faixas.length === 0 || faixaInvalida) {
      toast.error("Preencha todas as faixas etárias com valores válidos.");
      return;
    }
    if (faixasSobrepostas) {
      toast.error("As faixas etárias não podem se sobrepor.");
      return;
    }

    setIsSavingEdicao(true);
    try {
      await alterarPlano(planoEdicao.id, {
        nome: planoEdicao.nome.trim(),
        coparticipacao: planoEdicao.coparticipacao,
        operadoraid: operadoraId,
        faixasEtarias: faixas,
      });
      const nomeOperadora =
        operadorasEdicao.find(
          (operadora) => String(operadora.id) === planoEdicao.operadoraId,
        )?.nome ?? "";
      const atualizado: Plano = {
        ...planoOriginal,
        nome: planoEdicao.nome.trim(),
        operadoraId,
        operadoraNome: nomeOperadora,
        coparticipacao: planoEdicao.coparticipacao,
        faixasEtarias: faixas.map((faixa) => ({
          idadeMinima: faixa.idadeMin,
          idadeMaxima: faixa.idadeMax,
          preco: faixa.valorMensalidade,
        })),
      };
      setPlanos((atuais) =>
        atuais.map((plano) =>
          plano.id === atualizado.id ? atualizado : plano,
        ),
      );
      setDetailsPlano((atual) =>
        atual?.id === atualizado.id ? atualizado : atual,
      );
      setPlanoEdicao(null);
      toast.success("Plano alterado com sucesso.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível alterar o plano.",
      );
    } finally {
      setIsSavingEdicao(false);
    }
  };

  const exportarCsv = () => {
    const csv = [
      [
        "Plano",
        "Operadora",
        "Faixas etárias",
        "Status",
      ],
      ...planosFiltrados.map((plano) => [
        plano.nome,
        plano.operadoraNome,
        plano.faixasEtarias
          .map(
            (faixa) =>
              `${faixaEtariaLabel(faixa)}: ${formatarPreco(faixa.preco)}`,
          )
          .join(" | "),
        plano.ativo ? "Ativo" : "Inativo",
      ]),
    ]
      .map((row) => row.map(csvEscape).join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");

    link.href = url;
    link.download = "planos.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="rounded-[2rem] border border-(--border) bg-(--bg-second) p-6 shadow-sm">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-(--text)">Planos cadastrados</h1>
          <p className="mt-2 text-sm text-(--muted)">
            Consulte planos, operadoras, coparticipação e preços por faixa etária.
          </p>
        </header>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className={controlClass}>
              <span className="sr-only">Filtrar planos por status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="cursor-pointer bg-transparent outline-none"
              >
                <option value="todos">Todos os status</option>
                <option value="ativos">Ativos</option>
                <option value="inativos">Inativos</option>
              </select>
            </label>

            {operadoras.length > 0 && (
              <label className={controlClass}>
                <span className="sr-only">Filtrar planos por operadora</span>
                <select
                  value={operadoraFilter}
                  onChange={(event) => setOperadoraFilter(event.target.value)}
                  className="max-w-48 cursor-pointer bg-transparent outline-none"
                >
                  <option value="">Todas as operadoras</option>
                  {operadoras.map((operadora) => (
                    <option key={operadora.id} value={operadora.id}>
                      {operadora.nome}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="relative flex items-center">
              <Search
                size={16}
                aria-hidden="true"
                className="absolute left-3 text-(--muted)"
              />
              <input
                type="search"
                aria-label="Pesquisar planos"
                placeholder="Pesquisar planos..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-64 rounded-full bg-(--bg) py-2 pl-9 pr-4 text-sm text-(--text) outline-none ring-1 ring-(--border) focus:ring-2 focus:ring-(--surface)"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={controlClass}
              onClick={exportarCsv}
            >
              <Download size={16} aria-hidden="true" />
              Exportar CSV
            </button>
            <button
              type="button"
              className={iconButtonClass}
              aria-label="Atualizar lista de planos"
              title="Atualizar lista"
              onClick={atualizarLista}
              disabled={isRefreshing}
            >
              <RefreshCw
                size={16}
                className={isRefreshing ? "animate-spin" : ""}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className={controlClass}
              onClick={onRequestCreate}
            >
              <Plus size={16} aria-hidden="true" />
              Cadastrar plano
            </button>
          </div>
        </div>

        <p className="mb-2 text-sm text-(--muted)" aria-live="polite">
          {isLoading
            ? "Carregando planos..."
            : `${planosFiltrados.length} plano(s) encontrado(s)`}
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-y-2 text-left text-sm">
            <thead>
              <tr className="text-(--muted)">
                {columns.map((column) => {
                  const isSorted = sortConfig.column === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={
                        isSorted
                          ? sortConfig.descending
                            ? "descending"
                            : "ascending"
                          : "none"
                      }
                      className="px-4 pb-3 font-medium"
                    >
                      <button
                        type="button"
                        onClick={() => ordenarPor(column.key)}
                        className="inline-flex items-center gap-1 rounded px-1 py-1 text-left hover:bg-(--bg-second) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border)"
                      >
                        {column.label}
                        {isSorted ? (
                          sortConfig.descending ? (
                            <ArrowDown size={14} aria-hidden="true" />
                          ) : (
                            <ArrowUp size={14} aria-hidden="true" />
                          )
                        ) : (
                          <ChevronsUpDown
                            size={14}
                            aria-hidden="true"
                            className="opacity-60"
                          />
                        )}
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="px-4 pb-3 text-center font-medium">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {planosFiltrados.map((plano) => {
                const menorPreco = menorPrecoPorPlano.get(plano.id) ?? null;

                return (
                  <tr
                    key={plano.id}
                    className="bg-(--bg) text-(--text) transition-colors hover:bg-(--bg-second-2)"
                  >
                    <td className="rounded-l-xl px-4 py-4 font-semibold">
                      {plano.nome}
                    </td>
                    <td className="px-4 py-4">{plano.operadoraNome}</td>
                    <td className="px-4 py-4">
                      {plano.coparticipacao === undefined
                        ? "Não informada"
                        : plano.coparticipacao
                          ? "Sim"
                          : "Não"}
                    </td>
                    <td className="px-4 py-4">
                      {menorPreco === null
                        ? "Sem preços"
                        : formatarPreco(menorPreco)}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-(--bg-second-2) px-3 py-1 text-xs font-medium">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            plano.ativo ? "bg-(--border)" : "bg-(--muted)"
                          }`}
                        />
                        {plano.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="rounded-r-xl px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          className="rounded-full px-3 py-2 text-sm font-medium text-(--text) hover:bg-(--bg-second) focus-visible:outline-2 focus-visible:outline-(--border)"
                          onClick={() => setDetailsPlano(plano)}
                        >
                          Ver preços
                        </button>
                        <button
                          type="button"
                          title="Alterar plano"
                          aria-label={`Alterar plano ${plano.nome}`}
                          className={iconButtonClass}
                          onClick={() => void abrirEdicao(plano)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          title={
                            plano.ativo
                              ? "Desativar plano"
                              : "Ativar plano"
                          }
                          disabled={updatingId === plano.id}
                          aria-label={`${plano.ativo ? "Desativar" : "Ativar"} plano ${plano.nome}`}
                          className={iconButtonClass}
                          onClick={() => alternarStatus(plano)}
                        >
                          <RefreshCw
                            size={14}
                            className={
                              updatingId === plano.id ? "animate-spin" : ""
                            }
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {planosFiltrados.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="rounded-xl bg-(--bg) px-4 py-10 text-center text-(--muted)"
                  >
                    {isLoading
                      ? "Carregando planos..."
                      : "Nenhum plano encontrado com esses filtros."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {detailsPlano && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="plano-details-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-(--border) bg-(--bg-second) p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2
                  id="plano-details-title"
                  className="text-xl font-bold text-(--text)"
                >
                  {detailsPlano.nome}
                </h2>
                <p className="mt-1 text-sm text-(--muted)">
                  {[
                    detailsPlano.operadoraNome,
                    detailsPlano.coparticipacao === undefined
                      ? ""
                      : detailsPlano.coparticipacao
                        ? "Com coparticipação"
                        : "Sem coparticipação",
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Informações do plano"}
                </p>
              </div>
              <button
                type="button"
                className={iconButtonClass}
                aria-label="Fechar preços do plano"
                onClick={() => setDetailsPlano(null)}
              >
                ×
              </button>
            </div>
            <h3 className="mb-3 text-sm font-semibold text-(--text)">
              Preços por faixa etária
            </h3>
            {detailsPlano.faixasEtarias.length > 0 ? (
              <ul className="grid gap-2">
                {detailsPlano.faixasEtarias.map((faixa, index) => (
                  <li
                    key={`${faixa.idadeMinima}-${faixa.idadeMaxima ?? "mais"}-${index}`}
                    className="flex items-center justify-between rounded-lg bg-(--bg) px-4 py-3 text-sm text-(--text)"
                  >
                    <span>
                      {faixa.idadeMinima === null
                        ? "Idade não informada"
                        : `${faixa.idadeMinima} a ${
                            faixa.idadeMaxima === null
                              ? "mais"
                              : `${faixa.idadeMaxima} anos`
                          }`}
                    </span>
                    <span className="font-semibold">
                      {formatarPreco(faixa.preco)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-(--bg) px-4 py-3 text-sm text-(--muted)">
                Nenhuma faixa de preço cadastrada.
              </p>
            )}
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                className={controlClass}
                onClick={() => setDetailsPlano(null)}
              >
                Fechar
              </button>
            </div>
          </section>
        </div>
      )}

      {planoEdicao && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="plano-edit-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-(--border) bg-(--bg-second) p-6 shadow-xl"
          >
            <header className="mb-6 flex items-center justify-between gap-4">
              <h2
                id="plano-edit-title"
                className="text-xl font-bold text-(--text)"
              >
                Alterar plano
              </h2>
              <button
                type="button"
                className={iconButtonClass}
                aria-label="Fechar edição do plano"
                onClick={() => setPlanoEdicao(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            {isLoadingOperadoras ? (
              <p className="py-8 text-center text-sm text-(--muted)">
                Carregando operadoras...
              </p>
            ) : (
              <form onSubmit={salvarEdicao} className="grid gap-5">
                <label className="grid gap-2 text-sm font-medium text-(--text)">
                  Nome do plano
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={planoEdicao.nome}
                    onChange={(event) =>
                      setPlanoEdicao((atual) =>
                        atual
                          ? { ...atual, nome: event.target.value }
                          : atual,
                      )
                    }
                    className={inputClass}
                  />
                </label>

                <label className="grid gap-2 text-sm font-medium text-(--text)">
                  Operadora
                  <select
                    required
                    value={planoEdicao.operadoraId}
                    onChange={(event) =>
                      setPlanoEdicao((atual) =>
                        atual
                          ? { ...atual, operadoraId: event.target.value }
                          : atual,
                      )
                    }
                    className={inputClass}
                  >
                    <option value="">Selecione uma operadora</option>
                    {operadorasEdicao.map((operadora) => (
                      <option key={operadora.id} value={operadora.id}>
                        {operadora.nome}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-3 text-sm font-medium text-(--text)">
                  <input
                    type="checkbox"
                    checked={planoEdicao.coparticipacao}
                    onChange={(event) =>
                      setPlanoEdicao((atual) =>
                        atual
                          ? {
                              ...atual,
                              coparticipacao: event.target.checked,
                            }
                          : atual,
                      )
                    }
                    className="h-4 w-4 accent-(--surface)"
                  />
                  Possui coparticipação
                </label>

                <section className="grid gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-semibold text-(--text)">
                      Faixas etárias
                    </h3>
                    <button
                      type="button"
                      className={controlClass}
                      onClick={() => {
                        const chave = nextFaixaKey;
                        setNextFaixaKey((atual) => atual + 1);
                        setPlanoEdicao((atual) =>
                          atual
                            ? {
                                ...atual,
                                faixasEtarias: [
                                  ...atual.faixasEtarias,
                                  {
                                    chave,
                                    idadeMin: "",
                                    idadeMax: "",
                                    valorMensalidade: "",
                                  },
                                ],
                              }
                            : atual,
                        );
                      }}
                    >
                      <Plus size={16} aria-hidden="true" />
                      Adicionar faixa
                    </button>
                  </div>

                  {planoEdicao.faixasEtarias.map((faixa, index) => (
                    <fieldset
                      key={faixa.chave}
                      className="grid gap-3 rounded-xl border border-(--border) bg-white/70 p-4 sm:grid-cols-[1fr_1fr_1.2fr_auto]"
                    >
                      <legend className="px-1 text-xs text-(--muted)">
                        Faixa {index + 1}
                      </legend>
                      <label className="grid gap-1 text-xs text-(--text)">
                        Idade mínima
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={faixa.idadeMin}
                          onChange={(event) =>
                            atualizarFaixaEdicao(
                              faixa.chave,
                              "idadeMin",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="grid gap-1 text-xs text-(--text)">
                        Idade máxima
                        <input
                          type="number"
                          min={faixa.idadeMin || "0"}
                          step="1"
                          value={faixa.idadeMax}
                          onChange={(event) =>
                            atualizarFaixaEdicao(
                              faixa.chave,
                              "idadeMax",
                              event.target.value,
                            )
                          }
                          placeholder="Sem limite"
                          className={inputClass}
                        />
                      </label>
                      <label className="grid gap-1 text-xs text-(--text)">
                        Mensalidade (R$)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={faixa.valorMensalidade}
                          onChange={(event) =>
                            atualizarFaixaEdicao(
                              faixa.chave,
                              "valorMensalidade",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={planoEdicao.faixasEtarias.length === 1}
                        className={`${iconButtonClass} self-end disabled:cursor-not-allowed disabled:opacity-50`}
                        aria-label={`Remover faixa etária ${index + 1}`}
                        onClick={() =>
                          setPlanoEdicao((atual) =>
                            atual
                              ? {
                                  ...atual,
                                  faixasEtarias: atual.faixasEtarias.filter(
                                    (item) => item.chave !== faixa.chave,
                                  ),
                                }
                              : atual,
                          )
                        }
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </fieldset>
                  ))}
                </section>

                <footer className="mt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    className={controlClass}
                    disabled={isSavingEdicao}
                    onClick={() => setPlanoEdicao(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={`${controlClass} bg-(--surface)`}
                    disabled={isSavingEdicao}
                  >
                    {isSavingEdicao ? "Salvando..." : "Salvar alterações"}
                  </button>
                </footer>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}