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
  buscarDetalhesBeneficiario,
  listarBeneficiarios,
} from "../../services/beneficiarios";
import type { Beneficiario } from "../../services/beneficiarios";
import { toast } from "react-toastify";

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

type SortColumn = (typeof columns)[number]["key"];

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";
const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full bg-(--bg) text-(--text) shadow-sm ring-1 ring-(--border) hover:bg-(--bg-second)";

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
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<Beneficiario["id"] | null>(null);

  const atualizarLista = async () => {
    setIsLoading(true);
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
          `${beneficiario.nomeBeneficiario ?? ""} ${beneficiario.nomeAssociado ?? ""} ${beneficiario.nomeDependente ?? ""} ${beneficiario.associadoId ?? ""} ${beneficiario.nomePlano ?? ""} ${beneficiario.planoId ?? ""}`.toLocaleLowerCase(
            "pt-BR",
          );
        return statusCorresponde && (!termo || texto.includes(termo));
      })
      .sort((first, second) => {
        const firstValue =
          sortConfig.column === "associado"
            ? first.nomeBeneficiario ??
              first.nomeAssociado ??
              `Associado ${first.associadoId ?? ""}`
            : sortConfig.column === "ativo"
              ? getStatusLabel(first.ativo)
              : sortConfig.column === "titular"
                ? first.titular
                  ? "Titular"
                  : "Dependente"
                : sortConfig.column === "nomePlano"
                  ? first.nomePlano ?? `Plano ${first.planoId ?? ""}`
                  : first[sortConfig.column];
        const secondValue =
          sortConfig.column === "associado"
            ? second.nomeBeneficiario ??
              second.nomeAssociado ??
              `Associado ${second.associadoId ?? ""}`
            : sortConfig.column === "ativo"
              ? getStatusLabel(second.ativo)
              : sortConfig.column === "titular"
                ? second.titular
                  ? "Titular"
                  : "Dependente"
                : sortConfig.column === "nomePlano"
                  ? second.nomePlano ?? `Plano ${second.planoId ?? ""}`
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
      beneficiario.nomeBeneficiario ??
        beneficiario.nomeAssociado ??
        `Associado ${beneficiario.associadoId ?? ""}`,
      formatDate(beneficiario.dataInicio),
      beneficiario.nomePlano ?? String(beneficiario.planoId ?? "N/A"),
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
                        disabled={updatingId === beneficiario.id}
                        onClick={() => void alternarStatus(beneficiario)}
                      >
                        <RefreshCw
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