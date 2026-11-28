import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  cadastrarBeneficiario,
  listarAssociados,
  listarDependentes,
  listarPlanos,
  toApiDate,
} from "../../services/beneficiarios";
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
  const [associados, setAssociados] = useState<AssociadoOption[]>([]);
  const [associadosError, setAssociadosError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAssociado, setSelectedAssociado] =
    useState<AssociadoOption | null>(null);
  const [selectedDependenteId, setSelectedDependenteId] = useState("");
  const [dependentes, setDependentes] = useState<DependentOption[]>([]);
  const [dependentesError, setDependentesError] = useState("");
  const [isLoadingDependentes, setIsLoadingDependentes] = useState(false);
  const [planos, setPlanos] = useState<PlanOption[]>([]);
  const [planosError, setPlanosError] = useState("");
  const [isLoadingPlanos, setIsLoadingPlanos] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    listarAssociados()
      .then((resultado) => {
        if (active) setAssociados(resultado);
      })
      .catch((error: unknown) => {
        if (active) {
          setAssociadosError(
            error instanceof Error
              ? `Não foi possível carregar os associados: ${error.message}`
              : "Não foi possível carregar os associados.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    listarPlanos()
      .then((resultado) => {
        if (active) setPlanos(resultado);
      })
      .catch((error: unknown) => {
        if (active) {
          setPlanosError(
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
      setDependentesError("");
      setSelectedDependenteId("");
      return;
    }

    let active = true;
    setDependentes([]);
    setSelectedDependenteId("");
    setDependentesError("");
    setIsLoadingDependentes(true);
    listarDependentes(selectedAssociado.id)
      .then((resultado) => {
        if (active) setDependentes(resultado);
      })
      .catch((error: unknown) => {
        if (active) {
          setDependentesError(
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

  const enviarCadastro = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    const form = new FormData(event.currentTarget);
    const associadoId = selectedAssociado?.id ?? 0;
    const planoId = Number(form.get("planoId"));
    const dependenteValue = selectedDependenteId;
    const beneficiario: BeneficiarioInput = {
      dataInicio: toApiDate(String(form.get("dataInicio"))),
      dataNasc: toApiDate(String(form.get("dataNasc"))),
      titular: !dependenteValue,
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
      setErrorMessage(
        "Informe IDs numéricos válidos para associado, plano e dependente.",
      );
      return;
    }

    setIsSaving(true);
    try {
      await cadastrarBeneficiario(beneficiario);
      setSuccessMessage("Beneficiário cadastrado com sucesso.");
      event.currentTarget.reset();
      setSelectedAssociado(null);
      setSelectedDependenteId("");
      setSearchTerm("");
      onSaved?.();
    } catch (error) {
      setErrorMessage(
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
          {(associadosError || dependentesError || planosError) && (
            <p
              role="alert"
              className="mb-4 grid gap-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"
            >
              {associadosError && <span>{associadosError}</span>}
              {dependentesError && <span>{dependentesError}</span>}
              {planosError && <span>{planosError}</span>}
            </p>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="relative grid gap-2 text-sm font-medium text-(--text)">
              <label htmlFor="associado-search">Pesquisar associado</label>
              <input
                id="associado-search"
                type="search"
                autoComplete="off"
                placeholder="Digite o nome do associado"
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
              {associadosError && (
                <span className="text-xs text-(--muted)">
                  A pesquisa depende da rota GET /associado/listar.
                </span>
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
                  {isLoadingPlanos ? "Carregando planos..." : "Selecione o plano"}
                </option>
                {planos.map((plano) => (
                  <option key={plano.id} value={plano.id}>
                    {plano.nome}
                  </option>
                ))}
              </select>
              {planosError && (
                <span className="text-xs text-(--muted)">
                  Não foi possível carregar a lista de planos.
                </span>
              )}
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Dependente
              <select
                name="dependenteId"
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
                        : "Selecione um dependente (opcional)"}
                </option>
                {dependentes.map((dependente) => (
                  <option key={dependente.id} value={dependente.id}>
                    {dependente.nome}
                  </option>
                ))}
              </select>
            </label>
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
                className={inputClass}
              />
            </label>
            <p className="self-end pb-3 text-sm text-(--muted)">
              Sem dependente selecionado, o beneficiário será cadastrado como
              titular.
            </p>
          </div>
        </section>

        {(errorMessage || successMessage) && (
          <p
            role={errorMessage ? "alert" : "status"}
            className={`rounded-lg p-3 text-sm ${
              errorMessage
                ? "bg-red-50 text-red-800"
                : "bg-green-50 text-green-800"
            }`}
          >
            {errorMessage || successMessage}
          </p>
        )}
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
            disabled={isSaving}
            className="rounded-full bg-(--surface) px-5 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second-2) disabled:cursor-wait disabled:opacity-60"
          >
            {isSaving ? "Salvando..." : "Cadastrar beneficiário"}
          </button>
        </div>
      </form>
    </main>
  );
}