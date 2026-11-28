import { useState } from "react";
import type { FormEvent } from "react";

export type OperadoraFormData = {
  nome: string;
  registroANS: string;
  telefone: string;
  email: string;
};

type CadastroOperadoraProps = {
  onSubmit?: (
    operadora: OperadoraFormData,
  ) => void | Promise<void>;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-base text-black shadow-[2.5px_3px_0_#000] outline-none transition-shadow duration-[250ms] placeholder:text-gray-500 focus:shadow-[5.5px_7px_0_#000]";

const initialForm: OperadoraFormData = {
  nome: "",
  registroANS: "",
  telefone: "",
  email: "",
};

export function CadastroOperadora({ onSubmit }: CadastroOperadoraProps) {
  const [operadora, setOperadora] = useState(initialForm);
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const atualizarCampo = (
    campo: keyof OperadoraFormData,
    valor: string,
  ) => {
    setOperadora((atual) => ({ ...atual, [campo]: valor }));
    setFeedback("");
  };

  const salvarOperadora = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedback("");

    try {
      await onSubmit?.({
        nome: operadora.nome.trim(),
        registroANS: operadora.registroANS.trim(),
        telefone: operadora.telefone.trim(),
        email: operadora.email.trim(),
      });
      setOperadora(initialForm);
      setFeedback(
        onSubmit
          ? "Operadora cadastrada com sucesso."
          : "Formulário validado. Conecte a ação de cadastro à API para salvar os dados.",
      );
    } catch {
      setFeedback("Não foi possível cadastrar a operadora. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const limparFormulario = () => {
    setOperadora(initialForm);
    setFeedback("");
  };

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-(--text)">
          Cadastrar operadora
        </h1>
      </header>

      <form onSubmit={salvarOperadora} className="flex flex-col gap-8">
        <section className="rounded-xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold text-(--text)">
            Dados da operadora
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2">
              Nome da Operadora
              <input
                name="nome"
                type="text"
                required
                placeholder="Ex: Unimed"
                value={operadora.nome}
                onChange={(event) =>
                  atualizarCampo("nome", event.target.value)
                }
                className={inputClass}
              />
            </label>

            <label className="grid gap-2 text-sm text-(--text)">
              Registro ANS
              <input
                name="registroANS"
                type="text"
                required
                placeholder="Ex: 302135"
                value={operadora.registroANS}
                onChange={(event) =>
                  atualizarCampo("registroANS", event.target.value)
                }
                className={inputClass}
              />
            </label>

            <label className="grid gap-2 text-sm text-(--text)">
              Telefone
              <input
                name="telefone"
                type="tel"
                required
                placeholder="(00) 0000-0000"
                value={operadora.telefone}
                onChange={(event) =>
                  atualizarCampo("telefone", event.target.value)
                }
                className={inputClass}
              />
            </label>

            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2">
              E-mail Comercial
              <input
                name="email"
                type="email"
                required
                placeholder="contato@operadora.com.br"
                value={operadora.email}
                onChange={(event) =>
                  atualizarCampo("email", event.target.value)
                }
                className={inputClass}
              />
            </label>
          </div>
        </section>

        {feedback && (
          <p
            role="status"
            className={`rounded-lg border px-4 py-3 text-sm ${
              feedback.startsWith("Não foi")
                ? "border-red-700 bg-red-50 text-red-800"
                : "border-(--border) bg-(--bg-second) text-(--text)"
            }`}
          >
            {feedback}
          </p>
        )}

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={limparFormulario}
            className="rounded-xl border-[1.5px] border-black bg-white px-8 py-3 text-base font-bold text-(--text) shadow-[2.5px_3px_0_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0"
          >
            Limpar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl border-[1.5px] border-black bg-(--bg-second-2) px-8 py-3 text-base font-bold text-black shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-1 active:translate-y-0 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
          >
            {isSubmitting ? "Cadastrando..." : "Cadastrar operadora"}
          </button>
        </div>
      </form>
    </main>
  );
}
