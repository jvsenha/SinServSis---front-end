import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent } from "react";
import type { Associado, AssociadoStatus } from "./associadosData";
import { alterarStatus, listarAssociados } from "../../services/associados";
import { toast } from "react-toastify";
import { useTableManager } from "../../hooks/useTableManager";
import { exportCsv } from "../../utils/exportData";
import { TableHeader } from "../../components/Table/TableHeader";
import { TablePagination } from "../../components/Table/TablePagination";
import { TableEmptyState, TableSkeleton } from "../../components/Table/TableStates";
import { TableToolbar } from "../../components/Table/TableToolbar";
import { tableFilterClass } from "../../components/Table/tableStyles";
import { StatusBadge } from "../../components/Table/StatusBadge";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Eye,
  Pencil,
  Power,
  X,
} from "lucide-react";

type AssociadoForm = Omit<Associado, "id">;

type ListarAssocProps = {
  associados?: Associado[];
  onRequestCreate?: () => void;
  onAdd?: (associado: AssociadoForm) => void | Promise<void>;
  onEdit?: (associado: Associado) => void | Promise<void>;
  onRefresh?: () => void | Associado[] | Promise<void | Associado[]>;
};

const columns = [
  { key: "nome", label: "Nome" },
  { key: "matricula", label: "Matrícula" },
  { key: "cargo", label: "Cargo" },
  { key: "localDeTrabalho", label: "Local" },
  { key: "telefone", label: "Telefone" },
  { key: "status", label: "Status" },
] as const;

const emptyForm: AssociadoForm = {
  nome: "",
  email: "",
  matricula: "",
  cargo: "",
  localDeTrabalho: "",
  telefone: "",
  plano: false,
  cpf: "",
};

const inputClass =
  "h-10 w-full rounded-lg border border-(--border) bg-(--bg) px-3 text-(--text) outline-none focus:ring-2 focus:ring-(--surface)";
const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";

function getInitials(name: string) {
  return name.trim().slice(0, 2).toUpperCase() || "??";
}

function isAssociadoAtivo(associado: Associado) {
  return (
    associado.status === true || associado.status === "STATUS_ATIVO"
  );
}

function statusDoAssociado(associado: Associado): boolean | null {
  if (isAssociadoAtivo(associado)) return true;
  if (
    associado.status === false ||
    associado.status === "STATUS_INATIVO"
  ) {
    return false;
  }
  return null;
}

export function ListarAssoc({
  associados: associadosExternos,
  onRequestCreate,
  onAdd,
  onEdit,
  onRefresh,
}: ListarAssocProps) {
  const [associados, setAssociados] = useState<Associado[]>(
    () => associadosExternos ?? [],
  );
  const [isLoading, setIsLoading] = useState(associadosExternos === undefined);
  const [selectedIds, setSelectedIds] = useState<Array<Associado["id"]>>([]);
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const [localFilter, setLocalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [vinculoFilter, setVinculoFilter] = useState("");
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    columns.map((column) => column.key),
  );
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [editingAssociado, setEditingAssociado] = useState<Associado | null>(
    null,
  );
  const [isAdding, setIsAdding] = useState(false);
  const [detailsAssociado, setDetailsAssociado] = useState<Associado | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (associadosExternos !== undefined) setAssociados(associadosExternos);
  }, [associadosExternos]);

  const locais = useMemo(
    () =>
      [...new Set(associados.map((associado) => associado.localDeTrabalho)
        .filter((local): local is string => Boolean(local)))].sort((a, b) =>
        a.localeCompare(b, "pt-BR"),
      ),
    [associados],
  );

  const vinculos = useMemo(
    () =>
      [...new Set(
        associados
          .map((associado) => associado.vinculoDeTrabalho)
          .filter((vinculo): vinculo is string => Boolean(vinculo)),
      )].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [associados],
  );
  const associadosPorFiltro = useMemo(
    () =>
      associados.filter(
        (associado) =>
          (!localFilter || associado.localDeTrabalho === localFilter) &&
          (!vinculoFilter || associado.vinculoDeTrabalho === vinculoFilter) &&
          (statusFilter === "todos" ||
            (statusFilter === "ativos" && isAssociadoAtivo(associado)) ||
            (statusFilter === "inativos" && !isAssociadoAtivo(associado))),
      ),
    [associados, localFilter, statusFilter, vinculoFilter],
  );
  const searchableText = useCallback(
    (associado: Associado) =>
      `${associado.nome} ${associado.email ?? ""} ${associado.cpf ?? ""} ${associado.matricula ?? ""} ${associado.cargo ?? ""} ${associado.localDeTrabalho ?? ""} ${associado.telefone ?? ""}`,
    [],
  );
  const sortValue = useCallback((associado: Associado, key: string) => {
    if (key === "status") return isAssociadoAtivo(associado);
    return associado[key as keyof Associado];
  }, []);
  const table = useTableManager(associadosPorFiltro, {
    searchableText,
    sortValue,
    initialSort: { key: "nome", direction: "asc" },
    filtersKey: `${localFilter}:${statusFilter}:${vinculoFilter}`,
  });
  const associadosFiltrados = table.filteredData;

  const abrirCadastro = () => {
    if (onRequestCreate) {
      onRequestCreate();
      return;
    }
    setEditingAssociado(null);
    setIsAdding(true);
  };

  const alternarColuna = (key: string) => {
    setVisibleColumns((current) =>
      current.includes(key)
        ? current.filter((column) => column !== key)
        : [...current, key],
    );
  };

  const alternarSelecao = (id: Associado["id"]) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id],
    );
  };

  const selecionarTodosFiltrados = () => {
    const idsVisiveis = associadosFiltrados.map((associado) => associado.id);
    const idsVisiveisSet = new Set(idsVisiveis);

    setSelectedIds((current) => {
      const currentSet = new Set(current);
      const todosSelecionados =
        idsVisiveis.length > 0 &&
        idsVisiveis.every((id) => currentSet.has(id));

      return todosSelecionados
        ? current.filter((id) => !idsVisiveisSet.has(id))
        : [...current, ...idsVisiveis.filter((id) => !currentSet.has(id))];
    });
  };

  const exportarCsv = () =>
    exportCsv(
      "associados.csv",
      [
        ...columns.map((column) => column.label),
        "E-mail",
        "CPF",
        "Vínculo de trabalho",
      ],
      table.filteredData.map((associado) => [
        associado.nome,
        associado.matricula ?? "",
        associado.cargo ?? "",
        associado.localDeTrabalho ?? "",
        associado.telefone ?? "",
        isAssociadoAtivo(associado) ? "Ativo" : "Inativo",
        associado.email ?? "",
        associado.cpf ?? "",
        associado.vinculoDeTrabalho ?? "",
      ]),
    );

  const limparFiltros = () => {
    table.setSearchTerm("");
    setLocalFilter("");
    setVinculoFilter("");
    setStatusFilter("todos");
  };

  const atualizarLista = useCallback(async () => {
    setIsLoading(true);
    try {
      if (onRefresh) {
        const resultado = await onRefresh();
        if (Array.isArray(resultado)) setAssociados(resultado);
      } else {
        setAssociados(await listarAssociados());
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a lista. Tente novamente.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [onRefresh]);

  useEffect(() => {
    if (associadosExternos === undefined) void atualizarLista();
  }, [associadosExternos, atualizarLista]);

  const alternarStatus = async (associado: Associado) => {
    const ativo = !isAssociadoAtivo(associado);
    const novoStatus: AssociadoStatus = ativo
      ? "STATUS_ATIVO"
      : "STATUS_INATIVO";
    const statusAnterior = associado.status;
    setAssociados((current) =>
      current.map((item) =>
        item.id === associado.id ? { ...item, status: novoStatus } : item,
      ),
    );
    try {
      await alterarStatus(associado.id, novoStatus);
      toast.success(
        `Associado ${ativo ? "ativado" : "inativado"} com sucesso.`,
      );
    } catch {
      setAssociados((current) =>
        current.map((item) =>
          item.id === associado.id ? { ...item, status: statusAnterior } : item,
        ),
      );
      toast.error("Não foi possível alterar o status do associado.");
    }
  };

  const salvarAssociado = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const associadoForm: AssociadoForm = {
      nome: String(formData.get("nome")).trim(),
      email: String(formData.get("email")).trim(),
      matricula: String(formData.get("matricula")).trim(),
      cargo: String(formData.get("cargo")).trim(),
      localDeTrabalho: String(formData.get("localDeTrabalho")).trim(),
      telefone: String(formData.get("telefone")).trim(),
      cpf: String(formData.get("cpf")).trim(),
      plano: formData.get("plano") === "on",
    };

    setIsSaving(true);
    try {
      if (editingAssociado) {
        const associadoAtualizado = { ...editingAssociado, ...associadoForm };
        await onEdit?.(associadoAtualizado);
        setAssociados((current) =>
          current.map((item) =>
            item.id === associadoAtualizado.id ? associadoAtualizado : item,
          ),
        );
      } else {
        await onAdd?.(associadoForm);
        const novoAssociado: Associado = {
          ...associadoForm,
          id: Date.now(),
        };
        setAssociados((current) => [...current, novoAssociado]);
      }
      setIsAdding(false);
      setEditingAssociado(null);
      toast.success(
        editingAssociado
          ? "Associado alterado com sucesso."
          : "Associado cadastrado com sucesso.",
      );
    } catch {
      toast.error("Não foi possível salvar. Confira os dados e tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleClass = (checked: boolean) =>
    `rounded border-(--border) accent-(--border) focus:ring-(--surface) ${
      checked ? "text-(--text)" : ""
    }`;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="table-print-root rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <TableHeader
          title="Associados"
          description="Consulte e gerencie os associados cadastrados."
          isRefreshing={isLoading}
          onRefresh={() => void atualizarLista()}
          onExport={exportarCsv}
          onCreate={abrirCadastro}
          createLabel="Novo associado"
        />
        <TableToolbar
          searchTerm={table.searchTerm}
          onSearchChange={table.setSearchTerm}
          searchLabel="Buscar por nome, CPF, matrícula ou e-mail"
          placeholder="Nome, CPF, matrícula ou e-mail..."
          hasActiveFilters={
            Boolean(table.searchTerm) ||
            Boolean(localFilter) ||
            Boolean(vinculoFilter) ||
            statusFilter !== "todos"
          }
          onClearFilters={limparFiltros}
          visibleCount={table.paginatedData.length}
          totalCount={table.totalCount}
          totalLabel="associados"
        >
          <div className="table-print-hide relative">
            <button
              type="button"
              className={controlClass}
              aria-expanded={columnsOpen}
              aria-haspopup="dialog"
              onClick={() => setColumnsOpen((open) => !open)}
            >
              <span>Colunas</span>
              <span className="rounded-full bg-(--bg-second) px-2 py-0.5 text-xs">
                {visibleColumns.length}/{columns.length}
              </span>
            </button>
            {columnsOpen && (
              <div
                role="dialog"
                aria-label="Escolher colunas visíveis"
                className="absolute left-0 z-30 mt-2 w-60 rounded-xl border border-(--border) bg-(--bg) p-3 text-(--text) shadow-xl"
              >
                <div className="mb-2 flex items-center justify-between border-b border-(--border) pb-2">
                  <span className="text-sm font-semibold">Colunas visíveis</span>
                  <button
                    type="button"
                    className="text-xs font-medium text-(--muted) underline-offset-2 hover:underline"
                    onClick={() =>
                      setVisibleColumns(
                        visibleColumns.length === columns.length
                          ? []
                          : columns.map((column) => column.key),
                      )
                    }
                  >
                    {visibleColumns.length === columns.length ? "Limpar" : "Todas"}
                  </button>
                </div>
                <div className="grid gap-1">
                  {columns.map((column) => {
                    const checked = visibleColumns.includes(column.key);
                    return (
                      <label
                        key={column.key}
                        className="flex min-h-9 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-(--bg-second)"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => alternarColuna(column.key)}
                          className={toggleClass(checked)}
                        />
                        <span>{column.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <label>
            <span className="sr-only">Filtrar por vínculo de trabalho</span>
            <select
              value={vinculoFilter}
              onChange={(event) => setVinculoFilter(event.target.value)}
              className={tableFilterClass}
            >
              <option value="">Todos os vínculos</option>
              {vinculos.map((vinculo) => (
                <option key={vinculo} value={vinculo}>
                  {vinculo}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrar por local de trabalho</span>
            <select
              value={localFilter}
              onChange={(event) => setLocalFilter(event.target.value)}
              className={tableFilterClass}
            >
              <option value="">Todos os locais</option>
              {locais.map((local) => (
                <option key={local} value={local}>
                  {local}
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
        {selectedIds.length > 0 && (
          <p className="table-print-hide mb-3 text-sm text-(--muted)">
            {selectedIds.length} associado(s) selecionado(s)
          </p>
        )}

        <div className="overflow-x-auto px-2 py-1">
          <table className="w-full whitespace-nowrap border-separate border-spacing-y-3 text-left text-sm">
            <thead>
              <tr className="text-(--muted)">
                <th className="pb-4 pl-4 pr-2 font-medium">
                  <input
                    type="checkbox"
                    aria-label="Selecionar todos os associados filtrados"
                    checked={
                      associadosFiltrados.length > 0 &&
                      associadosFiltrados.every((associado) =>
                        selectedIdSet.has(associado.id),
                      )
                    }
                    onChange={selecionarTodosFiltrados}
                    className={toggleClass(false)}
                  />
                </th>
                {columns
                  .filter((column) => visibleColumns.includes(column.key))
                  .map((column) => {
                    const isSorted = table.sortConfig?.key === column.key;
                    return (
                      <th
                        key={column.key}
                        className="px-4 pb-4 font-medium"
                        aria-sort={
                          isSorted
                            ? table.sortConfig?.direction === "desc"
                              ? "descending"
                              : "ascending"
                            : "none"
                        }
                      >
                        <button
                          type="button"
                          onClick={() => table.sortBy(column.key)}
                          aria-label={`Ordenar por ${column.label}${
                            isSorted
                              ? table.sortConfig?.direction === "desc"
                                ? ", decrescente"
                                : ", crescente"
                              : ""
                          }`}
                          className="inline-flex items-center gap-1 rounded px-1 py-1 text-left transition-colors hover:bg-(--bg-second) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border)"
                        >
                          {column.label}
                          {isSorted ? (
                            table.sortConfig?.direction === "desc" ? (
                              <ArrowDown size={14} aria-hidden="true" />
                            ) : (
                              <ArrowUp size={14} aria-hidden="true" />
                            )
                          ) : (
                            <ArrowUpDown size={14} aria-hidden="true" />
                          )}
                        </button>
                      </th>
                    );
                  })}
                <th className="px-4 pb-4 text-right font-medium">Ações</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <TableSkeleton
                  columns={
                    2 +
                    columns.filter((column) =>
                      visibleColumns.includes(column.key),
                    ).length
                  }
                />
              ) : table.paginatedData.map((associado) => {
                const selecionado = selectedIdSet.has(associado.id);

                return (
                  <tr
                    key={associado.id}
                    className={`rounded-xl transition-colors hover:bg-(--bg-second) ${
                      selecionado
                        ? "relative z-10 bg-(--surface) shadow-[0_0_0_1px_var(--border)] hover:bg-(--bg-second-2)"
                        : "bg-(--bg)"
                    }`}
                  >
                    <td className="rounded-l-xl py-4 pl-4 pr-2">
                      <input
                        type="checkbox"
                        aria-label={`Selecionar ${associado.nome}`}
                        checked={selecionado}
                        onChange={() => alternarSelecao(associado.id)}
                        className={toggleClass(selecionado)}
                      />
                    </td>
                    {visibleColumns.includes("nome") && (
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-(--bg-second-2) text-xs font-bold text-(--text)">
                            {getInitials(associado.nome)}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold capitalize text-(--text)">
                              {associado.nome}
                            </span>
                            <span className="text-xs text-(--muted)">
                              {associado.email || "Sem e-mail"}
                            </span>
                          </div>
                        </div>
                      </td>
                    )}
                    {visibleColumns.includes("matricula") && (
                      <td className="px-4 py-4 font-medium text-(--text)">
                        {associado.matricula || "N/A"}
                      </td>
                    )}
                    {visibleColumns.includes("cargo") && (
                      <td className="px-4 py-4 text-(--text)">
                        {associado.cargo || "N/A"}
                      </td>
                    )}
                    {visibleColumns.includes("localDeTrabalho") && (
                      <td className="px-4 py-4 text-(--text)">
                        {associado.localDeTrabalho || "N/A"}
                      </td>
                    )}
                    {visibleColumns.includes("telefone") && (
                      <td className="px-4 py-4 text-(--text)">
                        {associado.telefone || "N/A"}
                      </td>
                    )}
                    {visibleColumns.includes("status") && (
                      <td className="px-4 py-4">
                        <StatusBadge active={statusDoAssociado(associado)} />
                      </td>
                    )}
                    <td className="rounded-r-xl px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="Editar associado"
                          aria-label={`Editar ${associado.nome}`}
                          className={iconButtonClass}
                          onClick={() => {
                            if (onEdit) {
                              void onEdit(associado);
                              return;
                            }
                            setEditingAssociado(associado);
                            setIsAdding(false);
                          }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          title={
                            isAssociadoAtivo(associado)
                              ? "Desativar associado"
                              : "Ativar associado"
                          }
                          aria-label={
                            isAssociadoAtivo(associado)
                              ? `Desativar ${associado.nome}`
                              : `Ativar ${associado.nome}`
                          }
                          className={iconButtonClass}
                          onClick={() => alternarStatus(associado)}
                        >
                          <Power size={14} />
                        </button>
                        <button
                          type="button"
                          title="Ver detalhes"
                          aria-label={`Ver detalhes de ${associado.nome}`}
                          className={iconButtonClass}
                          onClick={() => setDetailsAssociado(associado)}
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!isLoading && table.totalCount === 0 && (
                <TableEmptyState
                  colSpan={2 + columns.filter((column) => visibleColumns.includes(column.key)).length}
                  title="Nenhum associado encontrado"
                  onClear={table.searchTerm || localFilter || vinculoFilter || statusFilter !== "todos" ? limparFiltros : undefined}
                  onCreate={abrirCadastro}
                  createLabel="Novo associado"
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

      {(isAdding || editingAssociado) && (
        <div className="table-print-hide fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="associado-dialog-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-(--border) bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="associado-dialog-title"
                className="text-xl font-bold text-(--text)"
              >
                {editingAssociado ? "Editar associado" : "Adicionar associado"}
              </h2>
              <button
                type="button"
                className={iconButtonClass}
                aria-label="Fechar formulário"
                onClick={() => {
                  setIsAdding(false);
                  setEditingAssociado(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={salvarAssociado} className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["nome", "Nome", true],
                  ["email", "E-mail", false],
                  ["matricula", "Matrícula", false],
                  ["cargo", "Cargo", false],
                  ["localDeTrabalho", "Local de trabalho", false],
                  ["telefone", "Telefone", false],
                  ["cpf", "CPF", false],
                ] as const
              ).map(([name, label, required]) => (
                <label key={name} className="grid gap-1 text-sm text-(--text)">
                  {label}
                  <input
                    name={name}
                    type={name === "email" ? "email" : "text"}
                    required={required}
                    defaultValue={
                      editingAssociado?.[name] ?? emptyForm[name] ?? ""
                    }
                    className={inputClass}
                  />
                </label>
              ))}
              <label className="flex items-center gap-2 text-sm text-(--text)">
                <input
                  name="plano"
                  type="checkbox"
                  defaultChecked={editingAssociado?.plano ?? false}
                  className={toggleClass(
                    editingAssociado?.plano ?? false,
                  )}
                />
                Associado ativo
              </label>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  className={controlClass}
                  onClick={() => {
                    setIsAdding(false);
                    setEditingAssociado(null);
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 rounded-full bg-(--surface) px-4 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second-2) disabled:cursor-wait disabled:opacity-60"
                >
                  <Check size={16} />
                  {isSaving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {detailsAssociado && (
        <div className="table-print-hide fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="associado-details-title"
            className="w-full max-w-md rounded-2xl border border-(--border) bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="associado-details-title"
                className="text-xl font-bold text-(--text)"
              >
                Detalhes do associado
              </h2>
              <button
                type="button"
                className={iconButtonClass}
                aria-label="Fechar detalhes"
                onClick={() => setDetailsAssociado(null)}
              >
                <X size={18} />
              </button>
            </div>
            <dl className="grid gap-3 text-sm">
              {[
                ["Nome", detailsAssociado.nome],
                ["E-mail", detailsAssociado.email],
                ["Matrícula", detailsAssociado.matricula],
                ["CPF", detailsAssociado.cpf],
                ["Cargo", detailsAssociado.cargo],
                ["Local", detailsAssociado.localDeTrabalho],
                ["Telefone", detailsAssociado.telefone],
                [
                  "Status",
                  isAssociadoAtivo(detailsAssociado) ? "Ativo" : "Inativo",
                ],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-3 gap-2">
                  <dt className="font-semibold text-(--text)">{label}</dt>
                  <dd className="col-span-2 break-words text-(--muted)">
                    {value || "Não informado"}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                className={controlClass}
                onClick={() => setDetailsAssociado(null)}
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
