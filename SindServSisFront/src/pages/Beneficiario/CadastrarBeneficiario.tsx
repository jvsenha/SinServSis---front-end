import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  cadastrarBeneficiario,
  listarAssociados as listarAssociadosDisponiveis,
  listarDependentes,
  toApiDate,
  toInputDate,
} from "../../services/beneficiarios";
import {
  buscarAssociado,
  listarAssociadosSemPlano,
} from "../../services/associados";
import { listarPlanosApi } from "../../services/catalogos";
import { toast } from "react-toastify";
import type {
  AssociadoOption,
  BeneficiarioInput,
  DependentOption,
  PlanOption,
} from "../../services/beneficiarios";

type CadastrarBeneficiarioProps = {
  onCancel?: () => void;
  onSaved?: () => void;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";
const tiposBeneficiario = [
  { value: "titular", label: "Titular" },
  { value: "dependente", label: "Dependente" },
] as const;
type TipoBeneficiario = (typeof tiposBeneficiario)[number]["value"];

function todayAsInputDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

export function CadastrarBeneficiario({
  onCancel,
  onSaved,
}: CadastrarBeneficiarioProps) {
  const [tipoBeneficiario, setTipoBeneficiario] =
    useState<TipoBeneficiario>("titular");
  const [associados, setAssociados] = useState<AssociadoOption[]>([]);
  const [isLoadingAssociados, setIsLoadingAssociados] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAssociado, setSelectedAssociado] =
    useState<AssociadoOption | null>(null);
  const [isLoadingDataNascAssociado, setIsLoadingDataNascAssociado] =
    useState(false);
  const [selectedDependenteId, setSelectedDependenteId] = useState("");
  const [dependentes, setDependentes] = useState<DependentOption[]>([]);
  const [isLoadingDependentes, setIsLoadingDependentes] = useState(false);
  const [planos, setPlanos] = useState<PlanOption[]>([]);
  const [isLoadingPlanos, setIsLoadingPlanos] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setAssociados([]);
    setIsLoadingAssociados(true);
    const carregarAssociados =
      tipoBeneficiario === "titular"
        ? listarAssociadosSemPlano().then((resultado) =>
            resultado.map((associado) => {
              const id = Number(associado.id);
              if (!Number.isInteger(id) || id <= 0) {
                throw new Error("A API retornou um ID de associado inválido.");
              }
              return { id, nome: associado.nome, dataNasc: associado.dataNasc };
            }),
          )
        : listarAssociadosDisponiveis();

    carregarAssociados
      .then((resultado) => {
        if (active) setAssociados(resultado);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            error instanceof Error
              ? `Não foi possível carregar os associados: ${error.message}`
              : "Não foi possível carregar os associados.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingAssociados(false);
      });
    return () => {
      active = false;
    };
  }, [tipoBeneficiario]);

  useEffect(() => {
    const associadoId = selectedAssociado?.id;
    if (
      !associadoId ||
      tipoBeneficiario !== "titular" ||
      selectedAssociado.dataNasc
    ) {
      setIsLoadingDataNascAssociado(false);
      return;
    }

    let active = true;
    setIsLoadingDataNascAssociado(true);
    buscarAssociado(associadoId)
      .then((associado) => {
        if (!active) return;
        if (associado.dataNasc) {
          setSelectedAssociado((current) =>
            current && current.id === associadoId
              ? { ...current, dataNasc: associado.dataNasc }
              : current,
          );
        } else {
          toast.error(
            "O cadastro do associado não possui data de nascimento.",
          );
        }
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            error instanceof Error
              ? `Não foi possível carregar a data de nascimento: ${error.message}`
              : "Não foi possível carregar a data de nascimento do associado.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingDataNascAssociado(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAssociado?.id, selectedAssociado?.dataNasc, tipoBeneficiario]);

  useEffect(() => {
    let active = true;
    listarPlanosApi()
      .then((resultado) => {
        if (active) {
          setPlanos(
            resultado
              .filter((plano) => plano.ativo)
              .map((plano) => {
                const id = Number(plano.id);
                if (!Number.isInteger(id) || id <= 0) {
                  throw new Error("A API retornou um ID de plano inválido.");
                }
                return { id, nome: plano.nome };
              }),
          );
        }
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            error instanceof Error
              ? `Não foi possível carregar os planos: ${error.message}`
              : "Não foi possível carregar os planos.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingPlanos(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedAssociado) {
      setDependentes([]);
      setSelectedDependenteId("");
      return;
    }

    let active = true;
    setDependentes([]);
    setSelectedDependenteId("");
    setIsLoadingDependentes(true);
    listarDependentes(selectedAssociado.id)
      .then((resultado) => {
        if (active) setDependentes(resultado);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            error instanceof Error
              ? `Não foi possível carregar os dependentes: ${error.message}`
              : "Não foi possível carregar os dependentes.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingDependentes(false);
      });
    return () => {
      active = false;
    };
  }, [selectedAssociado]);

  const associadosCorrespondentes = associados.filter((associado) =>
    associado.nome.toLocaleLowerCase("pt-BR").includes(
      searchTerm.trim().toLocaleLowerCase("pt-BR"),
    ),
  );
  const dependenteSelecionado = dependentes.find(
    (dependente) => String(dependente.id) === selectedDependenteId,
  );
  const dataNascSelecionada =
    tipoBeneficiario === "titular"
      ? selectedAssociado?.dataNasc
      : dependenteSelecionado?.dataNasc;
  const dataNascInput = dataNascSelecionada
    ? toInputDate(dataNascSelecionada)
    : "";

  const enviarCadastro = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const associadoId = selectedAssociado?.id ?? 0;
    const planoId = Number(form.get("planoId"));
    const dependenteValue =
      tipoBeneficiario === "dependente" ? selectedDependenteId : "";
    if (!selectedAssociado) {
      toast.error("Selecione um associado para continuar.");
      return;
    }
    if (tipoBeneficiario === "dependente" && !dependenteValue) {
      toast.error("Selecione um dependente para continuar.");
      return;
    }
    if (!dataNascInput) {
      toast.error(
        "A data de nascimento não está informada no cadastro selecionado.",
      );
      return;
    }
    const beneficiario: BeneficiarioInput = {
      dataInicio: toApiDate(String(form.get("dataInicio"))),
      dataNasc: toApiDate(dataNascInput),
      titular: tipoBeneficiario === "titular",
      planoId,
      associadoId,
      dependenteId: dependenteValue ? Number(dependenteValue) : null,
    };

    if (
      !Number.isInteger(associadoId) ||
      associadoId <= 0 ||
      !Number.isInteger(planoId) ||
      planoId <= 0 ||
      (dependenteValue &&
        (!Number.isInteger(Number(dependenteValue)) ||
          Number(dependenteValue) <= 0))
    ) {
      toast.error(
        "Informe IDs numéricos válidos para associado, plano e dependente.",
      );
      return;
    }

    setIsSaving(true);
    try {
      await cadastrarBeneficiario(beneficiario);
      if (tipoBeneficiario === "titular") {
        setAssociados((current) =>
          current.filter((associado) => associado.id !== associadoId),
        );
      }
      toast.success("Beneficiário cadastrado com sucesso.");
      formElement.reset();
      setSelectedAssociado(null);
      setSelectedDependenteId("");
      setSearchTerm("");
      onSaved?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Não foi possível cadastrar o beneficiário: ${error.message}`
          : "Não foi possível cadastrar o beneficiário.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-(--text)">
          Cadastrar beneficiário
        </h1>
        <p className="mt-2 text-(--muted)">
          Informe os dados do associado e do plano de saúde.
        </p>
      </header>

      <form onSubmit={enviarCadastro} className="flex flex-col gap-6">
        <section className="rounded-2xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold">
            Dados do beneficiário
          </h2>
          <fieldset className="mb-6 grid gap-2">
            <legend className="mb-2 text-sm font-medium text-(--text)">
              Tipo de beneficiário
            </legend>
            <div className="flex flex-wrap gap-3">
              {tiposBeneficiario.map((tipo) => (
                <label
                  key={tipo.value}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-(--bg) px-4 py-2 text-sm text-(--text) ring-1 ring-(--border)"
                >
                  <input
                    type="radio"
                    name="tipoBeneficiario"
                    value={tipo.value}
                    checked={tipoBeneficiario === tipo.value}
                    onChange={() => {
                      setTipoBeneficiario(tipo.value);
                      setSelectedAssociado(null);
                      setSelectedDependenteId("");
                      setSearchTerm("");
                    }}
                    className="accent-(--surface)"
                  />
                  {tipo.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="relative grid gap-2 text-sm font-medium text-(--text)">
              <label htmlFor="associado-search">Pesquisar associado</label>
              <input
                id="associado-search"
                type="search"
                autoComplete="off"
                placeholder={
                  isLoadingAssociados
                    ? "Carregando associados..."
                    : "Digite o nome do associado"
                }
                value={selectedAssociado?.nome ?? searchTerm}
                onChange={(event) => {
                  setSelectedAssociado(null);
                  setSearchTerm(event.target.value);
                }}
                className={inputClass}
                aria-autocomplete="list"
                aria-expanded={
                  !selectedAssociado &&
                  searchTerm.trim().length > 0 &&
                  associadosCorrespondentes.length > 0
                }
                aria-controls="associados-search-results"
              />
              {isLoadingAssociados && (
                <span className="text-xs text-(--muted)" role="status">
                  Carregando associados elegíveis...
                </span>
              )}
              {tipoBeneficiario === "titular" &&
                !isLoadingAssociados &&
                associados.length === 0 && (
                  <span className="text-xs text-(--muted)">
                    Todos os associados ativos já possuem plano titular cadastrado.
                  </span>
                )}
              {tipoBeneficiario === "dependente" &&
                !isLoadingAssociados &&
                associados.length === 0 && (
                  <span className="text-xs text-(--muted)">
                    Nenhum associado disponível para cadastrar dependente.
                  </span>
                )}
              {!selectedAssociado && searchTerm.trim() && (
                <ul
                  id="associados-search-results"
                  role="listbox"
                  aria-label="Associados correspondentes"
                  className="absolute top-full z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-(--border) bg-white p-1 shadow-lg"
                >
                  {associadosCorrespondentes.length > 0 ? (
                    associadosCorrespondentes.map((associado) => (
                      <li key={associado.id} role="option" aria-selected="false">
                        <button
                          type="button"
                          className="w-full rounded-lg px-3 py-2 text-left hover:bg-(--bg-second)"
                          onClick={() => {
                            setSelectedAssociado(associado);
                            setSearchTerm("");
                          }}
                        >
                          {associado.nome}
                          <span className="ml-2 text-xs text-(--muted)">
                            #{associado.id}
                          </span>
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="px-3 py-2 text-(--muted)">
                      Nenhum associado encontrado.
                    </li>
                  )}
                </ul>
              )}
              {selectedAssociado && (
                <button
                  type="button"
                  className="justify-self-start text-xs underline"
                  onClick={() => {
                    setSelectedAssociado(null);
                    setSearchTerm("");
                  }}
                >
                  Trocar associado
                </button>
              )}
            </div>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Plano de saúde
              <select
                name="planoId"
                required
                className={inputClass}
                defaultValue=""
                disabled={isLoadingPlanos || planos.length === 0}
              >
                <option value="" disabled>
                  {isLoadingPlanos
                    ? "Carregando planos..."
                    : planos.length === 0
                      ? "Nenhum plano disponível"
                      : "Selecione o plano"}
                </option>
                {planos.map((plano) => (
                  <option key={plano.id} value={plano.id}>
                    {plano.nome}
                  </option>
                ))}
              </select>
              {!isLoadingPlanos && planos.length === 0 && (
                <span className="text-xs text-(--muted)">
                  Nenhum plano ativo disponível.
                </span>
              )}
            </label>
            {tipoBeneficiario === "dependente" && (
              <label className="grid gap-2 text-sm font-medium text-(--text)">
                Dependente
                <select
                  name="dependenteId"
                  required
                  value={selectedDependenteId}
                  onChange={(event) => setSelectedDependenteId(event.target.value)}
                  className={inputClass}
                  disabled={!selectedAssociado || isLoadingDependentes || dependentes.length === 0}
                >
                  <option value="">
                    {!selectedAssociado
                      ? "Selecione um associado primeiro"
                      : isLoadingDependentes
                        ? "Carregando dependentes..."
                        : dependentes.length === 0
                          ? "Nenhum dependente cadastrado"
                          : "Selecione um dependente"}
                  </option>
                  {dependentes.map((dependente) => (
                    <option key={dependente.id} value={dependente.id}>
                      {dependente.nome}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Data de início
              <input
                name="dataInicio"
                type="date"
                required
                defaultValue={todayAsInputDate()}
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Data de nascimento
              <input
                name="dataNasc"
                type="date"
                required
                readOnly
                value={dataNascInput}
                className={inputClass}
              />
              {isLoadingDataNascAssociado && (
                <span className="text-xs text-(--muted)" role="status">
                  Carregando data de nascimento do associado...
                </span>
              )}
              {!dataNascInput && (
                <span className="text-xs text-(--muted)">
                  Selecione o associado ou dependente para preencher a data
                  automaticamente.
                </span>
              )}
            </label>
            <p className="self-end pb-3 text-sm text-(--muted)">
              {tipoBeneficiario === "titular"
                ? "O associado selecionado será cadastrado como titular do plano."
                : "Selecione um associado que já possua plano e um de seus dependentes."}
            </p>
          </div>
        </section>

        <div className="flex justify-end gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full px-5 py-2 text-sm font-medium ring-1 ring-(--border)"
            >
              Voltar
            </button>
          )}
          <button
            type="submit"
            disabled={
              isSaving ||
              isLoadingAssociados ||
              (tipoBeneficiario === "titular" && associados.length === 0)
            }
            className="rounded-full bg-(--surface) px-5 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second-2) disabled:cursor-wait disabled:opacity-60"
          >
            {isSaving ? "Salvando..." : "Cadastrar beneficiário"}
          </button>
        </div>
      </form>
    </main>
  );
}