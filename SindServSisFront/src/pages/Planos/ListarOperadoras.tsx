import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  Pencil,
  X,
} from "lucide-react";
import type { OperadoraFormData } from "./CadastroOperadora";
import {
  buscarOperadora,
  listarOperadoras as buscarOperadoras,
  type OperadoraDetalhe,
} from "../../services/catalogos";
import { toast } from "react-toastify";
import { useTableManager } from "../../hooks/useTableManager";
import { exportCsv } from "../../utils/exportData";
import { TableHeader } from "../../components/Table/TableHeader";
import { TablePagination } from "../../components/Table/TablePagination";
import { TableEmptyState, TableSkeleton } from "../../components/Table/TableStates";
import { TableToolbar } from "../../components/Table/TableToolbar";
import { StatusBadge } from "../../components/Table/StatusBadge";

export type Operadora = OperadoraFormData & {
  id: number | string;
  ativo?: boolean;
  cnpj?: string;
  cidade?: string;
  estado?: string;
};

type ListarOperadorasProps = {
  operadoras?: Operadora[];
  onRequestCreate?: () => void;
  onRefresh?: () => void | Operadora[] | Promise<void | Operadora[]>;
  onEdit?: (operadora: Operadora) => void;
};

const columns: { key: keyof OperadoraFormData; label: string }[] = [
  { key: "nome", label: "Operadora" },
  { key: "registroANS", label: "Registro ANS" },
  { key: "telefone", label: "Telefone" },
  { key: "email", label: "E-mail comercial" },
];

const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";

export function ListarOperadoras({
  operadoras: operadorasExternas,
  onRequestCreate,
  onRefresh,
  onEdit,
}: ListarOperadorasProps) {
  const [operadoras, setOperadoras] = useState<Operadora[]>(
    () => operadorasExternas ?? [],
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(operadorasExternas === undefined);
  const [operadoraDetalhe, setOperadoraDetalhe] =
    useState<OperadoraDetalhe | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  useEffect(() => {
    if (operadorasExternas !== undefined) setOperadoras(operadorasExternas);
  }, [operadorasExternas]);

  useEffect(() => {
    if (operadorasExternas !== undefined) return;
    void buscarOperadoras()
      .then(setOperadoras)
      .catch((error: unknown) => {
        toast.error(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as operadoras.",
        );
      })
      .finally(() => setIsLoading(false));
  }, [operadorasExternas]);

  const atualizarLista = async () => {
    setIsRefreshing(true);
    try {
      if (onRefresh) {
        const resultado = await onRefresh();
        if (Array.isArray(resultado)) setOperadoras(resultado);
      } else {
        setOperadoras(await buscarOperadoras());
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

  const verDetalhes = async (operadora: Operadora) => {
    setOperadoraDetalhe(null);
    setIsLoadingDetails(true);
    try {
      setOperadoraDetalhe(await buscarOperadora(operadora.id));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os detalhes da operadora.",
      );
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const searchableText = useCallback(
    (operadora: Operadora) =>
      `${operadora.nome} ${operadora.cnpj ?? ""} ${operadora.registroANS} ${operadora.cidade ?? ""} ${operadora.estado ?? ""} ${operadora.telefone} ${operadora.email}`,
    [],
  );
  const sortValue = useCallback(
    (operadora: Operadora, key: string) =>
      operadora[key as keyof Operadora] ?? "",
    [],
  );
  const table = useTableManager(operadoras, {
    searchableText,
    sortValue,
    initialSort: { key: "nome", direction: "asc" },
  });
  const limparFiltros = () => table.setSearchTerm("");
  const exportarCsv = () =>
    exportCsv(
      "operadoras.csv",
      [
        ...columns.map((column) => column.label),
        "CNPJ",
        "Cidade",
        "UF",
        "Status",
      ],
      table.filteredData.map((operadora) => [
        operadora.nome,
        operadora.registroANS,
        operadora.telefone,
        operadora.email,
        operadora.cnpj ?? "",
        operadora.cidade ?? "",
        operadora.estado ?? "",
        operadora.ativo === false ? "Inativa" : "Ativa",
      ]),
    );

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="table-print-root rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <TableHeader
          title="Operadoras cadastradas"
          description="Consulte e gerencie as operadoras de saúde."
          isRefreshing={isRefreshing || isLoading}
          onRefresh={atualizarLista}
          onExport={exportarCsv}
          onCreate={onRequestCreate}
          createLabel="Nova operadora"
        />
        <TableToolbar
          searchTerm={table.searchTerm}
          onSearchChange={table.setSearchTerm}
          searchLabel="Pesquisar operadoras por nome, CNPJ, registro ANS ou cidade"
          placeholder="Nome, CNPJ, Registro ANS, cidade/UF..."
          hasActiveFilters={Boolean(table.searchTerm)}
          onClearFilters={limparFiltros}
          visibleCount={table.paginatedData.length}
          totalCount={table.totalCount}
          totalLabel="operadoras"
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] border-separate border-spacing-y-2 text-left text-sm">
            <thead>
              <tr className="text-(--muted)">
                {columns.map((column) => {
                  const isSorted = table.sortConfig?.key === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={
                        isSorted
                          ? table.sortConfig?.direction === "desc"
                            ? "descending"
                            : "ascending"
                          : "none"
                      }
                      className="px-4 pb-3 font-medium"
                    >
                      <button
                        type="button"
                        onClick={() => table.sortBy(column.key)}
                        className="inline-flex items-center gap-1 rounded px-1 py-1 text-left hover:bg-(--bg-second) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border)"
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
                <th scope="col" className="px-4 pb-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 pb-3 text-right font-medium">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton columns={columns.length + 2} />
              ) : table.paginatedData.map((operadora) => {
                const {
                  id,
                  nome,
                  registroANS,
                  telefone,
                  email,
                  ativo = true,
                } = operadora;

                return (
                  <tr
                    key={id}
                    className="bg-(--bg) text-(--text) transition-colors hover:bg-(--bg-second-2)"
                  >
                    <td className="rounded-l-xl px-4 py-4 font-semibold">
                      {nome}
                    </td>
                    <td className="px-4 py-4">{registroANS}</td>
                    <td className="px-4 py-4">{telefone}</td>
                    <td className="px-4 py-4">{email}</td>
                    <td className="px-4 py-4">
                      <StatusBadge
                        active={ativo}
                        activeLabel="Ativa"
                        inactiveLabel="Inativa"
                      />
                    </td>
                    <td className="rounded-r-xl px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          title={`Alterar ${nome}`}
                          aria-label={`Alterar operadora ${nome}`}
                          className={iconButtonClass}
                          onClick={() => onEdit?.(operadora)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          title={`Ver detalhes de ${nome}`}
                          aria-label={`Ver detalhes da operadora ${nome}`}
                          className={iconButtonClass}
                          onClick={() => void verDetalhes(operadora)}
                        >
                          <Eye size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!isLoading && table.totalCount === 0 && (
                <TableEmptyState
                  colSpan={columns.length + 2}
                  title="Nenhuma operadora encontrada"
                  onClear={table.searchTerm ? limparFiltros : undefined}
                  onCreate={onRequestCreate}
                  createLabel="Nova operadora"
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
      {(isLoadingDetails || operadoraDetalhe) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOperadoraDetalhe(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="operadora-detalhes-titulo"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-(--border) bg-(--bg) p-6 shadow-xl"
          >
            <header className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="operadora-detalhes-titulo"
                  className="text-xl font-bold text-(--text)"
                >
                  Detalhes da operadora
                </h2>
                {operadoraDetalhe && (
                  <p className="mt-1 text-sm text-(--muted)">
                    {operadoraDetalhe.nome}
                  </p>
                )}
              </div>
              <button
                type="button"
                className={iconButtonClass}
                aria-label="Fechar detalhes"
                onClick={() => {
                  setOperadoraDetalhe(null);
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            {isLoadingDetails ? (
              <p role="status" className="py-10 text-center text-(--muted)">
                Carregando detalhes...
              </p>
            ) : operadoraDetalhe ? (
              <dl className="grid gap-4 sm:grid-cols-2">
                {[
                  ["CNPJ", operadoraDetalhe.cnpj],
                  ["Registro ANS", operadoraDetalhe.registroANS],
                  ["Telefone", operadoraDetalhe.telefone],
                  ["E-mail", operadoraDetalhe.email],
                  ["Rua", operadoraDetalhe.endereco.rua],
                  ["Número", operadoraDetalhe.endereco.numero],
                  ["Complemento", operadoraDetalhe.endereco.complemento],
                  ["Bairro", operadoraDetalhe.endereco.bairro],
                  ["Cidade", operadoraDetalhe.endereco.cidade],
                  ["Estado", operadoraDetalhe.endereco.estado],
                  ["CEP", operadoraDetalhe.endereco.cep],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="min-w-0 rounded-xl border border-(--border) bg-white p-3"
                  >
                    <dt className="text-xs font-medium uppercase tracking-wide text-(--muted)">
                      {label}
                    </dt>
                    <dd className="mt-1 break-words text-sm text-(--text)">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </section>
        </div>
      )}
    </main>
  );
}