import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  Pencil,
  Power,
  X,
} from "lucide-react";
import {
  alterarStatusBeneficiario,
  buscarDetalhesBeneficiario,
  listarBeneficiarios,
} from "../../services/beneficiarios";
import type { Beneficiario } from "../../services/beneficiarios";
import { listarPlanosApi } from "../../services/catalogos";
import { toast } from "react-toastify";
import { useTableManager } from "../../hooks/useTableManager";
import { exportCsv } from "../../utils/exportData";
import { TableHeader } from "../../components/Table/TableHeader";
import { TablePagination } from "../../components/Table/TablePagination";
import { TableEmptyState, TableSkeleton } from "../../components/Table/TableStates";
import { TableToolbar } from "../../components/Table/TableToolbar";
import { tableFilterClass } from "../../components/Table/tableStyles";
import { StatusBadge } from "../../components/Table/StatusBadge";

type ListarBeneficiarioProps = {
  onRequestCreate?: () => void;
  onEdit?: (beneficiario: Beneficiario) => void;
};

const columns = [
  { key: "associado", label: "Associado" },
  { key: "dataInicio", label: "Início do plano" },
  { key: "nomePlano", label: "Plano" },
  { key: "titular", label: "Titularidade" },
  { key: "ativo", label: "Status" },
] as const;

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";

function formatDate(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value || "N/A";
}

function getStatusLabel(status: boolean | null) {
  if (status === true) return "Ativo";
  if (status === false) return "Inativo";
  return "Não informado";
}

export function ListarBeneficiario({
  onRequestCreate,
  onEdit,
}: ListarBeneficiarioProps) {
  const [beneficiarios, setBeneficiarios] = useState<Beneficiario[]>([]);
  const [statusFilter, setStatusFilter] = useState("todos");
  const [tipoFilter, setTipoFilter] = useState("todos");
  const [planoFilter, setPlanoFilter] = useState("");
  const [operadoraFilter, setOperadoraFilter] = useState("");
  const [planosCatalogo, setPlanosCatalogo] = useState<
    Awaited<ReturnType<typeof listarPlanosApi>>
  >([]);
  const [details, setDetails] = useState<Beneficiario | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<Beneficiario["id"] | null>(null);

  const atualizarLista = async (refresh = false) => {
    setIsLoading(true);
    setIsRefreshing(refresh);
    try {
      setBeneficiarios(await listarBeneficiarios());
    } catch (error) {
      setBeneficiarios([]);
      toast.error(
        error instanceof Error
          ? `Não foi possível carregar os beneficiários: ${error.message}`
          : "Não foi possível carregar os beneficiários.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void atualizarLista();
  }, []);

  useEffect(() => {
    let active = true;
    listarPlanosApi()
      .then((result) => {
        if (active) setPlanosCatalogo(result);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            error instanceof Error
              ? `Não foi possível carregar os planos para os filtros: ${error.message}`
              : "Não foi possível carregar os planos para os filtros.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const planos = useMemo(
    () => {
      if (planosCatalogo.length > 0) {
        return planosCatalogo.map((plano) => ({
          id: String(plano.id),
          nome: plano.nome,
        }));
      }
      return [...new Map(
          beneficiarios.map((item) => [
            String(item.planoId ?? item.nomePlano ?? ""),
            {
              id: String(item.planoId ?? item.nomePlano ?? ""),
              nome: item.nomePlano ?? `Plano ${item.planoId ?? ""}`,
            },
          ]),
        ).values()].filter((item) => item.id);
    },
    [beneficiarios, planosCatalogo],
  );
  const operadoras = useMemo(
    () =>
      [...new Set(
        planosCatalogo
          .map((plano) => plano.operadoraNome)
          .filter(Boolean),
      )].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [planosCatalogo],
  );
  const operadoraPorPlano = useMemo(
    () =>
      new Map(
        planosCatalogo.map((plano) => [
          String(plano.id),
          plano.operadoraNome,
        ]),
      ),
    [planosCatalogo],
  );
  const beneficiariosPorFiltro = useMemo(
    () =>
      beneficiarios.filter(
        (beneficiario) =>
          (statusFilter === "todos" ||
            (statusFilter === "ativos" && beneficiario.ativo === true) ||
            (statusFilter === "inativos" && beneficiario.ativo === false)) &&
          (tipoFilter === "todos" ||
            (tipoFilter === "titular" && beneficiario.titular) ||
            (tipoFilter === "dependente" && !beneficiario.titular)) &&
          (!planoFilter ||
            String(beneficiario.planoId ?? beneficiario.nomePlano ?? "") ===
              planoFilter) &&
          (!operadoraFilter ||
            operadoraPorPlano.get(String(beneficiario.planoId ?? "")) ===
              operadoraFilter),
      ),
    [beneficiarios, operadoraFilter, operadoraPorPlano, planoFilter, statusFilter, tipoFilter],
  );
  const searchableText = useCallback(
    (beneficiario: Beneficiario) =>
      `${beneficiario.nomeBeneficiario ?? ""} ${beneficiario.nomeAssociado ?? ""} ${beneficiario.nomeDependente ?? ""} ${beneficiario.nomePlano ?? ""} ${beneficiario.planoId ?? ""} ${operadoraPorPlano.get(String(beneficiario.planoId ?? "")) ?? ""}`,
    [operadoraPorPlano],
  );
  const sortValue = useCallback((beneficiario: Beneficiario, key: string) => {
    if (key === "associado") {
      return (
        beneficiario.nomeBeneficiario ??
        beneficiario.nomeAssociado ??
        `Associado ${beneficiario.associadoId ?? ""}`
      );
    }
    if (key === "ativo") return getStatusLabel(beneficiario.ativo);
    if (key === "titular") return beneficiario.titular;
    if (key === "nomePlano") {
      return beneficiario.nomePlano ?? `Plano ${beneficiario.planoId ?? ""}`;
    }
    return beneficiario[key as keyof Beneficiario];
  }, []);
  const table = useTableManager(beneficiariosPorFiltro, {
    searchableText,
    sortValue,
    initialSort: { key: "associado", direction: "asc" },
    filtersKey: `${statusFilter}:${tipoFilter}:${planoFilter}:${operadoraFilter}`,
  });
  const limparFiltros = () => {
    table.setSearchTerm("");
    setStatusFilter("todos");
    setTipoFilter("todos");
    setPlanoFilter("");
    setOperadoraFilter("");
  };
  const exportarCsv = () =>
    exportCsv(
      "beneficiarios.csv",
      columns.map((column) => column.label),
      table.filteredData.map((beneficiario) => [
        beneficiario.nomeBeneficiario ??
          beneficiario.nomeAssociado ??
          `Associado ${beneficiario.associadoId ?? ""}`,
        formatDate(beneficiario.dataInicio),
        beneficiario.nomePlano ?? String(beneficiario.planoId ?? "N/A"),
        beneficiario.titular ? "Titular" : "Dependente",
        getStatusLabel(beneficiario.ativo),
      ]),
    );

  const alternarStatus = async (beneficiario: Beneficiario) => {
    const statusAnterior = beneficiario.ativo;
    const statusOtimista = !statusAnterior;
    setUpdatingId(beneficiario.id);
    setBeneficiarios((current) =>
      current.map((item) =>
        item.id === beneficiario.id
          ? { ...item, ativo: statusOtimista }
          : item,
      ),
    );
    setDetails((current) =>
      current?.id === beneficiario.id
        ? { ...current, ativo: statusOtimista }
        : current,
    );
    try {
      const statusConfirmado = await alterarStatusBeneficiario(
        beneficiario.id,
      );
      const statusFinal = statusConfirmado ?? statusOtimista;
      setBeneficiarios((current) =>
        current.map((item) =>
          item.id === beneficiario.id
            ? { ...item, ativo: statusFinal }
            : item,
        ),
      );
      setDetails((current) =>
        current?.id === beneficiario.id
          ? { ...current, ativo: statusFinal }
          : current,
      );
      toast.success(
        `Beneficiário ${statusFinal ? "ativado" : "inativado"} com sucesso.`,
      );
      try {
        setBeneficiarios(await listarBeneficiarios());
      } catch (error) {
        toast.error(
          error instanceof Error
            ? `Status alterado, mas a lista não pôde ser atualizada: ${error.message}`
            : "Status alterado, mas a lista não pôde ser atualizada.",
        );
      }
    } catch (error) {
      setBeneficiarios((current) =>
        current.map((item) =>
          item.id === beneficiario.id
            ? { ...item, ativo: statusAnterior }
            : item,
        ),
      );
      setDetails((current) =>
        current?.id === beneficiario.id
          ? { ...current, ativo: statusAnterior }
          : current,
      );
      toast.error(
        error instanceof Error
          ? `Não foi possível alterar o status do beneficiário: ${error.message}`
          : "Não foi possível alterar o status do beneficiário.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const verDetalhes = async (beneficiario: Beneficiario) => {
    setDetails(beneficiario);
    setDetailsLoading(true);
    try {
      setDetails(await buscarDetalhesBeneficiario(beneficiario.id));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os detalhes do beneficiário.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="table-print-root rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <TableHeader
          title="Beneficiários"
          description="Consulte e gerencie os beneficiários dos planos de saúde."
          isRefreshing={isRefreshing || isLoading}
          onRefresh={() => void atualizarLista(true)}
          onExport={exportarCsv}
          onCreate={onRequestCreate}
          createLabel="Novo beneficiário"
        />
        <TableToolbar
          searchTerm={table.searchTerm}
          onSearchChange={table.setSearchTerm}
          searchLabel="Buscar beneficiário, titular ou plano"
          placeholder="Nome do beneficiário, titular ou plano..."
          hasActiveFilters={
            Boolean(table.searchTerm) ||
            statusFilter !== "todos" ||
            tipoFilter !== "todos" ||
            Boolean(planoFilter) ||
            Boolean(operadoraFilter)
          }
          onClearFilters={limparFiltros}
          visibleCount={table.paginatedData.length}
          totalCount={table.totalCount}
          totalLabel="beneficiários"
        >
          <label>
            <span className="sr-only">Filtrar por tipo</span>
            <select
              value={tipoFilter}
              onChange={(event) => setTipoFilter(event.target.value)}
              className={tableFilterClass}
            >
              <option value="todos">Titulares e dependentes</option>
              <option value="titular">Titulares</option>
              <option value="dependente">Dependentes</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrar por operadora</span>
            <select
              value={operadoraFilter}
              onChange={(event) => setOperadoraFilter(event.target.value)}
              className={tableFilterClass}
            >
              <option value="">Todas as operadoras</option>
              {operadoras.map((operadora) => (
                <option key={operadora} value={operadora}>
                  {operadora}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrar por plano</span>
            <select
              value={planoFilter}
              onChange={(event) => setPlanoFilter(event.target.value)}
              className={tableFilterClass}
            >
              <option value="">Todos os planos</option>
              {planos.map((plano) => (
                <option key={plano.id} value={plano.id}>
                  {plano.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrar por status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={tableFilterClass}
            >
              <option value="todos">Todos os status</option>
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
            </select>
          </label>
        </TableToolbar>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-y-2 text-left text-sm">
            <thead className="text-(--muted)">
              <tr>
                <th className="px-4 pb-3 font-medium">#</th>
                {columns.map((column) => {
                  const sorted = table.sortConfig?.key === column.key;
                  return (
                    <th
                      key={column.key}
                      className="px-4 pb-3 font-medium"
                      aria-sort={
                        sorted
                          ? table.sortConfig?.direction === "desc"
                            ? "descending"
                            : "ascending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        onClick={() => table.sortBy(column.key)}
                        className="inline-flex items-center gap-1"
                      >
                        {column.label}
                        {sorted ? (
                          table.sortConfig?.direction === "desc" ? (
                            <ArrowDown size={14} />
                          ) : (
                            <ArrowUp size={14} />
                          )
                        ) : (
                          <ArrowUpDown size={14} />
                        )}
                      </button>
                    </th>
                  );
                })}
                <th className="px-4 pb-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton columns={columns.length + 2} />
              ) : table.paginatedData.map((beneficiario) => (
                <tr key={beneficiario.id} className="bg-(--bg) hover:bg-(--bg-second)">
                  <td className="rounded-l-xl px-4 py-4 font-medium text-(--muted)">
                    {beneficiario.id}
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-semibold text-(--text)">
                      {beneficiario.nomeBeneficiario ??
                        beneficiario.nomeAssociado ??
                        (beneficiario.associadoId !== undefined
                          ? `Associado #${beneficiario.associadoId}`
                          : "Associado não informado")}
                    </span>
                    {!beneficiario.titular && beneficiario.nomeAssociado && (
                      <span className="block text-xs text-(--muted)">
                        Titular: {beneficiario.nomeAssociado}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-(--text)">
                    {formatDate(beneficiario.dataInicio)}
                  </td>
                  <td className="px-4 py-4 text-(--text)">
                    {beneficiario.nomePlano ??
                      (beneficiario.planoId !== undefined
                        ? `#${beneficiario.planoId}`
                        : "Não informado")}
                  </td>
                  <td className="px-4 py-4 text-(--text)">
                    {beneficiario.titular ? "Titular" : "Dependente"}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge active={beneficiario.ativo} />
                  </td>
                  <td className="rounded-r-xl px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        title="Editar beneficiário"
                        aria-label={`Editar beneficiário ${beneficiario.id}`}
                        className={iconButtonClass}
                        onClick={() => onEdit?.(beneficiario)}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        title="Alternar status do beneficiário"
                        aria-label={`Alternar status do beneficiário ${beneficiario.id}`}
                        className={iconButtonClass}
                        disabled={updatingId === beneficiario.id}
                        onClick={() => void alternarStatus(beneficiario)}
                      >
                        <Power
                          size={14}
                          className={
                            updatingId === beneficiario.id ? "animate-spin" : ""
                          }
                        />
                      </button>
                      <button
                        type="button"
                        title="Ver detalhes"
                        aria-label={`Ver detalhes do beneficiário ${beneficiario.id}`}
                        className={iconButtonClass}
                        onClick={() => void verDetalhes(beneficiario)}
                      >
                        <Eye size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && table.totalCount === 0 && (
                <TableEmptyState
                  colSpan={columns.length + 2}
                  title="Nenhum beneficiário encontrado"
                  onClear={table.searchTerm || statusFilter !== "todos" || tipoFilter !== "todos" || planoFilter || operadoraFilter ? limparFiltros : undefined}
                  onCreate={onRequestCreate}
                  createLabel="Novo beneficiário"
                />
              )}
            </tbody>
          </table>
        </div>
        <div className="table-print-hide">
          <TablePagination
            currentPage={table.currentPage}
            totalPages={table.totalPages}
            pageSize={table.pageSize}
            totalCount={table.totalCount}
            onPageSizeChange={table.setPageSize}
            onPrevious={table.previousPage}
            onNext={table.nextPage}
          />
        </div>
      </div>

      {details && (
        <div className="table-print-hide fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="beneficiario-details-title"
            className="w-full max-w-md rounded-2xl border border-(--border) bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="beneficiario-details-title"
                className="text-xl font-bold text-(--text)"
              >
                Detalhes do beneficiário
              </h2>
              <button
                type="button"
                className={iconButtonClass}
                aria-label="Fechar detalhes"
                onClick={() => {
                  setDetails(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            {detailsLoading ? (
              <p role="status" className="py-8 text-center text-sm text-(--muted)">
                Carregando detalhes...
              </p>
            ) : (
              <dl className="grid gap-3 text-sm">
                {[
                  ["ID", details.id],
                  [
                    "Beneficiário",
                    details.nomeBeneficiario ??
                      details.nomeDependente ??
                      details.nomeAssociado ??
                      "Não informado",
                  ],
                  ...(!details.titular && details.nomeAssociado
                    ? [["Titular", details.nomeAssociado] as const]
                    : []),
                  ["Data de início", formatDate(details.dataInicio)],
                  ["Data de nascimento", formatDate(details.dataNasc ?? "")],
                  ["Idade", details.idade ?? "Não informada"],
                  ["Titular", details.titular ? "Sim" : "Não"],
                  [
                    "Plano",
                    details.nomePlano ?? details.planoId ?? "Não informado",
                  ],
                  [
                    "Dependente",
                    details.nomeDependente ??
                      details.dependenteId ??
                      "Não informado",
                  ],
                  [
                    "Mensalidade",
                    details.mensalidade === undefined ||
                    details.mensalidade === null
                      ? "Não informada"
                      : details.mensalidade.toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        }),
                  ],
                  ["Status", getStatusLabel(details.ativo)],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-3 gap-2">
                    <dt className="font-semibold text-(--text)">{label}</dt>
                    <dd className="col-span-2 break-words text-(--muted)">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                className={controlClass}
                onClick={() => setDetails(null)}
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