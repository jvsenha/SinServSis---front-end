import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent } from "react";
import type { Associado, AssociadoStatus } from "./associadosData";
import { alterarStatus, listarAssociados } from "../../services/associados";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronsUpDown,
  Download,
  Edit,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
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

type SortColumn = (typeof columns)[number]["key"];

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

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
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
  const [searchTerm, setSearchTerm] = useState("");
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [localFilter, setLocalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    columns.map((column) => column.key),
  );
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState<{
    column: SortColumn;
    descending: boolean;
  }>({ column: "nome", descending: false });
  const [editingAssociado, setEditingAssociado] = useState<Associado | null>(
    null,
  );
  const [isAdding, setIsAdding] = useState(false);
  const [detailsAssociado, setDetailsAssociado] = useState<Associado | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState("");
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

  const associadosFiltrados = useMemo(() => {
    const termo = deferredSearchTerm.trim().toLocaleLowerCase("pt-BR");

    return associados
      .filter((associado) => {
        const correspondeBusca =
          !termo ||
          [
            associado.nome,
            associado.email,
            associado.matricula,
            associado.cargo,
            associado.localDeTrabalho,
            associado.telefone,
            associado.cpf,
          ]
            .filter(Boolean)
            .some((valor) =>
              valor!.toLocaleLowerCase("pt-BR").includes(termo),
            );
        const correspondeLocal =
          !localFilter || associado.localDeTrabalho === localFilter;
        const correspondeStatus =
          statusFilter === "todos" ||
          (statusFilter === "ativos"
            ? isAssociadoAtivo(associado)
            : !isAssociadoAtivo(associado));

        return correspondeBusca && correspondeLocal && correspondeStatus;
      })
      .sort((a, b) => {
        const first = a[sortConfig.column];
        const second = b[sortConfig.column];
        const comparison =
          typeof first === "boolean" && typeof second === "boolean"
            ? Number(first) - Number(second)
            : String(first ?? "").localeCompare(
                String(second ?? ""),
                "pt-BR",
                { numeric: true, sensitivity: "base" },
              );

        return comparison * (sortConfig.descending ? -1 : 1);
      });
  }, [associados, deferredSearchTerm, localFilter, sortConfig, statusFilter]);

  const abrirCadastro = () => {
    if (onRequestCreate) {
      onRequestCreate();
      return;
    }
    setErrorMessage("");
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

  const ordenarPor = (column: SortColumn) => {
    setSortConfig((current) => ({
      column,
      descending:
        current.column === column ? !current.descending : column === "status",
    }));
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

  const exportarCsv = () => {
    const headers = columns.map((column) => column.label);
    const rows = associadosFiltrados.map((associado) => [
      associado.nome,
      associado.matricula ?? "",
      associado.cargo ?? "",
      associado.localDeTrabalho ?? "",
      associado.telefone ?? "",
      isAssociadoAtivo(associado) ? "Ativo" : "Inativo",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => csvEscape(value)).join(";"))
      .join("\r\n");
    const link = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );

    link.href = url;
    link.download = "associados.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const atualizarLista = useCallback(async () => {
    setErrorMessage("");
    setIsLoading(true);
    try {
      if (onRefresh) {
        const resultado = await onRefresh();
        if (Array.isArray(resultado)) setAssociados(resultado);
      } else {
        setAssociados(await listarAssociados());
      }
    } catch (error) {
      setErrorMessage(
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
    setErrorMessage("");
    setAssociados((current) =>
      current.map((item) =>
        item.id === associado.id ? { ...item, status: novoStatus } : item,
      ),
    );
    try {
      await alterarStatus(associado.id, novoStatus);
    } catch {
      setAssociados((current) =>
        current.map((item) =>
          item.id === associado.id ? { ...item, status: statusAnterior } : item,
        ),
      );
      setErrorMessage("Não foi possível alterar o status do associado.");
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
    setErrorMessage("");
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
    } catch {
      setErrorMessage("Não foi possível salvar. Confira os dados e tente novamente.");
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
      <div className="rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <button
                type="button"
                className={`${controlClass} min-w-32 justify-between`}
                aria-expanded={columnsOpen}
                aria-haspopup="dialog"
                onClick={() => setColumnsOpen((open) => !open)}
              >
                <span>Colunas</span>
                <span className="rounded-full bg-(--bg-second) px-2 py-0.5 text-xs">
                  {visibleColumns.length}/{columns.length}
                </span>
                <ChevronsUpDown size={14} className="shrink-0 text-(--muted)" />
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
                      {visibleColumns.length === columns.length
                        ? "Limpar"
                        : "Todas"}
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

            <label className={controlClass}>
              <span className="sr-only">Filtrar por local</span>
              <select
                value={localFilter}
                onChange={(event) => setLocalFilter(event.target.value)}
                className="cursor-pointer bg-transparent outline-none"
              >
                <option value="">Todos os locais</option>
                {locais.map((local) => (
                  <option key={local} value={local}>
                    {local}
                  </option>
                ))}
              </select>
            </label>

            <label className={controlClass}>
              <span className="sr-only">Filtrar por status</span>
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

            <div className="relative ml-2 flex items-center">
              <Search size={16} className="absolute left-3 text-(--muted)" />
              <input
                type="search"
                placeholder="Pesquisar..."
                aria-label="Pesquisar associados"
                className="w-64 rounded-full bg-(--bg) py-2 pl-9 pr-4 text-sm text-(--text) outline-none ring-1 ring-(--border) focus:ring-2 focus:ring-(--surface)"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className={iconButtonClass}
              title="Adicionar associado"
              aria-label="Adicionar associado"
              onClick={abrirCadastro}
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              className={controlClass}
              onClick={exportarCsv}
            >
              <span className="flex items-center gap-2">
                <Download size={16} /> Exportar CSV
              </span>
            </button>
            <button
              type="button"
              className={iconButtonClass}
              title="Atualizar lista"
              aria-label="Atualizar lista"
              disabled={isLoading}
              onClick={atualizarLista}
            >
              <RefreshCw
                size={16}
                className={isLoading ? "animate-spin" : undefined}
              />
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

        <div className="mb-2 text-sm text-(--muted)" aria-live="polite">
          {isLoading
            ? "Carregando associados..."
            : `${associadosFiltrados.length} associado(s) encontrado(s)`}
          {selectedIds.length > 0 && ` · ${selectedIds.length} selecionado(s)`}
        </div>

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
                    const isSorted = sortConfig.column === column.key;
                    return (
                      <th
                        key={column.key}
                        className="px-4 pb-4 font-medium"
                        aria-sort={
                          isSorted
                            ? sortConfig.descending
                              ? "descending"
                              : "ascending"
                            : "none"
                        }
                      >
                        <button
                          type="button"
                          onClick={() => ordenarPor(column.key)}
                          aria-label={`Ordenar por ${column.label}${
                            isSorted
                              ? sortConfig.descending
                                ? ", decrescente"
                                : ", crescente"
                              : ""
                          }`}
                          className="inline-flex items-center gap-1 rounded px-1 py-1 text-left transition-colors hover:bg-(--bg-second) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border)"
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
                              className="opacity-60"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </th>
                    );
                  })}
                <th className="px-4 pb-4 text-center font-medium">Ações</th>
              </tr>
            </thead>

            <tbody>
              {associadosFiltrados.map((associado) => {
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
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-(--bg-second-2) px-3 py-1 text-xs font-medium text-(--text)">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isAssociadoAtivo(associado)
                                ? "bg-(--border)"
                                : "bg-(--muted)"
                            }`}
                          />
                          {isAssociadoAtivo(associado) ? "Ativo" : "Inativo"}
                        </span>
                      </td>
                    )}
                    <td className="rounded-r-xl px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          title="Editar associado"
                          aria-label={`Editar ${associado.nome}`}
                          className={iconButtonClass}
                          onClick={() => {
                            setErrorMessage("");
                            if (onEdit) {
                              void onEdit(associado);
                              return;
                            }
                            setEditingAssociado(associado);
                            setIsAdding(false);
                          }}
                        >
                          <Edit size={14} />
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
                          <RefreshCw size={14} />
                        </button>
                        <button
                          type="button"
                          title="Ver detalhes"
                          aria-label={`Ver detalhes de ${associado.nome}`}
                          className={iconButtonClass}
                          onClick={() => setDetailsAssociado(associado)}
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {associadosFiltrados.length === 0 && (
                <tr>
                  <td
                    colSpan={
                      2 +
                      columns.filter((column) =>
                        visibleColumns.includes(column.key),
                      ).length
                    }
                    className="rounded-xl bg-(--bg) px-4 py-10 text-center text-(--muted)"
                  >
                    {isLoading
                      ? "Carregando associados..."
                      : "Nenhum associado encontrado com esses filtros."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(isAdding || editingAssociado) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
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
                  setErrorMessage("");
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
              {errorMessage && (
                <p role="alert" className="text-sm text-red-800 sm:col-span-2">
                  {errorMessage}
                </p>
              )}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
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
