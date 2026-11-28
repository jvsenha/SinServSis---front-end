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
import {
  alterarStatusBeneficiario,
  listarBeneficiarios,
} from "../../services/beneficiarios";
import type { Beneficiario } from "../../services/beneficiarios";

type ListarBeneficiarioProps = {
  onRequestCreate?: () => void;
  onEdit?: (beneficiario: Beneficiario) => void;
};

const columns = [
  { key: "associado", label: "Associado" },
  { key: "dataNasc", label: "Nascimento" },
  { key: "dataInicio", label: "Início do plano" },
  { key: "planoId", label: "Plano" },
  { key: "titular", label: "Titularidade" },
  { key: "ativo", label: "Status" },
] as const;

type SortColumn = (typeof columns)[number]["key"];

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";

const demoBeneficiarios: Beneficiario[] = [
  {
    id: "demo-101",
    dataInicio: "01/01/2025",
    dataNasc: "15/04/1987",
    titular: true,
    planoId: 1,
    associadoId: 10,
    dependenteId: null,
    ativo: true,
    nomeAssociado: "Maria Oliveira (demonstração)",
  },
  {
    id: "demo-102",
    dataInicio: "15/03/2025",
    dataNasc: "02/08/2015",
    titular: false,
    planoId: 2,
    associadoId: 10,
    dependenteId: 13,
    ativo: false,
    nomeAssociado: "João Oliveira (demonstração)",
  },
];

function formatDate(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value || "N/A";
}

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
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
  const [searchTerm, setSearchTerm] = useState("");
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [statusFilter, setStatusFilter] = useState("todos");
  const [sortConfig, setSortConfig] = useState<{
    column: SortColumn;
    descending: boolean;
  }>({ column: "associado", descending: false });
  const [details, setDetails] = useState<Beneficiario | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showingExamples, setShowingExamples] = useState(false);

  const atualizarLista = async () => {
    setErrorMessage("");
    setIsLoading(true);
    try {
      setBeneficiarios(await listarBeneficiarios());
      setShowingExamples(false);
    } catch (error) {
      setBeneficiarios(demoBeneficiarios);
      setShowingExamples(true);
      setErrorMessage(
        error instanceof Error
          ? `Não foi possível carregar os beneficiários da API: ${error.message}. Exibindo dados de demonstração para testar a listagem e a navegação para alteração.`
          : "Não foi possível carregar os beneficiários.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void atualizarLista();
  }, []);

  const beneficiariosFiltrados = useMemo(() => {
    const termo = deferredSearchTerm.trim().toLocaleLowerCase("pt-BR");
    return beneficiarios
      .filter((beneficiario) => {
        const statusCorresponde =
          statusFilter === "todos" ||
          (statusFilter === "ativos" && beneficiario.ativo === true) ||
          (statusFilter === "inativos" && beneficiario.ativo === false);
        const texto =
          `${beneficiario.nomeAssociado ?? ""} ${beneficiario.associadoId} ${beneficiario.planoId} ${beneficiario.dependenteId ?? ""}`.toLocaleLowerCase(
            "pt-BR",
          );
        return statusCorresponde && (!termo || texto.includes(termo));
      })
      .sort((first, second) => {
        const firstValue =
          sortConfig.column === "associado"
            ? first.nomeAssociado ?? `Associado ${first.associadoId}`
            : sortConfig.column === "ativo"
              ? getStatusLabel(first.ativo)
              : sortConfig.column === "titular"
                ? first.titular
                  ? "Titular"
                  : "Dependente"
                : first[sortConfig.column];
        const secondValue =
          sortConfig.column === "associado"
            ? second.nomeAssociado ?? `Associado ${second.associadoId}`
            : sortConfig.column === "ativo"
              ? getStatusLabel(second.ativo)
              : sortConfig.column === "titular"
                ? second.titular
                  ? "Titular"
                  : "Dependente"
                : second[sortConfig.column];
        return String(firstValue ?? "").localeCompare(
          String(secondValue ?? ""),
          "pt-BR",
          { numeric: true, sensitivity: "base" },
        ) * (sortConfig.descending ? -1 : 1);
      });
  }, [beneficiarios, deferredSearchTerm, sortConfig, statusFilter]);

  const ordenarPor = (column: SortColumn) => {
    setSortConfig((current) => ({
      column,
      descending: current.column === column ? !current.descending : false,
    }));
  };

  const exportarCsv = () => {
    const headers = columns.map((column) => column.label);
    const rows = beneficiariosFiltrados.map((beneficiario) => [
      beneficiario.nomeAssociado ?? `Associado ${beneficiario.associadoId}`,
      formatDate(beneficiario.dataNasc),
      formatDate(beneficiario.dataInicio),
      String(beneficiario.planoId),
      beneficiario.titular ? "Titular" : "Dependente",
      getStatusLabel(beneficiario.ativo),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map(csvEscape).join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "beneficiarios.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const alternarStatus = async (beneficiario: Beneficiario) => {
    setErrorMessage("");
    if (String(beneficiario.id).startsWith("demo-")) {
      setBeneficiarios((current) =>
        current.map((item) =>
          item.id === beneficiario.id
            ? { ...item, ativo: !item.ativo }
            : item,
        ),
      );
      return;
    }
    try {
      await alterarStatusBeneficiario(beneficiario.id);
      if (beneficiario.ativo !== null) {
        setBeneficiarios((current) =>
          current.map((item) =>
            item.id === beneficiario.id
              ? { ...item, ativo: !beneficiario.ativo }
              : item,
          ),
        );
      }
      try {
        setBeneficiarios(await listarBeneficiarios());
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? `Status alterado, mas a lista não pôde ser atualizada: ${error.message}`
            : "Status alterado, mas a lista não pôde ser atualizada.",
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? `Não foi possível alterar o status do beneficiário: ${error.message}`
          : "Não foi possível alterar o status do beneficiário.",
      );
    }
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-(--text)">
              Beneficiários
            </h1>
            <p className="mt-1 text-sm text-(--muted)">
              Consulte e gerencie os beneficiários dos planos de saúde.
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
              <Search
                size={16}
                className="absolute left-3 text-(--muted)"
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder="Pesquisar..."
                aria-label="Pesquisar beneficiários"
                className="w-56 rounded-full bg-(--bg) py-2 pl-9 pr-4 text-sm text-(--text) outline-none ring-1 ring-(--border) focus:ring-2 focus:ring-(--surface)"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>
            <button
              type="button"
              className={iconButtonClass}
              title="Cadastrar beneficiário"
              aria-label="Cadastrar beneficiário"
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
            Os exemplos permitem testar pesquisa, filtros, detalhes, status e
            abertura da página de alteração. As ações de status são locais e
            não alteram dados do servidor.
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-y-2 text-left text-sm">
            <thead className="text-(--muted)">
              <tr>
                <th className="px-4 pb-3 font-medium">#</th>
                {columns.map((column) => {
                  const sorted = sortConfig.column === column.key;
                  return (
                    <th
                      key={column.key}
                      className="px-4 pb-3 font-medium"
                      aria-sort={
                        sorted
                          ? sortConfig.descending
                            ? "descending"
                            : "ascending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        onClick={() => ordenarPor(column.key)}
                        className="inline-flex items-center gap-1"
                      >
                        {column.label}
                        {sorted &&
                          (sortConfig.descending ? (
                            <ArrowDown size={14} />
                          ) : (
                            <ArrowUp size={14} />
                          ))}
                      </button>
                    </th>
                  );
                })}
                <th className="px-4 pb-3 text-center font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {beneficiariosFiltrados.map((beneficiario) => (
                <tr key={beneficiario.id} className="bg-(--bg) hover:bg-(--bg-second)">
                  <td className="rounded-l-xl px-4 py-4 font-medium text-(--muted)">
                    {beneficiario.id}
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-semibold text-(--text)">
                      {beneficiario.nomeAssociado ??
                        `Associado #${beneficiario.associadoId}`}
                    </span>
                    <span className="block text-xs text-(--muted)">
                      ID {beneficiario.associadoId}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-(--text)">
                    {formatDate(beneficiario.dataNasc)}
                  </td>
                  <td className="px-4 py-4 text-(--text)">
                    {formatDate(beneficiario.dataInicio)}
                  </td>
                  <td className="px-4 py-4 text-(--text)">
                    #{beneficiario.planoId}
                  </td>
                  <td className="px-4 py-4 text-(--text)">
                    {beneficiario.titular ? "Titular" : "Dependente"}
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-(--bg-second-2) px-3 py-1 text-xs font-medium text-(--text)">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          beneficiario.ativo === true
                            ? "bg-green-600"
                            : beneficiario.ativo === false
                              ? "bg-red-500"
                              : "bg-(--muted)"
                        }`}
                      />
                      {getStatusLabel(beneficiario.ativo)}
                    </span>
                  </td>
                  <td className="rounded-r-xl px-4 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        title="Alterar beneficiário"
                        aria-label={`Alterar beneficiário ${beneficiario.id}`}
                        className={iconButtonClass}
                        onClick={() => onEdit?.(beneficiario)}
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        type="button"
                        title="Alternar status do beneficiário"
                        aria-label={`Alternar status do beneficiário ${beneficiario.id}`}
                        className={iconButtonClass}
                        onClick={() => void alternarStatus(beneficiario)}
                      >
                        <RefreshCw size={14} />
                      </button>
                      <button
                        type="button"
                        title="Ver detalhes"
                        aria-label={`Ver detalhes do beneficiário ${beneficiario.id}`}
                        className={iconButtonClass}
                        onClick={() => setDetails(beneficiario)}
                      >
                        <MoreHorizontal size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && beneficiariosFiltrados.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length + 2}
                    className="rounded-xl bg-(--bg) px-4 py-10 text-center text-(--muted)"
                  >
                    Nenhum beneficiário encontrado com esses filtros.
                  </td>
                </tr>
              )}
              {isLoading && (
                <tr>
                  <td
                    colSpan={columns.length + 2}
                    className="rounded-xl bg-(--bg) px-4 py-10 text-center text-(--muted)"
                  >
                    Carregando beneficiários...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {details && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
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
                onClick={() => setDetails(null)}
              >
                <X size={18} />
              </button>
            </div>
            <dl className="grid gap-3 text-sm">
              {[
                ["ID", details.id],
                [
                  "Associado",
                  details.nomeAssociado
                    ? `${details.nomeAssociado} (#${details.associadoId})`
                    : details.associadoId,
                ],
                ["Data de início", formatDate(details.dataInicio)],
                ["Data de nascimento", formatDate(details.dataNasc)],
                ["Titular", details.titular ? "Sim" : "Não"],
                ["Plano", details.planoId],
                ["Dependente", details.dependenteId ?? "Não informado"],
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