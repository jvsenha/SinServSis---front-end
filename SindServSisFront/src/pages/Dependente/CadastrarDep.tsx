import { useState } from "react";
import type { FormEvent } from "react";
import {
  cadastrarDependente,
  isParentesco,
  PARENTESCOS,
  toDependenteApiDate,
} from "../../services/dependentes";
import type { DependenteInput } from "../../services/dependentes";
import { AssociadoSearchSelect } from "../../components/AssociadoSearchSelect";
import type { AssociadoOption } from "../../services/beneficiarios";
import { toast } from "react-toastify";

type CadastrarDepProps = {
  onCancel?: () => void;
  onSaved?: () => void;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";

function todayAsInputDate() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

export function CadastrarDep({ onCancel, onSaved }: CadastrarDepProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [selectedAssociado, setSelectedAssociado] =
    useState<AssociadoOption | null>(null);

  const enviarCadastro = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const associadoId = selectedAssociado?.id ?? 0;
    const parentesco = String(form.get("parentesco")).trim();

    if (!Number.isInteger(associadoId) || associadoId <= 0) {
      toast.error("Pesquise e selecione um associado pelo nome.");
      return;
    }
    if (!isParentesco(parentesco)) {
      toast.error("Selecione um parentesco válido.");
      return;
    }
    const dependente: DependenteInput = {
      associadoId,
      nome: String(form.get("nome")).trim(),
      parentesco,
      dataNasc: toDependenteApiDate(String(form.get("dataNasc"))),
    };

    setIsSaving(true);
    try {
      await cadastrarDependente(dependente);
      toast.success("Dependente cadastrado com sucesso.");
      formElement.reset();
      onSaved?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Não foi possível cadastrar o dependente: ${error.message}`
          : "Não foi possível cadastrar o dependente.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-(--text)">Cadastrar dependente</h1>
        <p className="mt-2 text-(--muted)">
          Informe os dados do dependente e selecione o associado pelo nome.
        </p>
      </header>
      <form onSubmit={enviarCadastro} className="flex flex-col gap-6">
        <section className="rounded-2xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <AssociadoSearchSelect onSelect={setSelectedAssociado} />
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Nome do dependente
              <input name="nome" type="text" required className={inputClass} />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Parentesco
              <select name="parentesco" required defaultValue="" className={inputClass}>
                <option value="" disabled>Selecione o parentesco</option>
                {PARENTESCOS.map((parentesco) => (
                  <option key={parentesco.value} value={parentesco.value}>
                    {parentesco.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Data de nascimento
              <input name="dataNasc" type="date" required defaultValue={todayAsInputDate()} className={inputClass} />
            </label>
          </div>
        </section>
        <div className="flex justify-end gap-3">
          {onCancel && (
            <button type="button" onClick={onCancel} className="rounded-full px-5 py-2 text-sm font-medium ring-1 ring-(--border)">
              Voltar
            </button>
          )}
          <button type="submit" disabled={isSaving} className="rounded-full bg-(--surface) px-5 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) disabled:opacity-60">
            {isSaving ? "Salvando..." : "Cadastrar dependente"}
          </button>
        </div>
      </form>
    </main>
  );
}