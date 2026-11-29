import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { AssociadoSearchSelect } from "../../components/AssociadoSearchSelect";
import type { AssociadoOption } from "../../services/beneficiarios";
import {
  cadastrarFicha,
  deletarFicha,
  listarFichas,
} from "../../services/fichas";
import type { FichaResponse } from "../../services/fichas";
import { toast } from "react-toastify";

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

  const totalFichas = useMemo(() => fichas.length, [fichas]);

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
    if (!window.confirm(`Deseja excluir a ficha #${ficha.id}?`)) return;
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

  const limparFiltros = () => {
    setModo("geral");
    setFiltroMes(currentMonth());
    setFiltroAssociado(null);
    setFiltroSelectorKey((key) => key + 1);
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-(--text)">
          Fichas e histórico de retiradas
        </h1>
        <p className="mt-2 text-sm text-(--muted)">
          Registre retiradas e consulte o histórico de fichas dos associados.
        </p>
      </header>

      <section className="mb-6 rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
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

      <section className="rounded-[2rem] border border-(--border) bg-white p-6 shadow-sm">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-(--text)">
              Histórico de retiradas
            </h2>
            <p className="mt-1 text-sm text-(--muted)">
              {totalFichas} ficha(s) encontrada(s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRefreshVersion((version) => version + 1)}
            disabled={isLoading}
            className={buttonClass}
            aria-label="Atualizar histórico"
          >
            <RefreshCw
              size={16}
              className={isLoading ? "animate-spin" : undefined}
            />
            Atualizar
          </button>
        </header>

        <div className="mb-5 grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium text-(--text)">
            Visualização
            <select
              value={modo}
              onChange={(event) => setModo(event.target.value as HistoricoModo)}
              className={inputClass}
            >
              <option value="geral">Histórico Geral</option>
              <option value="mes">Por Mês</option>
              <option value="associado">Por Associado</option>
              <option value="associado-mes">Associado + Mês</option>
            </select>
          </label>
          {showMonth && (
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Mês referente
              <input
                type="month"
                value={filtroMes}
                onChange={(event) => setFiltroMes(event.target.value)}
                className={inputClass}
              />
            </label>
          )}
          {showAssociado && (
            <div className="md:col-span-2">
              <AssociadoSearchSelect
                key={filtroSelectorKey}
                id="filtro-ficha-associado"
                label="Filtrar por associado"
                required={false}
                onSelect={filterAssociateSelect}
              />
            </div>
          )}
          <div className="flex items-end justify-end md:col-span-2">
            <button
              type="button"
              onClick={limparFiltros}
              disabled={modo === "geral" && !filtroAssociado}
              className="rounded-full px-5 py-2 text-sm font-medium text-(--text) ring-1 ring-(--border) transition-colors hover:bg-(--bg-second) disabled:cursor-not-allowed disabled:opacity-50"
            >
              Limpar filtros
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-y-2 text-left text-sm">
            <thead className="text-(--muted)">
              <tr>
                {["ID", "Associado", "Mês Referente", "Data de Retirada", "Descrição", "Ações"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 pb-3 font-medium"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 4 }, (_, index) => (
                    <tr key={`skeleton-${index}`}>
                      {Array.from({ length: 6 }, (_, cellIndex) => (
                        <td key={cellIndex} className="px-4 py-4">
                          <span className="block h-5 animate-pulse rounded bg-(--bg-second)" />
                        </td>
                      ))}
                    </tr>
                  ))
                : fichas.map((ficha) => (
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
                          onClick={() => void removerFicha(ficha)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-(--text) ring-1 ring-(--border) transition-colors hover:bg-(--bg-second) disabled:cursor-wait disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
              {!isLoading && fichas.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="rounded-xl bg-(--bg) px-4 py-12 text-center text-(--muted)"
                  >
                    Nenhuma ficha encontrada para os filtros selecionados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
