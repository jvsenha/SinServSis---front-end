import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Download,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import type { FaixaEtariaPlano } from "./CadastrarPlano";
import type { Operadora } from "./ListarOperadoras";
import { listarPlanosApi } from "../../services/catalogos";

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
  | "acomodacao"
  | "abrangencia"
  | "coparticipacao"
  | "menorPreco"
  | "ativo";

const columns: { key: SortColumn; label: string }[] = [
  { key: "nome", label: "Plano" },
  { key: "operadoraNome", label: "Operadora" },
  { key: "acomodacao", label: "Acomodação" },
  { key: "abrangencia", label: "Abrangência" },
  { key: "coparticipacao", label: "Coparticipação" },
  { key: "menorPreco", label: "Preço inicial" },
  { key: "ativo", label: "Status" },
];

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function formatarPreco(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function faixaEtariaLabel(faixa: FaixaEtariaPlano) {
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
          plano.faixasEtarias.length > 0
            ? Math.min(...plano.faixasEtarias.map((faixa) => faixa.preco))
            : null,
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
  const [errorMessage, setErrorMessage] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(planosExternos === undefined);
  const [updatingId, setUpdatingId] = useState<Plano["id"] | null>(null);
  const [detailsPlano, setDetailsPlano] = useState<Plano | null>(null);

  useEffect(() => {
    if (planosExternos !== undefined) setPlanos(planosExternos);
  }, [planosExternos]);

  useEffect(() => {
    if (planosExternos !== undefined) return;
    void listarPlanosApi()
      .then(setPlanos)
      .catch((error: unknown) => {
        setErrorMessage(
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
            plano.acomodacao,
            plano.abrangencia,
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
    setErrorMessage("");
    setIsRefreshing(true);
    try {
      if (onRefresh) {
        const resultado = await onRefresh();
        if (Array.isArray(resultado)) setPlanos(resultado);
      } else {
        setPlanos(await listarPlanosApi());
      }
    } catch (error) {
      setErrorMessage(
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
    const ativo = !plano.ativo;
    setErrorMessage("");
    setUpdatingId(plano.id);
    try {
      await onToggleStatus?.(plano.id, ativo);
      setPlanos((atuais) =>
        atuais.map((item) =>
          item.id === plano.id ? { ...item, ativo } : item,
        ),
      );
      setDetailsPlano((atual) =>
        atual?.id === plano.id ? { ...atual, ativo } : atual,
      );
    } catch {
      setErrorMessage(
        `Não foi possível ${ativo ? "ativar" : "desativar"} o plano ${plano.nome}. Tente novamente.`,
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const exportarCsv = () => {
    const csv = [
      [
        "Plano",
        "Operadora",
        "Acomodação",
        "Abrangência",
        "Faixas etárias",
        "Status",
      ],
      ...planosFiltrados.map((plano) => [
        plano.nome,
        plano.operadoraNome,
        plano.acomodacao,
        plano.abrangencia,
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
            Consulte os planos, suas operadoras e preços por faixa etária.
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

        {errorMessage && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-red-700 bg-red-50 px-4 py-2 text-sm text-red-800"
          >
            {errorMessage}
          </p>
        )}

        <p className="mb-2 text-sm text-(--muted)" aria-live="polite">
          {isLoading
            ? "Carregando planos..."
            : `${planosFiltrados.length} plano(s) encontrado(s)`}
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-y-2 text-left text-sm">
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
                      {plano.acomodacao || "Não informada"}
                    </td>
                    <td className="px-4 py-4">
                      {plano.abrangencia || "Não informada"}
                    </td>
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
                    detailsPlano.abrangencia,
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
                      {faixa.idadeMinima} a{" "}
                      {faixa.idadeMaxima === null
                        ? "mais"
                        : `${faixa.idadeMaxima} anos`}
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
    </main>
  );
}