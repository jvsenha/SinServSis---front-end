import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil, Power, X } from "lucide-react";
import {
  getParentescoLabel,
  listarDependentes,
  PARENTESCOS,
} from "../../services/dependentes";
import type { Dependente } from "../../services/dependentes";
import { toast } from "react-toastify";
import { useTableManager } from "../../hooks/useTableManager";
import { exportCsv } from "../../utils/exportData";
import { TableHeader } from "../../components/Table/TableHeader";
import { TableToolbar } from "../../components/Table/TableToolbar";
import { tableFilterClass } from "../../components/Table/tableStyles";
import { TablePagination } from "../../components/Table/TablePagination";
import { TableEmptyState, TableSkeleton } from "../../components/Table/TableStates";
import { StatusBadge } from "../../components/Table/StatusBadge";

type ListarDepProps = {
  onRequestCreate?: () => void;
  onEdit?: (dependente: Dependente) => void;
};

const columns = [
  { key: "nome", label: "Nome" },
  { key: "nomeAssociado", label: "Associado" },
  { key: "parentesco", label: "Parentesco" },
  { key: "data", label: "Nascimento" },
  { key: "status", label: "Status" },
] as const;

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second) disabled:cursor-not-allowed disabled:opacity-40";

const demoDependentes: Dependente[] = [
  {
    id: "demo-1",
    associadoId: null,
    nome: "Lucas Silva",
    nomeAssociado: "Maria Oliveira (demonstração)",
    parentesco: "FILHO",
    data: "21/05/2010",
    status: null,
  },
  {
    id: "demo-2",
    associadoId: null,
    nome: "Ana Silva",
    nomeAssociado: "Maria Oliveira (demonstração)",
    parentesco: "FILHO",
    data: "10/10/2012",
    status: null,
  },
];

function formatDate(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value || "N/A";
}

function getStatusLabel(status: boolean | null) {
  if (status === true) return "Ativo";
  if (status === false) return "Inativo";
  return "Não informado";
}

export function ListarDep({ onRequestCreate, onEdit }: ListarDepProps) {
  const [dependentes, setDependentes] = useState<Dependente[]>([]);
  const [statusFilter, setStatusFilter] = useState("todos");
  const [parentescoFilter, setParentescoFilter] = useState("");
  const [details, setDetails] = useState<Dependente | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const dependentesPorFiltro = useMemo(
    () =>
      dependentes.filter(
        (dependente) =>
          (statusFilter === "todos" ||
            (statusFilter === "ativos" && dependente.status === true) ||
            (statusFilter === "inativos" && dependente.status === false)) &&
          (!parentescoFilter || dependente.parentesco === parentescoFilter),
      ),
    [dependentes, parentescoFilter, statusFilter],
  );
  const searchableText = useCallback(
    (dependente: Dependente) =>
      `${dependente.nome} ${dependente.nomeAssociado} ${dependente.associadoId ?? ""}`,
    [],
  );
  const sortValue = useCallback(
    (dependente: Dependente, key: string) =>
      key === "status"
        ? getStatusLabel(dependente.status)
        : dependente[key as keyof Dependente],
    [],
  );
  const table = useTableManager(dependentesPorFiltro, {
    searchableText,
    sortValue,
    initialSort: { key: "nome", direction: "asc" },
    filtersKey: `${statusFilter}:${parentescoFilter}`,
  });
  const limparFiltros = () => {
    table.setSearchTerm("");
    setStatusFilter("todos");
    setParentescoFilter("");
  };
  const exportarCsv = () =>
    exportCsv(
      "dependentes.csv",
      columns.map((column) => column.label),
      table.filteredData.map((dependente) => [
        dependente.nome,
        dependente.nomeAssociado || "Não informado",
        dependente.parentesco,
        formatDate(dependente.data),
        getStatusLabel(dependente.status),
      ]),
    );

  const atualizarLista = useCallback(async () => {
    setIsLoading(true);
    setIsRefreshing(true);
    try {
      setDependentes(await listarDependentes());
    } catch (error) {
      setDependentes(demoDependentes);
      toast.error(
        error instanceof Error
          ? `Não foi possível carregar os dependentes da API: ${error.message}. Exibindo exemplos para testar a listagem.`
          : "Não foi possível carregar os dependentes da API.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void atualizarLista();
  }, [atualizarLista]);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="table-print-root rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <TableHeader
          title="Dependentes"
          description="Consulte e gerencie os dependentes dos associados."
          isRefreshing={isRefreshing}
          onRefresh={() => void atualizarLista()}
          onExport={exportarCsv}
          onCreate={onRequestCreate}
          createLabel="Novo dependente"
        />
        <p className="table-print-hide mb-3 text-xs text-(--muted)">
          A alteração de status e a exclusão ainda não estão disponíveis: as
          respectivas rotas não foram informadas pelo backend.
        </p>

        <TableToolbar
          searchTerm={table.searchTerm}
          onSearchChange={table.setSearchTerm}
          searchLabel="Pesquisar dependentes por nome ou associado"
          placeholder="Nome do dependente ou associado..."
          hasActiveFilters={
            Boolean(table.searchTerm) ||
            statusFilter !== "todos" ||
            Boolean(parentescoFilter)
          }
          onClearFilters={limparFiltros}
          visibleCount={table.paginatedData.length}
          totalCount={table.totalCount}
          totalLabel="dependentes"
        >
          <label>
            <span className="sr-only">Filtrar por parentesco</span>
            <select
              value={parentescoFilter}
              onChange={(event) => setParentescoFilter(event.target.value)}
              className={tableFilterClass}
            >
              <option value="">Todos os parentescos</option>
              {PARENTESCOS.map((parentesco) => (
                <option key={parentesco.value} value={parentesco.value}>
                  {parentesco.label}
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
          <table className="w-full min-w-[850px] border-separate border-spacing-y-2 text-left text-sm">
            <thead className="text-(--muted)">
              <tr>
                <th className="px-4 pb-3 font-medium">#</th>
                {columns.map((column) => {
                  const sorted = table.sortConfig?.key === column.key;
                  return (
                    <th
                      key={column.key}
                      className="px-4 pb-3 font-medium"
                      aria-sort={sorted ? (table.sortConfig?.direction === "desc" ? "descending" : "ascending") : "none"}
                    >
                      <button type="button" onClick={() => table.sortBy(column.key)} className="inline-flex items-center gap-1">
                        {column.label}
                        {sorted ? (table.sortConfig?.direction === "desc" ? <ArrowDown size={14} /> : <ArrowUp size={14} />) : <ArrowUpDown size={14} />}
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
              ) : table.paginatedData.map((dependente) => (
                <tr key={dependente.id} className="bg-(--bg) hover:bg-(--bg-second)">
                  <td className="rounded-l-xl px-4 py-4 font-medium text-(--muted)">{dependente.id}</td>
                  <td className="px-4 py-4 font-semibold text-(--text)">{dependente.nome}</td>
                  <td className="px-4 py-4 text-(--text)">{dependente.nomeAssociado || "Não informado"}</td>
                  <td className="px-4 py-4 text-(--text)">{getParentescoLabel(dependente.parentesco) || "N/A"}</td>
                  <td className="px-4 py-4 text-(--text)">{formatDate(dependente.data)}</td>
                  <td className="px-4 py-4">
                    <StatusBadge active={dependente.status} />
                  </td>
                  <td className="rounded-r-xl px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" title="Editar dependente" aria-label={`Editar ${dependente.nome}`} className={iconButtonClass} onClick={() => onEdit?.(dependente)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" title="Alteração de status indisponível" aria-label={`Alteração de status indisponível para ${dependente.nome}`} className={iconButtonClass} disabled>
                        <Power size={14} />
                      </button>
                      <button type="button" title="Ver detalhes" aria-label={`Ver detalhes de ${dependente.nome}`} className={iconButtonClass} onClick={() => setDetails(dependente)}>
                        <Eye size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && table.totalCount === 0 && (
                <TableEmptyState
                  colSpan={columns.length + 2}
                  title="Nenhum dependente encontrado"
                  onClear={table.searchTerm || statusFilter !== "todos" || parentescoFilter ? limparFiltros : undefined}
                  onCreate={onRequestCreate}
                  createLabel="Novo dependente"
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
          <section role="dialog" aria-modal="true" aria-labelledby="dependente-details-title" className="w-full max-w-md rounded-2xl border border-(--border) bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="dependente-details-title" className="text-xl font-bold text-(--text)">Detalhes do dependente</h2>
              <button type="button" className={iconButtonClass} aria-label="Fechar detalhes" onClick={() => setDetails(null)}>
                <X size={18} />
              </button>
            </div>
            <dl className="grid gap-3 text-sm">
              {[
                ["ID", details.id],
                ["Nome", details.nome],
                ["Associado", details.nomeAssociado || "Não informado"],
                ["ID do associado", details.associadoId ?? "Não informado"],
                ["Parentesco", getParentescoLabel(details.parentesco) || "Não informado"],
                ["Data de nascimento", formatDate(details.data)],
                ["Status", getStatusLabel(details.status)],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-3 gap-2">
                  <dt className="font-semibold text-(--text)">{label}</dt>
                  <dd className="col-span-2 break-words text-(--muted)">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex justify-end">
              <button type="button" className={controlClass} onClick={() => setDetails(null)}>Fechar</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}