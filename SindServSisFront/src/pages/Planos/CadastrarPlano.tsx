import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Operadora } from "./ListarOperadoras";
import {
  cadastrarPlano,
  listarOperadoras,
  type PlanoCadastro,
} from "../../services/catalogos";
import { toast } from "react-toastify";

export type FaixaEtariaPlano = {
  idadeMinima: number | null;
  idadeMaxima: number | null;
  preco: number | null;
};

type FaixaEtariaForm = {
  id: number;
  idadeMinima: string;
  idadeMaxima: string;
  preco: string;
};

export type PlanoFormData = {
  operadoraId: string;
  nome: string;
  faixasEtarias: FaixaEtariaPlano[];
  coparticipacao: boolean;
  ativo: boolean;
};

type CadastrarPlanoProps = {
  operadoras?: Operadora[];
  onSubmit?: (plano: PlanoCadastro) => void | Promise<void>;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-base text-black shadow-[2.5px_3px_0_#000] outline-none transition-shadow duration-[250ms] placeholder:text-gray-500 focus:shadow-[5.5px_7px_0_#000]";

const novaFaixa = (id: number): FaixaEtariaForm => ({
  id,
  idadeMinima: "",
  idadeMaxima: "",
  preco: "",
});

export function CadastrarPlano({
  operadoras: operadorasExternas,
  onSubmit,
}: CadastrarPlanoProps) {
  const [operadoras, setOperadoras] = useState<Operadora[]>(
    () => operadorasExternas ?? [],
  );
  const [isLoadingOperadoras, setIsLoadingOperadoras] = useState(
    operadorasExternas === undefined,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [faixasEtarias, setFaixasEtarias] = useState<FaixaEtariaForm[]>([
    novaFaixa(1),
  ]);
  const [nextFaixaId, setNextFaixaId] = useState(2);

  useEffect(() => {
    if (operadorasExternas !== undefined) {
      setOperadoras(operadorasExternas);
      setIsLoadingOperadoras(false);
      return;
    }

    let active = true;
    setIsLoadingOperadoras(true);
    listarOperadoras()
      .then((items) => {
        if (active) setOperadoras(items);
      })
      .catch((error: unknown) => {
        if (!active) return;
        toast.error(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as operadoras.",
        );
      })
      .finally(() => {
        if (active) setIsLoadingOperadoras(false);
      });

    return () => {
      active = false;
    };
  }, [operadorasExternas]);

  const atualizarFaixa = (
    id: number,
    campo: keyof Omit<FaixaEtariaForm, "id">,
    valor: string,
  ) => {
    setFaixasEtarias((atuais) =>
      atuais.map((faixa) =>
        faixa.id === id ? { ...faixa, [campo]: valor } : faixa,
      ),
    );
  };

  const adicionarFaixa = () => {
    setFaixasEtarias((atuais) => [...atuais, novaFaixa(nextFaixaId)]);
    setNextFaixaId((id) => id + 1);
  };

  const removerFaixa = (id: number) => {
    setFaixasEtarias((atuais) => atuais.filter((faixa) => faixa.id !== id));
  };

  const salvarPlano = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const faixasEtariasValidas = faixasEtarias
      .map((faixa) => ({
        idadeMinima: Number(faixa.idadeMinima),
        idadeMaxima: faixa.idadeMaxima
          ? Number(faixa.idadeMaxima)
          : null,
        preco: Number(faixa.preco),
      }))
      .sort((a, b) => a.idadeMinima - b.idadeMinima);

    const faixaInvalida = faixasEtarias.some((faixa) => {
      const idadeMinima = Number(faixa.idadeMinima);
      const idadeMaxima = faixa.idadeMaxima
        ? Number(faixa.idadeMaxima)
        : null;
      const preco = Number(faixa.preco);

      return (
        !faixa.idadeMinima.trim() ||
        !faixa.preco.trim() ||
        !Number.isInteger(idadeMinima) ||
        idadeMinima < 0 ||
        (idadeMaxima !== null &&
          (!Number.isInteger(idadeMaxima) || idadeMaxima < idadeMinima)) ||
        !Number.isFinite(preco) ||
        preco < 0
      );
    });
    const faixasSobrepostas = faixasEtariasValidas.some((faixa, index) => {
      const proximaFaixa = faixasEtariasValidas[index + 1];
      return (
        proximaFaixa !== undefined &&
        (faixa.idadeMaxima === null ||
          proximaFaixa.idadeMinima <= faixa.idadeMaxima)
      );
    });

    if (faixasEtariasValidas.length === 0 || faixaInvalida) {
      toast.error(
        "Adicione ao menos uma faixa etária e preencha idades e preço com valores válidos.",
      );
      return;
    }
    if (faixasSobrepostas) {
      toast.error("As faixas etárias não podem se sobrepor.");
      return;
    }

    const formOperadoraId = String(formData.get("operadoraId"));
    const plano: PlanoCadastro = {
      operadoraid: Number(formOperadoraId),
      nome: String(formData.get("nome")).trim(),
      coparticipacao: formData.get("coparticipacao") === "on",
      status:
        formData.get("ativo") === "on"
          ? "STATUS_ATIVO"
          : "STATUS_INATIVO",
      faixasEtarias: faixasEtariasValidas.map((faixa) => ({
        idadeMin: faixa.idadeMinima,
        idadeMax: faixa.idadeMaxima,
        valorMensalidade: faixa.preco,
      })),
    };
    const planoForm: PlanoFormData = {
      operadoraId: String(formData.get("operadoraId")),
      nome: plano.nome,
      faixasEtarias: faixasEtariasValidas,
      coparticipacao: plano.coparticipacao,
      ativo: formData.get("ativo") === "on",
    };

    if (
      !Number.isInteger(plano.operadoraid) ||
      !operadoras.some(
        (operadora) => String(operadora.id) === planoForm.operadoraId,
      )
    ) {
      toast.error("Selecione uma operadora válida antes de cadastrar o plano.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSubmit) {
        await onSubmit(plano);
      } else {
        await cadastrarPlano(plano);
      }
      form.reset();
      setFaixasEtarias([novaFaixa(nextFaixaId)]);
      setNextFaixaId((id) => id + 1);
      toast.success("Plano cadastrado com sucesso.");
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim()
          ? error.message
          : "Não foi possível cadastrar o plano. Tente novamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-(--text)">Cadastrar plano</h1>
      </header>

      <form onSubmit={salvarPlano} className="flex flex-col gap-8">
        <section className="rounded-xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold text-(--text)">
            Dados do plano
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2">
              Operadora do Plano *
              <select
                name="operadoraId"
                required
                defaultValue=""
                disabled={isLoadingOperadoras || operadoras.length === 0}
                className={inputClass}
              >
                <option value="" disabled>
                  {isLoadingOperadoras
                    ? "Carregando operadoras..."
                    : "Selecione uma operadora..."}
                </option>
                {operadoras.map((operadora) => (
                  <option key={operadora.id} value={operadora.id}>
                    {operadora.nome} (ANS: {operadora.registroANS})
                  </option>
                ))}
              </select>
              {operadoras.length === 0 && (
                <span className="text-xs text-(--muted)">
                  Cadastre uma operadora antes de criar um plano.
                </span>
              )}
            </label>

            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2">
              Nome do Plano *
              <input
                name="nome"
                type="text"
                required
                placeholder="Ex: Unimed Enfermaria"
                className={inputClass}
              />
            </label>

            <div className="mt-2 border-t border-(--border) pt-4 sm:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-(--text)">
                    Tabela de Preços por Faixa Etária
                  </h3>
                  <p className="mt-1 text-xs text-(--muted)">
                    Defina as idades e o preço de cada faixa. Deixe a idade
                    máxima vazia para indicar “ou mais”.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={adicionarFaixa}
                  className="inline-flex items-center gap-2 rounded-lg border border-(--border) bg-(--bg-second) px-3 py-2 text-sm font-semibold text-(--text) transition-colors hover:bg-(--bg-second-2)"
                >
                  <Plus size={16} aria-hidden="true" />
                  Adicionar faixa
                </button>
              </div>

              <div className="grid gap-3">
                {faixasEtarias.map((faixa, index) => (
                  <fieldset
                    key={faixa.id}
                    className="grid gap-3 rounded-xl border border-(--border) bg-(--bg-second)/40 p-4 sm:grid-cols-[1fr_1fr_1.2fr_auto]"
                  >
                    <legend className="px-1 text-xs font-semibold text-(--text)">
                      Faixa {index + 1}
                    </legend>
                    <label className="grid gap-1 text-xs text-(--text)">
                      Idade mínima
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={faixa.idadeMinima}
                        onChange={(event) =>
                          atualizarFaixa(
                            faixa.id,
                            "idadeMinima",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="grid gap-1 text-xs text-(--text)">
                      Idade máxima
                      <input
                        type="number"
                        min={faixa.idadeMinima || "0"}
                        step="1"
                        placeholder="Sem limite"
                        value={faixa.idadeMaxima}
                        onChange={(event) =>
                          atualizarFaixa(
                            faixa.id,
                            "idadeMaxima",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="grid gap-1 text-xs text-(--text)">
                      Preço (R$)
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        placeholder="0,00"
                        value={faixa.preco}
                        onChange={(event) =>
                          atualizarFaixa(
                            faixa.id,
                            "preco",
                            event.target.value,
                          )
                        }
                        className={inputClass}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => removerFaixa(faixa.id)}
                      disabled={faixasEtarias.length === 1}
                      aria-label={`Remover faixa ${index + 1}`}
                      title="Remover faixa"
                      className="mt-auto flex h-12 w-12 items-center justify-center rounded-lg border border-(--border) bg-white text-(--text) hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  </fieldset>
                ))}
              </div>
            </div>

            <label className="mt-2 flex items-center gap-2 text-sm text-(--text) sm:col-span-2">
              <input
                name="coparticipacao"
                type="checkbox"
                className="h-4 w-4 accent-(--border)"
              />
              Plano com coparticipação
            </label>

            <label className="mt-2 flex items-center gap-2 text-sm text-(--text) sm:col-span-2">
              <input
                name="ativo"
                type="checkbox"
                defaultChecked
                className="h-4 w-4 accent-(--border)"
              />
              Plano ativo para novas adesões
            </label>
          </div>
        </section>


        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || operadoras.length === 0}
            className="w-full rounded-xl border-[1.5px] border-black bg-(--bg-second-2) px-12 py-4 text-lg font-bold text-black shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-1 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
          >
            {isSubmitting ? "Cadastrando..." : "Cadastrar plano"}
          </button>
        </div>
      </form>
    </main>
  );
}