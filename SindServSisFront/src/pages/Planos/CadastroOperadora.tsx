import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  alterarOperadora,
  buscarOperadora,
  cadastrarOperadora,
  type OperadoraCadastro,
} from "../../services/catalogos";
import { toast } from "react-toastify";

export type OperadoraFormData = {
  nome: string;
  registroANS: string;
  telefone: string;
  email: string;
};

type CadastroOperadoraProps = {
  operadoraId?: number | string;
  onCancel?: () => void;
  onSaved?: () => void;
  onSubmit?: (
    operadora: OperadoraCadastro,
  ) => void | Promise<void>;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-base text-black shadow-[2.5px_3px_0_#000] outline-none transition-shadow duration-[250ms] placeholder:text-gray-500 focus:shadow-[5.5px_7px_0_#000]";

type OperadoraForm = OperadoraFormData & {
  cnpj: string;
  endereco: OperadoraCadastro["endereco"];
};

const initialForm: OperadoraForm = {
  nome: "",
  cnpj: "",
  registroANS: "",
  telefone: "",
  email: "",
  endereco: {
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    estado: "",
    cep: "",
  },
};

const digitsOnly = (value: string) => value.replace(/\D/g, "");

function maskCnpj(value: string) {
  return digitsOnly(value)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

function maskPhone(value: string) {
  const digits = digitsOnly(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function maskCep(value: string) {
  const digits = digitsOnly(value).slice(0, 8);
  return digits.length > 5
    ? `${digits.slice(0, 5)}-${digits.slice(5)}`
    : digits;
}

function criarFormulario(operadora?: OperadoraCadastro): OperadoraForm {
  return {
    ...initialForm,
    ...operadora,
    endereco: { ...initialForm.endereco, ...operadora?.endereco },
  };
}

export function CadastroOperadora({
  operadoraId,
  onCancel,
  onSaved,
  onSubmit,
}: CadastroOperadoraProps) {
  const [operadora, setOperadora] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(operadoraId !== undefined);

  useEffect(() => {
    if (operadoraId === undefined) {
      setOperadora(initialForm);
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    buscarOperadora(operadoraId)
      .then((details) => {
        if (active) setOperadora(criarFormulario(details));
      })
      .catch((error: unknown) => {
        if (!active) return;
        toast.error(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar a operadora.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [operadoraId]);

  const atualizarCampo = (
    campo: keyof OperadoraForm,
    valor: string,
  ) => {
    const formatado =
      campo === "cnpj"
        ? maskCnpj(valor)
        : campo === "telefone"
          ? maskPhone(valor)
          : valor;
    setOperadora((atual) => ({ ...atual, [campo]: formatado }));
  };

  const atualizarEndereco = (
    campo: keyof OperadoraCadastro["endereco"],
    valor: string,
  ) => {
    const formatado = campo === "cep" ? maskCep(valor) : valor;
    setOperadora((atual) => ({
      ...atual,
      endereco: { ...atual.endereco, [campo]: formatado },
    }));
  };

  const salvarOperadora = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const cadastro: OperadoraCadastro = {
        nome: operadora.nome.trim(),
        cnpj: operadora.cnpj.trim(),
        registroANS: operadora.registroANS.trim(),
        telefone: operadora.telefone.trim(),
        email: operadora.email.trim(),
        endereco: {
          rua: operadora.endereco.rua.trim(),
          numero: operadora.endereco.numero.trim(),
          complemento: operadora.endereco.complemento.trim(),
          bairro: operadora.endereco.bairro.trim(),
          cidade: operadora.endereco.cidade.trim(),
          estado: operadora.endereco.estado.trim().toUpperCase(),
          cep: operadora.endereco.cep.trim(),
        },
      };
      if (onSubmit) {
        await onSubmit(cadastro);
      } else if (operadoraId !== undefined) {
        await alterarOperadora(operadoraId, cadastro);
      } else {
        await cadastrarOperadora(cadastro);
      }
      if (operadoraId === undefined) setOperadora(initialForm);
      toast.success(
        operadoraId === undefined
          ? "Operadora cadastrada com sucesso."
          : "Operadora alterada com sucesso.",
      );
      onSaved?.();
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim()
          ? error.message
          : "Não foi possível cadastrar a operadora. Tente novamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const limparFormulario = () => {
    setOperadora(initialForm);
  };

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-(--text)">
          {operadoraId === undefined
            ? "Cadastrar operadora"
            : "Alterar operadora"}
        </h1>
      </header>

      {isLoading ? (
        <p role="status" className="py-8 text-(--muted)">
          Carregando dados da operadora...
        </p>
      ) : (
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
              CNPJ
              <input
                name="cnpj"
                type="text"
                required
                inputMode="numeric"
                autoComplete="off"
                placeholder="00.000.000/0000-00"
                value={operadora.cnpj}
                onChange={(event) =>
                  atualizarCampo("cnpj", event.target.value)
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

        <section className="rounded-xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold text-(--text)">
            Endereço
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2 lg:col-span-3">
              Rua
              <input
                name="rua"
                type="text"
                required
                autoComplete="address-line1"
                value={operadora.endereco.rua}
                onChange={(event) =>
                  atualizarEndereco("rua", event.target.value)
                }
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm text-(--text)">
              Número
              <input
                name="numero"
                type="text"
                required
                value={operadora.endereco.numero}
                onChange={(event) =>
                  atualizarEndereco("numero", event.target.value)
                }
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2">
              Complemento
              <input
                name="complemento"
                type="text"
                value={operadora.endereco.complemento}
                onChange={(event) =>
                  atualizarEndereco("complemento", event.target.value)
                }
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2">
              Bairro
              <input
                name="bairro"
                type="text"
                required
                autoComplete="address-level3"
                value={operadora.endereco.bairro}
                onChange={(event) =>
                  atualizarEndereco("bairro", event.target.value)
                }
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm text-(--text) sm:col-span-2">
              Cidade
              <input
                name="cidade"
                type="text"
                required
                autoComplete="address-level2"
                value={operadora.endereco.cidade}
                onChange={(event) =>
                  atualizarEndereco("cidade", event.target.value)
                }
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm text-(--text)">
              Estado
              <input
                name="estado"
                type="text"
                required
                maxLength={2}
                autoComplete="address-level1"
                placeholder="UF"
                value={operadora.endereco.estado}
                onChange={(event) =>
                  atualizarEndereco(
                    "estado",
                    event.target.value.replace(/[^a-z]/gi, "").toUpperCase(),
                  )
                }
                className={inputClass}
              />
            </label>
            <label className="grid gap-2 text-sm text-(--text)">
              CEP
              <input
                name="cep"
                type="text"
                required
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="00000-000"
                value={operadora.endereco.cep}
                onChange={(event) =>
                  atualizarEndereco("cep", event.target.value)
                }
                className={inputClass}
              />
            </label>
          </div>
        </section>

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onCancel ?? limparFormulario}
            className="rounded-xl border-[1.5px] border-black bg-white px-8 py-3 text-base font-bold text-(--text) shadow-[2.5px_3px_0_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {onCancel ? "Cancelar" : "Limpar"}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl border-[1.5px] border-black bg-(--bg-second-2) px-8 py-3 text-base font-bold text-black shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-1 active:translate-y-0 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
          >
            {isSubmitting
              ? operadoraId === undefined
                ? "Cadastrando..."
                : "Salvando..."
              : operadoraId === undefined
                ? "Cadastrar operadora"
                : "Salvar alterações"}
          </button>
        </div>
      </form>
      )}
    </main>
  );
}
