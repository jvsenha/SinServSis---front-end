import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  alterarDependente,
  getParentescoLabel,
  isParentesco,
  PARENTESCOS,
  toDependenteApiDate,
  toDependenteInputDate,
} from "../../services/dependentes";
import type { Dependente } from "../../services/dependentes";
import { AssociadoSearchSelect } from "../../components/AssociadoSearchSelect";
import type { AssociadoOption } from "../../services/beneficiarios";
import { toast } from "react-toastify";

type AlterarDepProps = {
  dependente: Dependente;
  onBack: () => void;
  onSaved?: () => void;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";

export function AlterarDep({ dependente, onBack, onSaved }: AlterarDepProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [selectedAssociado, setSelectedAssociado] =
    useState<AssociadoOption | null>(null);
  const isDemo = String(dependente.id).startsWith("demo-");

  useEffect(() => {
    if (isDemo) {
      toast.info("Registro de demonstração: não salva alterações na API.");
    }
  }, [isDemo]);

  const salvarAlteracao = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isDemo) {
      toast.error("Este é um registro de demonstração e não pode ser salvo.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const associadoId = selectedAssociado?.id ?? 0;
    if (!Number.isInteger(associadoId) || associadoId <= 0) {
      toast.error("Pesquise e selecione um associado pelo nome.");
      return;
    }
    const parentesco = String(form.get("parentesco")).trim();
    if (!isParentesco(parentesco)) {
      toast.error("Selecione um parentesco válido.");
      return;
    }
    const input = {
      associadoId,
      nome: String(form.get("nome")).trim(),
      parentesco,
      dataNasc: toDependenteApiDate(String(form.get("dataNasc"))),
    };

    setIsSaving(true);
    try {
      await alterarDependente(dependente.id, input);
      toast.success("Dependente alterado com sucesso.");
      onSaved?.();
    } catch (error) {
      toast.error(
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
              <select
                name="parentesco"
                required
                defaultValue={
                  isParentesco(dependente.parentesco)
                    ? dependente.parentesco
                    : ""
                }
                className={inputClass}
              >
                <option value="" disabled>Selecione o parentesco</option>
                {PARENTESCOS.map((parentesco) => (
                  <option key={parentesco.value} value={parentesco.value}>
                    {parentesco.label}
                  </option>
                ))}
                {!isParentesco(dependente.parentesco) && dependente.parentesco && (
                  <option value="" disabled>
                    Valor antigo: {getParentescoLabel(dependente.parentesco)}
                  </option>
                )}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Data de nascimento
              <input name="dataNasc" type="date" required defaultValue={toDependenteInputDate(dependente.data)} className={inputClass} />
            </label>
          </div>
        </section>
        <div className="flex justify-end">
          <button type="submit" disabled={isSaving || isDemo} className="rounded-full bg-(--surface) px-5 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) disabled:opacity-60">
            {isSaving ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </main>
  );
}