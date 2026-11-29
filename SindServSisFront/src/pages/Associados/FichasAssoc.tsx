import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Trash2 } from "lucide-react";
import { AssociadoSearchSelect } from "../../components/AssociadoSearchSelect";
import { TableHeader } from "../../components/Table/TableHeader";
import { TablePagination } from "../../components/Table/TablePagination";
import { TableEmptyState, TableSkeleton } from "../../components/Table/TableStates";
import { TableToolbar } from "../../components/Table/TableToolbar";
import type { AssociadoOption } from "../../services/beneficiarios";
import {
  cadastrarFicha,
  deletarFicha,
  listarFichas,
} from "../../services/fichas";
import type { FichaResponse } from "../../services/fichas";
import { toast } from "react-toastify";
import { useTableManager } from "../../hooks/useTableManager";
import { exportCsv } from "../../utils/exportData";

type HistoricoModo = "geral" | "mes" | "associado" | "associado-mes";

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";
const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-(--surface) px-5 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) transition-colors hover:bg-(--bg-second-2) disabled:cursor-wait disabled:opacity-60";

function currentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})/);
  return match ? `${match[2]}/${match[1]}` : value;
}

function formatDate(value: string) {
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  const brMatch = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return brMatch ? value : value || "Não informada";
}

export function FichasAssoc() {
  const formSectionRef = useRef<HTMLElement>(null);
  const [formAssociado, setFormAssociado] =
    useState<AssociadoOption | null>(null);
  const [formSelectorKey, setFormSelectorKey] = useState(0);
  const [mesReferente, setMesReferente] = useState(currentMonth);
  const [descricao, setDescricao] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [modo, setModo] = useState<HistoricoModo>("geral");
  const [filtroMes, setFiltroMes] = useState(currentMonth);
  const [filtroAssociado, setFiltroAssociado] =
    useState<AssociadoOption | null>(null);
  const [filtroSelectorKey, setFiltroSelectorKey] = useState(0);
  const [fichas, setFichas] = useState<FichaResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const showMonth = modo === "mes" || modo === "associado-mes";
  const showAssociado = modo === "associado" || modo === "associado-mes";

  const formAssociateSelect = useCallback(
    (associado: AssociadoOption | null) => setFormAssociado(associado),
    [],
  );
  const filterAssociateSelect = useCallback(
    (associado: AssociadoOption | null) => setFiltroAssociado(associado),
    [],
  );

  const atualizarHistorico = useCallback(async () => {
    if (showAssociado && !filtroAssociado) {
      setFichas([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const resultado = await listarFichas({
        ...(showAssociado && filtroAssociado
          ? { idAssociado: filtroAssociado.id }
          : {}),
        ...(showMonth && filtroMes ? { mes: filtroMes } : {}),
      });
      setFichas(resultado);
    } catch (error) {
      setFichas([]);
      toast.error(
        error instanceof Error
          ? `Não foi possível carregar o histórico: ${error.message}`
          : "Não foi possível carregar o histórico de fichas.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [filtroAssociado, filtroMes, showAssociado, showMonth]);

  useEffect(() => {
    void atualizarHistorico();
  }, [atualizarHistorico, refreshVersion]);

  const searchableText = useCallback(
    (ficha: FichaResponse) =>
      `${ficha.nomeAssociado} ${ficha.descricao} ${ficha.idAssociado}`,
    [],
  );
  const sortValue = useCallback(
    (ficha: FichaResponse, key: string) => ficha[key as keyof FichaResponse],
    [],
  );
  const table = useTableManager(fichas, {
    searchableText,
    sortValue,
    initialSort: { key: "dataRetirada", direction: "desc" },
    filtersKey: `${modo}:${filtroMes}:${filtroAssociado?.id ?? ""}`,
  });
  const limparFiltros = () => {
    setModo("geral");
    setFiltroMes(currentMonth());
    setFiltroAssociado(null);
    setFiltroSelectorKey((key) => key + 1);
    table.setSearchTerm("");
  };
  const exportarCsv = () =>
    exportCsv(
      "fichas.csv",
      ["ID", "Associado", "Mês Referente", "Data de Retirada", "Descrição"],
      table.filteredData.map((ficha) => [
        ficha.id,
        ficha.nomeAssociado,
        formatMonth(ficha.mesReferente),
        formatDate(ficha.dataRetirada),
        ficha.descricao,
      ]),
    );

  const registrarFicha = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const descricaoLimpa = descricao.trim();
    if (!formAssociado) {
      toast.error("Selecione um associado para registrar a ficha.");
      return;
    }
    if (!mesReferente) {
      toast.error("Informe o mês referente.");
      return;
    }
    if (!descricaoLimpa) {
      toast.error("Informe a descrição da retirada.");
      return;
    }

    setIsSaving(true);
    try {
      await cadastrarFicha({
        idAssociado: formAssociado.id,
        mesReferente,
        descricao: descricaoLimpa,
      });
      toast.success("Ficha registrada com sucesso.");
      setFormAssociado(null);
      setFormSelectorKey((key) => key + 1);
      setMesReferente(currentMonth());
      setDescricao("");
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Não foi possível registrar a ficha: ${error.message}`
          : "Não foi possível registrar a ficha.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const removerFicha = async (ficha: FichaResponse) => {
    setDeletingId(ficha.id);
    try {
      await deletarFicha(ficha.id);
      setFichas((current) => current.filter((item) => item.id !== ficha.id));
      toast.success("Ficha excluída com sucesso.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Não foi possível excluir a ficha: ${error.message}`
          : "Não foi possível excluir a ficha.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const confirmarExclusao = (ficha: FichaResponse) => {
    toast(
      ({ closeToast }) => (
        <div role="alertdialog" aria-label={`Confirmar exclusão da ficha ${ficha.id}`}>
          <p className="font-semibold text-(--text)">
            Deseja excluir a ficha #{ficha.id}?
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeToast}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-(--text) ring-1 ring-(--border)"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                closeToast();
                void removerFicha(ficha);
              }}
              className="rounded-full bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Excluir
            </button>
          </div>
        </div>
      ),
      {
        autoClose: false,
        closeOnClick: false,
        draggable: false,
      },
    );
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <TableHeader
        title="Fichas e histórico de retiradas"
        description="Registre retiradas e consulte o histórico de fichas dos associados."
        isRefreshing={isLoading}
        onRefresh={() => setRefreshVersion((version) => version + 1)}
        onExport={exportarCsv}
        onCreate={() =>
          formSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          })
        }
        createLabel="Nova ficha"
      />

      <section
        ref={formSectionRef}
        className="table-print-hide mb-6 rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm"
      >
        <h2 className="mb-5 text-xl font-bold text-(--text)">
          Registrar nova ficha
        </h2>
        <form
          onSubmit={registrarFicha}
          className="grid gap-5 md:grid-cols-2"
        >
          <div className="md:col-span-2">
            <AssociadoSearchSelect
              key={formSelectorKey}
              id="ficha-associado"
              label="Associado"
              onSelect={formAssociateSelect}
            />
          </div>
          <label className="grid gap-2 text-sm font-medium text-(--text)">
            Mês referente
            <input
              type="month"
              required
              value={mesReferente}
              onChange={(event) => setMesReferente(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="grid gap-2 text-sm font-medium text-(--text) md:col-span-2">
            Descrição
            <textarea
              required
              rows={3}
              value={descricao}
              onChange={(event) => setDescricao(event.target.value)}
              placeholder="Ex.: Retirada para atividade"
              className="w-full rounded-lg border-[1.5px] border-black bg-white px-4 py-3 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]"
            />
          </label>
          <div className="flex justify-end md:col-span-2">
            <button type="submit" disabled={isSaving} className={buttonClass}>
              {isSaving ? "Salvando..." : "Registrar ficha"}
            </button>
          </div>
        </form>
      </section>

      <section className="table-print-root rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-(--text)">
              Histórico de retiradas
            </h2>
            <p className="mt-1 text-sm text-(--muted)">
              Histórico de retiradas registradas
            </p>
          </div>
        </header>

        <TableToolbar
          searchTerm={table.searchTerm}
          onSearchChange={table.setSearchTerm}
          searchLabel="Buscar por associado ou descrição"
          placeholder="Nome do associado ou descrição..."
          hasActiveFilters={
            Boolean(table.searchTerm) ||
            modo !== "geral" ||
            Boolean(filtroAssociado) ||
            (showMonth && Boolean(filtroMes))
          }
          onClearFilters={limparFiltros}
          visibleCount={table.paginatedData.length}
          totalCount={table.totalCount}
          totalLabel="fichas"
        >
          <label>
            <span className="sr-only">Modo de visualização</span>
            <select
              value={modo}
              onChange={(event) => setModo(event.target.value as HistoricoModo)}
              className="h-10 rounded-full border border-(--border) bg-(--bg) px-3 text-sm text-(--text)"
            >
              <option value="geral">Histórico Geral</option>
              <option value="mes">Por Mês</option>
              <option value="associado">Por Associado</option>
              <option value="associado-mes">Associado + Mês</option>
            </select>
          </label>
          {showMonth && (
            <label>
              <span className="sr-only">Filtrar por mês</span>
              <input
                type="month"
                value={filtroMes}
                onChange={(event) => setFiltroMes(event.target.value)}
                className="h-10 rounded-full border border-(--border) bg-(--bg) px-3 text-sm text-(--text)"
              />
            </label>
          )}
          {showAssociado && (
            <AssociadoSearchSelect
              key={filtroSelectorKey}
              id="filtro-ficha-associado"
              label="Filtrar por associado"
              required={false}
              onSelect={filterAssociateSelect}
            />
          )}
        </TableToolbar>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-y-2 text-left text-sm">
            <thead className="text-(--muted)">
              <tr>
                {[
                  ["id", "ID"],
                  ["nomeAssociado", "Associado"],
                  ["mesReferente", "Mês Referente"],
                  ["dataRetirada", "Data de Retirada"],
                  ["descricao", "Descrição"],
                ].map(
                  ([key, heading]) => {
                    const sorted = table.sortConfig?.key === key;
                    return (
                    <th
                      key={key}
                      scope="col"
                      aria-sort={sorted ? (table.sortConfig?.direction === "desc" ? "descending" : "ascending") : "none"}
                      className="px-4 pb-3 font-medium"
                    >
                      <button
                        type="button"
                        onClick={() => table.sortBy(key)}
                        className="inline-flex items-center gap-1"
                      >
                        {heading}
                        {sorted ? (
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
                  },
                )}
                <th scope="col" className="px-4 pb-3 font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? <TableSkeleton columns={6} />
                : table.paginatedData.map((ficha) => (
                    <tr
                      key={ficha.id}
                      className="bg-white text-(--text) transition-colors hover:bg-(--bg-second-2)"
                    >
                      <td className="rounded-l-xl px-4 py-4">{ficha.id}</td>
                      <td className="px-4 py-4">
                        <span className="font-semibold">
                          {ficha.nomeAssociado}
                        </span>
                        <span className="block text-xs text-(--muted)">
                          #{ficha.idAssociado}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {formatMonth(ficha.mesReferente)}
                      </td>
                      <td className="px-4 py-4">
                        {formatDate(ficha.dataRetirada)}
                      </td>
                      <td className="max-w-sm whitespace-normal px-4 py-4">
                        {ficha.descricao}
                      </td>
                      <td className="rounded-r-xl px-4 py-4">
                        <button
                          type="button"
                          title="Excluir ficha"
                          aria-label={`Excluir ficha ${ficha.id}`}
                          disabled={deletingId === ficha.id}
                          onClick={() => confirmarExclusao(ficha)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-(--text) ring-1 ring-(--border) transition-colors hover:bg-(--bg-second) disabled:cursor-wait disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
              {!isLoading && table.totalCount === 0 && (
                <TableEmptyState
                  colSpan={6}
                  title="Nenhuma ficha encontrada"
                  subtitle="Ajuste os filtros selecionados ou registre uma nova ficha."
                  onClear={table.searchTerm || modo !== "geral" ? limparFiltros : undefined}
                  onCreate={() =>
                    formSectionRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    })
                  }
                  createLabel="Registrar ficha"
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
      </section>
    </main>
  );
}
