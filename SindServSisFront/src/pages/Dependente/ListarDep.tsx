import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Edit,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { listarDependentes } from "../../services/dependentes";
import type { Dependente } from "../../services/dependentes";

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

type SortColumn = (typeof columns)[number]["key"];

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
    parentesco: "Filho",
    data: "21/05/2010",
    status: null,
  },
  {
    id: "demo-2",
    associadoId: null,
    nome: "Ana Silva",
    nomeAssociado: "Maria Oliveira (demonstração)",
    parentesco: "Filha",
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

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function ListarDep({ onRequestCreate, onEdit }: ListarDepProps) {
  const [dependentes, setDependentes] = useState<Dependente[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [statusFilter, setStatusFilter] = useState("todos");
  const [sortConfig, setSortConfig] = useState<{
    column: SortColumn;
    descending: boolean;
  }>({ column: "nome", descending: false });
  const [details, setDetails] = useState<Dependente | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showingExamples, setShowingExamples] = useState(false);

  const atualizarLista = async () => {
    setErrorMessage("");
    setIsLoading(true);
    try {
      setDependentes(await listarDependentes());
      setShowingExamples(false);
    } catch (error) {
      setDependentes(demoDependentes);
      setShowingExamples(true);
      setErrorMessage(
        error instanceof Error
          ? `Não foi possível carregar os dependentes da API: ${error.message}. Exibindo exemplos para testar a listagem.`
          : "Não foi possível carregar os dependentes da API.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void atualizarLista();
  }, []);

  const dependentesFiltrados = useMemo(() => {
    const termo = deferredSearchTerm.trim().toLocaleLowerCase("pt-BR");
    return dependentes
      .filter((dependente) => {
        const statusCorresponde =
          statusFilter === "todos" ||
          (statusFilter === "ativos" && dependente.status === true) ||
          (statusFilter === "inativos" && dependente.status === false);
        const texto =
          `${dependente.nome} ${dependente.nomeAssociado} ${dependente.parentesco} ${dependente.associadoId ?? ""}`.toLocaleLowerCase("pt-BR");
        return statusCorresponde && (!termo || texto.includes(termo));
      })
      .sort((first, second) =>
        String(first[sortConfig.column] ?? "").localeCompare(
          String(second[sortConfig.column] ?? ""),
          "pt-BR",
          { numeric: true, sensitivity: "base" },
        ) * (sortConfig.descending ? -1 : 1),
      );
  }, [dependentes, deferredSearchTerm, sortConfig, statusFilter]);

  const ordenarPor = (column: SortColumn) => {
    setSortConfig((current) => ({
      column,
      descending: current.column === column ? !current.descending : false,
    }));
  };

  const exportarCsv = () => {
    const headers = columns.map((column) => column.label);
    const rows = dependentesFiltrados.map((dependente) => [
      dependente.nome,
      dependente.nomeAssociado || "Não informado",
      dependente.parentesco,
      formatDate(dependente.data),
      getStatusLabel(dependente.status),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map(csvEscape).join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "dependentes.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-(--text)">Dependentes</h1>
            <p className="mt-1 text-sm text-(--muted)">
              Consulte e gerencie os dependentes dos associados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
            <label className="relative flex items-center">
              <Search size={16} className="absolute left-3 text-(--muted)" aria-hidden="true" />
              <input
                type="search"
                placeholder="Pesquisar..."
                aria-label="Pesquisar dependentes"
                className="w-56 rounded-full bg-(--bg) py-2 pl-9 pr-4 text-sm text-(--text) outline-none ring-1 ring-(--border) focus:ring-2 focus:ring-(--surface)"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>
            <button
              type="button"
              className={iconButtonClass}
              title="Cadastrar dependente"
              aria-label="Cadastrar dependente"
              onClick={onRequestCreate}
            >
              <Plus size={18} />
            </button>
            <button type="button" className={controlClass} onClick={exportarCsv}>
              <Download size={16} />
              Exportar CSV
            </button>
            <button
              type="button"
              className={iconButtonClass}
              title="Atualizar lista"
              aria-label="Atualizar lista"
              onClick={() => void atualizarLista()}
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </header>

        {errorMessage && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {errorMessage}
          </p>
        )}
        {showingExamples && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Exemplos de demonstração para testar pesquisa, filtros, detalhes e
            navegação. Não são dados persistidos na API.
          </p>
        )}
        <p className="mb-3 text-xs text-(--muted)">
          A alteração de status e a exclusão ainda não estão disponíveis: as
          respectivas rotas não foram informadas pelo backend.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] border-separate border-spacing-y-2 text-left text-sm">
            <thead className="text-(--muted)">
              <tr>
                <th className="px-4 pb-3 font-medium">#</th>
                {columns.map((column) => {
                  const sorted = sortConfig.column === column.key;
                  return (
                    <th
                      key={column.key}
                      className="px-4 pb-3 font-medium"
                      aria-sort={sorted ? (sortConfig.descending ? "descending" : "ascending") : "none"}
                    >
                      <button type="button" onClick={() => ordenarPor(column.key)} className="inline-flex items-center gap-1">
                        {column.label}
                        {sorted && (sortConfig.descending ? <ArrowDown size={14} /> : <ArrowUp size={14} />)}
                      </button>
                    </th>
                  );
                })}
                <th className="px-4 pb-3 text-center font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {dependentesFiltrados.map((dependente) => (
                <tr key={dependente.id} className="bg-(--bg) hover:bg-(--bg-second)">
                  <td className="rounded-l-xl px-4 py-4 font-medium text-(--muted)">{dependente.id}</td>
                  <td className="px-4 py-4 font-semibold text-(--text)">{dependente.nome}</td>
                  <td className="px-4 py-4 text-(--text)">{dependente.nomeAssociado || "Não informado"}</td>
                  <td className="px-4 py-4 text-(--text)">{dependente.parentesco || "N/A"}</td>
                  <td className="px-4 py-4 text-(--text)">{formatDate(dependente.data)}</td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-(--bg-second-2) px-3 py-1 text-xs font-medium text-(--text)">
                      <span className={`h-1.5 w-1.5 rounded-full ${dependente.status === true ? "bg-green-600" : dependente.status === false ? "bg-red-500" : "bg-(--muted)"}`} />
                      {getStatusLabel(dependente.status)}
                    </span>
                  </td>
                  <td className="rounded-r-xl px-4 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button type="button" title="Alterar dependente" aria-label={`Alterar ${dependente.nome}`} className={iconButtonClass} onClick={() => onEdit?.(dependente)}>
                        <Edit size={14} />
                      </button>
                      <button type="button" title="Rota de status ainda não disponível" aria-label={`Alteração de status indisponível para ${dependente.nome}`} className={iconButtonClass} disabled>
                        <RefreshCw size={14} />
                      </button>
                      <button type="button" title="Ver detalhes" aria-label={`Ver detalhes de ${dependente.nome}`} className={iconButtonClass} onClick={() => setDetails(dependente)}>
                        <MoreHorizontal size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && dependentesFiltrados.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 2} className="rounded-xl bg-(--bg) px-4 py-10 text-center text-(--muted)">
                    Nenhum dependente encontrado com esses filtros.
                  </td>
                </tr>
              )}
              {isLoading && (
                <tr>
                  <td colSpan={columns.length + 2} className="rounded-xl bg-(--bg) px-4 py-10 text-center text-(--muted)">
                    Carregando dependentes...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {details && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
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
                ["Parentesco", details.parentesco || "Não informado"],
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