import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Download,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { OperadoraFormData } from "./CadastroOperadora";
import {
  buscarOperadora,
  listarOperadoras as buscarOperadoras,
  type OperadoraDetalhe,
} from "../../services/catalogos";
import { toast } from "react-toastify";

export type Operadora = OperadoraFormData & {
  id: number | string;
  ativo?: boolean;
};

type ListarOperadorasProps = {
  operadoras?: Operadora[];
  onRequestCreate?: () => void;
  onRefresh?: () => void | Operadora[] | Promise<void | Operadora[]>;
  onEdit?: (operadora: Operadora) => void;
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
  onEdit,
}: ListarOperadorasProps) {
  const [operadoras, setOperadoras] = useState<Operadora[]>(
    () => operadorasExternas ?? [],
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    column: SortColumn;
    descending: boolean;
  }>({ column: "nome", descending: false });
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
                    <td className="rounded-r-xl px-4 py-4">
                      <div className="flex justify-center gap-2">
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