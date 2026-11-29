import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import {
  alterarBeneficiario,
  toApiDate,
  toInputDate,
} from "../../services/beneficiarios";
import type {
  Beneficiario,
  BeneficiarioInput,
} from "../../services/beneficiarios";
import { toast } from "react-toastify";

type AlterarBeneficiarioProps = {
  beneficiario: Beneficiario;
  onBack: () => void;
  onSaved?: () => void;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";

export function AlterarBeneficiario({
  beneficiario,
  onBack,
  onSaved,
}: AlterarBeneficiarioProps) {
  const [isSaving, setIsSaving] = useState(false);
  const isDemo = String(beneficiario.id).startsWith("demo-");

  useEffect(() => {
    if (isDemo) {
      toast.info(
        "Este beneficiário é um exemplo de demonstração; alterações não serão enviadas à API.",
      );
    }
  }, [isDemo]);

  const salvarAlteracao = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isDemo) {
      toast.error(
        "Este beneficiário é um exemplo de demonstração. As alterações não são enviadas para a API.",
      );
      return;
    }
    const form = new FormData(event.currentTarget);
    const associadoId = Number(form.get("associadoId"));
    const planoId = Number(form.get("planoId"));
    const dependenteValue = String(form.get("dependenteId") ?? "").trim();
    const beneficiarioAtualizado: BeneficiarioInput = {
      dataInicio: toApiDate(String(form.get("dataInicio"))),
      dataNasc: toApiDate(String(form.get("dataNasc"))),
      titular: form.get("titular") === "on",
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
      await alterarBeneficiario(beneficiario.id, beneficiarioAtualizado);
      toast.success("Beneficiário alterado com sucesso.");
      onSaved?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Não foi possível alterar o beneficiário: ${error.message}`
          : "Não foi possível alterar o beneficiário.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-(--text)">
            Alterar beneficiário
          </h1>
          <p className="mt-2 text-(--muted)">
            Atualize os dados do beneficiário #{beneficiario.id}.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rounded-full px-5 py-2 text-sm font-medium ring-1 ring-(--border)"
        >
          Voltar para listagem
        </button>
      </header>

      <form onSubmit={salvarAlteracao} className="flex flex-col gap-6">
        <section className="rounded-2xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold">
            Dados do beneficiário
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              ID do associado
              <input
                name="associadoId"
                type="number"
                min="1"
                required
                defaultValue={beneficiario.associadoId ?? ""}
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              ID do plano
              <input
                name="planoId"
                type="number"
                min="1"
                required
                defaultValue={beneficiario.planoId ?? ""}
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              ID do dependente
              <input
                name="dependenteId"
                type="number"
                min="1"
                defaultValue={beneficiario.dependenteId ?? ""}
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Data de início
              <input
                name="dataInicio"
                type="date"
                required
                defaultValue={toInputDate(beneficiario.dataInicio)}
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-(--text)">
              Data de nascimento
              <input
                name="dataNasc"
                type="date"
                required
                defaultValue={toInputDate(beneficiario.dataNasc ?? "")}
                className={inputClass}
              />
            </label>
            <label className="flex min-h-12 items-center gap-3 self-end text-sm font-medium text-(--text)">
              <input
                name="titular"
                type="checkbox"
                defaultChecked={beneficiario.titular}
                className="h-4 w-4 accent-(--border)"
              />
              É titular do plano
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-full bg-(--surface) px-5 py-2 text-sm font-semibold text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second-2) disabled:cursor-wait disabled:opacity-60"
          >
            {isSaving ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </main>
  );
}