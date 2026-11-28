import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Download,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import type { OperadoraFormData } from "./CadastroOperadora";
import { listarOperadoras as buscarOperadoras } from "../../services/catalogos";

export type Operadora = OperadoraFormData & {
  id: number | string;
  ativo?: boolean;
};

type ListarOperadorasProps = {
  operadoras?: Operadora[];
  onRequestCreate?: () => void;
  onRefresh?: () => void | Operadora[] | Promise<void | Operadora[]>;
  onToggleStatus?: (
    id: Operadora["id"],
    ativo: boolean,
  ) => void | Promise<void>;
};

type SortColumn = keyof OperadoraFormData;

const columns: { key: SortColumn; label: string }[] = [
  { key: "nome", label: "Operadora" },
  { key: "registroANS", label: "Registro ANS" },
  { key: "telefone", label: "Telefone" },
  { key: "email", label: "E-mail comercial" },
];

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function ListarOperadoras({
  operadoras: operadorasExternas,
  onRequestCreate,
  onRefresh,
  onToggleStatus,
}: ListarOperadorasProps) {
  const [operadoras, setOperadoras] = useState<Operadora[]>(
    () => operadorasExternas ?? [],
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    column: SortColumn;
    descending: boolean;
  }>({ column: "nome", descending: false });
  const [errorMessage, setErrorMessage] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(operadorasExternas === undefined);
  const [updatingId, setUpdatingId] = useState<Operadora["id"] | null>(null);

  useEffect(() => {
    if (operadorasExternas !== undefined) setOperadoras(operadorasExternas);
  }, [operadorasExternas]);

  useEffect(() => {
    if (operadorasExternas !== undefined) return;
    void buscarOperadoras()
      .then(setOperadoras)
      .catch((error: unknown) => {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as operadoras.",
        );
      })
      .finally(() => setIsLoading(false));
  }, [operadorasExternas]);

  const operadorasFiltradas = useMemo(() => {
    const termo = searchTerm.trim().toLocaleLowerCase("pt-BR");

    return operadoras
      .filter((operadora) =>
        !termo
          ? true
          : [
              operadora.nome,
              operadora.registroANS,
              operadora.telefone,
              operadora.email,
            ].some((valor) =>
              valor ? valor.toLocaleLowerCase("pt-BR").includes(termo) : false,
            ),
      )
      .sort((a, b) => {
        const valA = a[sortConfig.column] ?? "";
        const valB = b[sortConfig.column] ?? "";
        const comparison = valA.localeCompare(valB, "pt-BR", {
          numeric: true,
          sensitivity: "base",
        });
        return comparison * (sortConfig.descending ? -1 : 1);
      });
  }, [operadoras, searchTerm, sortConfig]);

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
        if (Array.isArray(resultado)) setOperadoras(resultado);
      } else {
        setOperadoras(await buscarOperadoras());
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

  const alternarStatus = async (operadora: Operadora) => {
    const novoStatus = operadora.ativo === false;
    setErrorMessage("");
    setUpdatingId(operadora.id);
    try {
      await onToggleStatus?.(operadora.id, novoStatus);
      setOperadoras((atuais) =>
        atuais.map((item) =>
          item.id === operadora.id ? { ...item, ativo: novoStatus } : item,
        ),
      );
    } catch {
      setErrorMessage(
        `Não foi possível ${novoStatus ? "ativar" : "desativar"} ${operadora.nome}. Tente novamente.`,
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const exportarCsv = () => {
    const csv = [
      columns.map((column) => column.label),
      ...operadorasFiltradas.map((operadora) => [
        operadora.nome,
        operadora.registroANS,
        operadora.telefone,
        operadora.email,
      ]),
    ]
      .map((row) => row.map(csvEscape).join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");

    link.href = url;
    link.download = "operadoras.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="rounded-[2rem] border border-(--border) bg-(--bg-second) p-6 shadow-sm">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-(--text)">
            Operadoras cadastradas
          </h1>
          <p className="mt-2 text-sm text-(--muted)">
            Consulte e gerencie as operadoras de saúde.
          </p>
        </header>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex items-center">
            <Search
              size={16}
              aria-hidden="true"
              className="absolute left-3 text-(--muted)"
            />
            <input
              type="search"
              aria-label="Pesquisar operadoras"
              placeholder="Pesquisar operadoras..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-64 rounded-full bg-(--bg) py-2 pl-9 pr-4 text-sm text-(--text) outline-none ring-1 ring-(--border) focus:ring-2 focus:ring-(--surface)"
            />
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
              aria-label="Atualizar lista de operadoras"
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
              Cadastrar operadora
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
            ? "Carregando operadoras..."
            : `${operadorasFiltradas.length} operadora(s) encontrada(s)`}
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] border-separate border-spacing-y-2 text-left text-sm">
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
                <th scope="col" className="px-4 pb-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 pb-3 text-center font-medium">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {operadorasFiltradas.map((operadora) => {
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
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-(--bg-second-2) px-3 py-1 text-xs font-medium">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            ativo ? "bg-(--border)" : "bg-(--muted)"
                          }`}
                        />
                        {ativo ? "Ativa" : "Inativa"}
                      </span>
                    </td>
                    <td className="rounded-r-xl px-4 py-4 text-center">
                      <button
                        type="button"
                        title={
                          ativo
                            ? "Desativar operadora"
                            : "Ativar operadora"
                        }
                        disabled={updatingId === id}
                        aria-label={`${ativo ? "Desativar" : "Ativar"} operadora ${nome}`}
                        className={iconButtonClass}
                        onClick={() => alternarStatus(operadora)}
                      >
                        <RefreshCw
                          size={14}
                          className={
                            updatingId === id ? "animate-spin" : ""
                          }
                          aria-hidden="true"
                        />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {operadorasFiltradas.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length + 2}
                    className="rounded-xl bg-(--bg) px-4 py-10 text-center text-(--muted)"
                  >
                    {isLoading
                      ? "Carregando operadoras..."
                      : "Nenhuma operadora encontrada."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}