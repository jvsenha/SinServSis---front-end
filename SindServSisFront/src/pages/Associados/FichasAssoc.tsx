import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, FileText, Loader2, Search } from "lucide-react";
import { demoAssociados } from "./associadosData";

export type AssociadoBusca = {
  id: number | string;
  nome: string;
  email?: string;
  matricula?: string;
  cpf?: string;
  cargo?: string;
  localDeTrabalho?: string;
};
export type FichaRequest = {
  associadoId: AssociadoBusca["id"];
  mesReferencia: string;
};

export type SearchAssociados = (termo: string) => Promise<AssociadoBusca[]>;

type FichasAssocProps = {
  onSearch?: SearchAssociados;
  onGenerateFicha?: (ficha: FichaRequest) => void | Promise<void>;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-base text-black shadow-[2.5px_3px_0_#000] outline-none transition-shadow duration-[250ms] placeholder:text-gray-500 focus:shadow-[5.5px_7px_0_#000]";

function getReferenceMonths() {
  const today = new Date();
  return [0, 1].map((offset) => {
    const date = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    return {
      value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
      }),
    };
  });
}

export function FichasAssoc({
  onSearch,
  onGenerateFicha,
}: FichasAssocProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [associadosEncontrados, setAssociadosEncontrados] = useState<
    AssociadoBusca[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selectedAssociadoId, setSelectedAssociadoId] = useState<
    AssociadoBusca["id"] | null
  >(null);
  const [hasSearched, setHasSearched] = useState(false);
  const searchRequestId = useRef(0);
  const referenceMonths = useMemo(getReferenceMonths, []);
  const [mesReferencia, setMesReferencia] = useState(
    () => referenceMonths[0].value,
  );
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const associadoSelecionado = associadosEncontrados.find(
    (associado) => associado.id === selectedAssociadoId,
  );

  const pesquisarAssociados = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const termo = searchTerm.trim();
    searchRequestId.current += 1;
    setAssociadosEncontrados([]);
    setSelectedAssociadoId(null);
    setHasSearched(true);
    setSearchError("");
    setFeedback("");

    if (!termo) {
      setSearchError("Digite o nome de um associado para pesquisar.");
      return;
    }

    const requestId = searchRequestId.current;
    if (!onSearch) {
      const termoNormalizado = termo.toLocaleLowerCase("pt-BR");
      const resultados = demoAssociados.filter((associado) =>
        associado.nome.toLocaleLowerCase("pt-BR").includes(termoNormalizado),
      );
      setAssociadosEncontrados(resultados);
      return;
    }

    setIsLoading(true);
    try {
      const resultados = await onSearch(termo);
      if (requestId === searchRequestId.current) {
        setAssociadosEncontrados(resultados);
      }
    } catch {
      if (requestId === searchRequestId.current) {
        setSearchError("Não foi possível pesquisar associados. Tente novamente.");
      }
    } finally {
      if (requestId === searchRequestId.current) setIsLoading(false);
    }
  };

  const gerarFicha = async () => {
    if (!associadoSelecionado) {
      setFeedback("Pesquise e selecione um associado para continuar.");
      return;
    }

    setIsSubmitting(true);
    setFeedback("");
    try {
      await onGenerateFicha?.({
        associadoId: associadoSelecionado.id,
        mesReferencia,
      });
      const mesLabel = referenceMonths.find(
        (month) => month.value === mesReferencia,
      )?.label;
      setFeedback(
        onGenerateFicha
          ? `Ficha de ${associadoSelecionado.nome} preparada para ${mesLabel}.`
          : "Associado e mês selecionados. Conecte a ação de geração à API para criar a ficha.",
      );
    } catch {
      setFeedback("Não foi possível gerar a ficha. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 font-sans">
      <div className="rounded-[2rem] border border-(--border) bg-(--bg-second) p-6 shadow-sm">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-(--text)">Fichas de associados</h1>
          <p className="mt-2 text-sm text-(--muted)">
            Pesquise um associado e selecione o mês de referência da ficha.
          </p>
        </header>

        <form
          onSubmit={pesquisarAssociados}
          className="mb-6 grid gap-5 rounded-xl border-[1.5px] border-black bg-white p-5 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:grid-cols-2"
        >
          <label className="grid gap-2 text-sm text-(--text)">
            Pesquisar associado pelo nome
            <div className="relative">
              <Search
                size={17}
                aria-hidden="true"
                className="absolute left-4 top-1/2 -translate-y-1/2 text-(--muted)"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => {
                  searchRequestId.current += 1;
                  setSearchTerm(event.target.value);
                  setAssociadosEncontrados([]);
                  setIsLoading(false);
                  setSelectedAssociadoId(null);
                  setHasSearched(false);
                  setFeedback("");
                  setSearchError("");
                }}
                placeholder="Digite o nome do associado"
                aria-label="Pesquisar associado pelo nome"
                className={`${inputClass} pl-11`}
              />
            </div>
          </label>

          <label className="grid gap-2 text-sm text-(--text)">
            Mês de referência
            <select
              value={mesReferencia}
              onChange={(event) => {
                setMesReferencia(event.target.value);
                setFeedback("");
              }}
              className={inputClass}
            >
              {referenceMonths.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-(--muted)">
              Disponível apenas para o mês atual e o próximo.
            </span>
          </label>

          <div className="flex justify-end md:col-span-2">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-black bg-(--bg-second-2) px-7 py-3 text-base font-bold text-black shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-wait disabled:opacity-60"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <Search size={18} aria-hidden="true" />
              )}
              {isLoading ? "Pesquisando..." : "Pesquisar"}
            </button>
          </div>
        </form>

        {hasSearched && !isLoading && !searchError && (
          <p className="mb-2 text-sm text-(--muted)" aria-live="polite">
            {associadosEncontrados.length} associado(s) encontrado(s)
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-left text-sm">
            <thead>
              <tr className="text-(--muted)">
                <th scope="col" className="px-4 pb-3 font-medium">
                  Associado
                </th>
                <th scope="col" className="px-4 pb-3 font-medium">
                  Matrícula
                </th>
                <th scope="col" className="px-4 pb-3 font-medium">
                  Cargo
                </th>
                <th scope="col" className="px-4 pb-3 font-medium">
                  Local de trabalho
                </th>
                <th scope="col" className="px-4 pb-3 text-center font-medium">
                  Seleção
                </th>
              </tr>
            </thead>
            <tbody>
              {associadosEncontrados.map((associado) => {
                const selecionado = associado.id === selectedAssociadoId;
                return (
                  <tr
                    key={associado.id}
                    className={`text-(--text) transition-colors ${
                      selecionado
                        ? "bg-(--surface)"
                        : "bg-white hover:bg-(--bg-second-2)"
                    }`}
                  >
                    <td className="rounded-l-xl px-4 py-4">
                      <div className="font-semibold">{associado.nome}</div>
                      <div className="text-xs text-(--muted)">
                        {associado.email ||
                          associado.cpf ||
                          "Sem contacto cadastrado"}
                      </div>
                    </td>
                    <td className="px-4 py-4">{associado.matricula || "N/A"}</td>
                    <td className="px-4 py-4">{associado.cargo || "N/A"}</td>
                    <td className="px-4 py-4">
                      {associado.localDeTrabalho || "N/A"}
                    </td>
                    <td className="rounded-r-xl px-4 py-4 text-center">
                      <button
                        type="button"
                        aria-pressed={selecionado}
                        onClick={() => {
                          setSelectedAssociadoId(associado.id);
                          setFeedback("");
                        }}
                        className={`inline-flex items-center gap-2 rounded-full border border-(--border) px-4 py-2 text-sm font-semibold transition-colors ${
                          selecionado
                            ? "bg-(--surface) text-(--text)"
                            : "bg-(--bg) text-(--text) hover:bg-(--bg-second)"
                        }`}
                      >
                        {selecionado && <Check size={15} aria-hidden="true" />}
                        {selecionado ? "Selecionado" : "Selecionar"}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {associadosEncontrados.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="rounded-xl bg-white px-4 py-10 text-center text-(--muted)"
                  >
                    {isLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 size={16} className="animate-spin" />
                        Pesquisando associados...
                      </span>
                    ) : searchError ? (
                      <span role="alert">{searchError}</span>
                    ) : hasSearched ? (
                      "Nenhum associado encontrado para essa pesquisa."
                    ) : (
                      "Digite o nome e clique em Pesquisar para buscar associados."
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {feedback && (
          <p
            role="status"
            className={`mt-5 rounded-lg border px-4 py-3 text-sm ${
              feedback.startsWith("Não foi") ||
              feedback.startsWith("Pesquise")
                ? "border-red-700 bg-red-50 text-red-800"
                : "border-(--border) bg-(--bg) text-(--text)"
            }`}
          >
            {feedback}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-(--muted)">
            {associadoSelecionado
              ? `Selecionado: ${associadoSelecionado.nome}`
              : "Selecione um associado na lista para continuar."}
          </p>
          <button
            type="button"
            onClick={gerarFicha}
            disabled={!associadoSelecionado || isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-black bg-(--bg-second-2) px-8 py-3 text-base font-bold text-black shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-1 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText size={18} aria-hidden="true" />
            {isSubmitting ? "A preparar..." : "Gerar ficha"}
          </button>
        </div>
      </div>
    </main>
  );
}