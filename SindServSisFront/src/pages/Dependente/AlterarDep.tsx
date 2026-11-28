import { useState } from "react";
import type { FormEvent } from "react";
import {
  alterarDependente,
  toDependenteApiDate,
  toDependenteInputDate,
} from "../../services/dependentes";
import type { Dependente } from "../../services/dependentes";
import { AssociadoSearchSelect } from "../../components/AssociadoSearchSelect";
import type { AssociadoOption } from "../../services/beneficiarios";

type AlterarDepProps = {
  dependente: Dependente;
  onBack: () => void;
  onSaved?: () => void;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";

export function AlterarDep({ dependente, onBack, onSaved }: AlterarDepProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedAssociado, setSelectedAssociado] =
    useState<AssociadoOption | null>(null);
  const isDemo = String(dependente.id).startsWith("demo-");

  const salvarAlteracao = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    if (isDemo) {
      setErrorMessage("Este é um registro de demonstração e não pode ser salvo.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const associadoId = selectedAssociado?.id ?? 0;
    if (!Number.isInteger(associadoId) || associadoId <= 0) {
      setErrorMessage("Pesquise e selecione um associado pelo nome.");
      return;
    }
    const input = {
      associadoId,
      nome: String(form.get("nome")).trim(),
      parentesco: String(form.get("parentesco")).trim(),
      data: toDependenteApiDate(String(form.get("data"))),
    };

    setIsSaving(true);
    try {
      await alterarDependente(dependente.id, input);
      setSuccessMessage("Dependente alterado com sucesso.");
      onSaved?.();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? `Não foi possível alterar o dependente: ${error.message}`
          : "Não foi possível alterar o dependente.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-(--text)">Alterar dependente</h1>
          <p className="mt-2 text-(--muted)">Dependente #{dependente.id}</p>
          {isDemo && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Registro de demonstração: não salva alterações na API.
            </p>
          )}
        </div>
        <button type="button" onClick={onBack} className="rounded-full px-5 py-2 text-sm font-medium ring-1 ring-(--border)">
          Voltar para listagem
        </button>
      </header>
      <form onSubmit={salvarAlteracao} className="flex flex-col gap-6">
        <section className="rounded-2xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <AssociadoSearchSelect
              initialName={dependente.nomeAssociado}
              onSelect={setSelectedAssociado}
            />
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Nome do dependente
              <input name="nome" type="text" required defaultValue={dependente.nome} className={inputClass} />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Parentesco
              <input name="parentesco" type="text" required defaultValue={dependente.parentesco} className={inputClass} />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Data de nascimento
              <input name="data" type="date" required defaultValue={toDependenteInputDate(dependente.data)} className={inputClass} />
            </label>
          </div>
        </section>
        {(errorMessage || successMessage) && (
          <p
            role={errorMessage ? "alert" : "status"}
            className={`rounded-lg p-3 text-sm ${errorMessage ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}
          >
            {errorMessage || successMessage}
          </p>
        )}
        <div className="flex justify-end">
          <button type="submit" disabled={isSaving || isDemo} className="rounded-full bg-(--surface) px-5 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) disabled:opacity-60">
            {isSaving ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </main>
  );
}