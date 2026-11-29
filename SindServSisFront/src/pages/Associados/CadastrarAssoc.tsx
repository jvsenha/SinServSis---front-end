import { useEffect, useRef, useState } from "react";
import InputForm from "../../components/InputForm";
import { ButtonCustom } from "../../components/Button";
import type { Associado } from "./associadosData";
import {
  alterarAssociado,
  buscarAssociado,
} from "../../services/associados";
import type { AssociadoUpdate } from "../../services/associados";
import { registerAssoc } from "../../services/auth";
import { toast } from "react-toastify";

const maskDate = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

const isCompleteDate = (value: string) => {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;

  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

const formatDateForDisplay = (value: string) => {
  const isoDate = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDate) return `${isoDate[3]}/${isoDate[2]}/${isoDate[1]}`;
  return maskDate(value);
};

const digitsOnly = (value: string) => value.replace(/\D/g, "");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const maskCep = (value: string) => {
  const digits = digitsOnly(value).slice(0, 8);
  return digits.length > 5
    ? `${digits.slice(0, 5)}-${digits.slice(5)}`
    : digits;
};

const maskCpf = (value: string) =>
  digitsOnly(value)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

const maskRg = (value: string) => {
  const characters = value.toUpperCase().replace(/[^0-9X]/g, "").slice(0, 9);
  return characters
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2}\.\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{2}\.\d{3}\.\d{3})([0-9X])$/, "$1-$2");
};

const unmaskRg = (value: string) =>
  value.toUpperCase().replace(/[^0-9X]/g, "");

const formatDependentesForForm = (
  items: NonNullable<Associado["dependentes"]>,
) =>
  items.map((dependente) => ({
    ...dependente,
    dataNasc: formatDateForDisplay(dependente.dataNasc),
  }));

function getSubmitErrorMessage(error: unknown, action: "cadastrar" | "alterar") {
  const detail = error instanceof Error ? error.message.trim() : "";
  const validationMessages = [
    ...detail.matchAll(/interpolatedMessage='([^']+)'/g),
  ].map((match) => match[1].trim());
  const cleanedDetail =
    [...new Set(validationMessages)].join(". ") ||
    detail.replace(/^Erro ao (?:cadastrar|alterar)\s*:\s*/i, "").trim();
  const isTechnicalError =
    !cleanedDetail ||
    /(?:\bstatus\s*[:#]?\s*\d{3}\b|\b(?:400|401|403|404|409|422|429|500|501|502|503|504)\b|internal server error|bad gateway|service unavailable|gateway timeout|failed to fetch|networkerror|load failed|<!doctype html|<html)/i.test(
      cleanedDetail,
    ) ||
    /^a api retornou/i.test(cleanedDetail);

  if (isTechnicalError) {
    return `Erro ao ${action}. Verifique os campos do formulário e tente novamente.`;
  }
  return cleanedDetail;
}

const maskPhone = (value: string) =>
  value
    .replace(/\D/g, "")
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2")
    .slice(0, 15);

const maskUF = (value: string) =>
  value
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, 2);

type CadastrarAssocProps = {
  associadoInicial?: Associado;
  onCancel?: () => void;
  onSaved?: () => void;
};

function criarFormulario(associado?: Associado) {
  return {
    nome: associado?.nome ?? "",
    email: associado?.email ?? "",
    senha: "",
    telefone: associado?.telefone ?? "",
    matricula: associado?.matricula ?? "",
    cpf: maskCpf(associado?.cpf ?? ""),
    dataNasc: formatDateForDisplay(associado?.dataNasc ?? ""),
    rg: maskRg(associado?.rg ?? ""),
    rua: associado?.rua ?? "",
    numero: associado?.numero ?? "",
    bairro: associado?.bairro ?? "",
    cidade: associado?.cidade ?? "",
    estado: associado?.estado ?? "",
    cep: associado?.cep ?? "",
    estadoCivil: associado?.estadoCivil ?? "",
    nomeDoPai: associado?.nomeDoPai ?? "",
    nomeDaMae: associado?.nomeDaMae ?? "",
    escolaridade: associado?.escolaridade ?? "",
    localDeTrabalho: associado?.localDeTrabalho ?? "",
    vinculoDeTrabalho: associado?.vinculoDeTrabalho ?? "",
    cargo: associado?.cargo ?? "",
  };
}

export function CadastrarAssoc({
  associadoInicial,
  onCancel,
  onSaved,
}: CadastrarAssocProps) {
  const [associado, setAssociado] = useState(() =>
    criarFormulario(associadoInicial),
  );
  const [temPlano, setTemPlano] = useState(associadoInicial?.plano ?? false);
  const [planoId, setPlanoId] = useState(
    String(associadoInicial?.planoId ?? 1),
  );
  const dependentesIniciais = associadoInicial?.dependentes ?? [];
  const [temDependentes, setTemDependentes] = useState(
    dependentesIniciais.length > 0,
  );
  const [dependentes, setDependentes] = useState(
    dependentesIniciais.length > 0
      ? formatDependentesForForm(dependentesIniciais)
      : [{ nome: "", parentesco: "", dataNasc: "" }],
  );
  const [isLoading, setIsLoading] = useState(Boolean(associadoInicial));
  const [isSaving, setIsSaving] = useState(false);
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const cepLookupController = useRef<AbortController | null>(null);
  const lastQueriedCep = useRef("");
  const associadoId = associadoInicial?.id;

  useEffect(() => {
    if (associadoId === undefined) return;

    let isActive = true;
    setIsLoading(true);

    buscarAssociado(associadoId)
      .then((associadoCompleto) => {
        if (!isActive) return;
        setAssociado(criarFormulario(associadoCompleto));
        setTemPlano(associadoCompleto.plano);
        setPlanoId(String(associadoCompleto.planoId ?? 1));
        const dependentesCompletos = associadoCompleto.dependentes ?? [];
        setTemDependentes(dependentesCompletos.length > 0);
        setDependentes(
          dependentesCompletos.length > 0
            ? formatDependentesForForm(dependentesCompletos)
            : [{ nome: "", parentesco: "", dataNasc: "" }],
        );
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        toast.error(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados do associado.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [associadoId]);

  useEffect(
    () => () => {
      cepLookupController.current?.abort();
    },
    [],
  );

  const pesquisarCep = async (cep: string) => {
    const cepDigits = digitsOnly(cep);
    if (cepDigits.length !== 8 || cepDigits === lastQueriedCep.current) return;

    cepLookupController.current?.abort();
    const controller = new AbortController();
    cepLookupController.current = controller;
    lastQueriedCep.current = cepDigits;
    setIsLookingUpCep(true);

    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${cepDigits}/json/`,
        { signal: controller.signal },
      );
      if (!response.ok) {
        throw new Error("Não foi possível consultar o CEP agora.");
      }

      const result: unknown = await response.json();
      if (
        !isRecord(result) ||
        !("logradouro" in result) ||
        !("bairro" in result) ||
        !("localidade" in result) ||
        !("uf" in result)
      ) {
        throw new Error("A consulta do CEP retornou uma resposta inválida.");
      }
      if (result.erro === true) {
        toast.error("CEP não encontrado. Confira o número informado.");
        return;
      }

      setAssociado((current) => {
        if (digitsOnly(current.cep) !== cepDigits) return current;
        return {
          ...current,
          rua:
            typeof result.logradouro === "string" && result.logradouro
              ? result.logradouro
              : current.rua,
          bairro:
            typeof result.bairro === "string" && result.bairro
              ? result.bairro
              : current.bairro,
          cidade:
            typeof result.localidade === "string" && result.localidade
              ? result.localidade
              : current.cidade,
          estado:
            typeof result.uf === "string" && result.uf
              ? maskUF(result.uf)
              : current.estado,
        };
      });
      toast.success("Endereço preenchido pelo CEP.");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      lastQueriedCep.current = "";
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível consultar o CEP.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLookingUpCep(false);
      }
    }
  };

  const atualizarAssociado = (campo: keyof typeof associado, valor: string) => {
    let valorFormatado = valor;
    if (campo === "cpf") valorFormatado = maskCpf(valor);
    if (campo === "rg") valorFormatado = maskRg(valor);
    if (campo === "dataNasc") valorFormatado = maskDate(valor);
    if (campo === "telefone") valorFormatado = maskPhone(valor);
    if (campo === "estado") valorFormatado = maskUF(valor);
    if (campo === "cep") {
      valorFormatado = maskCep(valor);
      if (digitsOnly(valorFormatado).length < 8) {
        lastQueriedCep.current = "";
        cepLookupController.current?.abort();
        setIsLookingUpCep(false);
      } else {
        void pesquisarCep(valorFormatado);
      }
    }
    setAssociado((atual) => ({ ...atual, [campo]: valorFormatado }));
  };

  const enviarCadastro = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const acao = associadoInicial ? "alterar" : "cadastrar";
    const dependentesValidos =
      !associadoInicial && temPlano && temDependentes
        ? dependentes.filter(
            (dependente) =>
              dependente.nome.trim() &&
              dependente.parentesco.trim() &&
              dependente.dataNasc.trim(),
          )
        : [];
    if (!isCompleteDate(associado.dataNasc)) {
      toast.error(
        `Erro ao ${acao}: informe uma data de nascimento válida no formato DD/MM/AAAA.`,
      );
      return;
    }

    const dependentesIncompletos =
      !associadoInicial && temPlano && temDependentes
        ? dependentes.filter((dependente) => {
            const preenchido =
              dependente.nome.trim() ||
              dependente.parentesco.trim() ||
              dependente.dataNasc.trim();
            return preenchido && !isCompleteDate(dependente.dataNasc);
          })
        : [];
    if (dependentesIncompletos.length > 0) {
      toast.error(
        `Erro ao ${acao}: informe a data de nascimento completa dos dependentes no formato DD/MM/AAAA.`,
      );
      return;
    }
    if (
      !associadoInicial &&
      temPlano &&
      (!Number.isInteger(Number(planoId)) || Number(planoId) <= 0)
    ) {
      toast.error("Selecione um plano válido para o associado.");
      return;
    }

    const dependentesPayload = dependentesValidos.map((dependente) => ({
      ...dependente,
      dataNasc: formatDateForDisplay(dependente.dataNasc),
    }));
    const dadosAssociado = {
      ...associado,
      cpf: digitsOnly(associado.cpf),
      rg: unmaskRg(associado.rg),
      dataNasc: formatDateForDisplay(associado.dataNasc),
    };
    const dataInicio = new Date().toLocaleDateString("pt-BR");
    const {
      rua,
      numero,
      bairro,
      cidade,
      estado,
      cep,
      ...dadosSemEndereco
    } = dadosAssociado;
    const cadastro = {
      ...(temPlano ? { planoId: Number(planoId) } : {}),
      associado: {
        ...dadosSemEndereco,
        conjugue: null,
        endereco: {
          rua,
          numero,
          complemento: null,
          bairro,
          cidade,
          estado,
          cep,
        },
        dependentes: dependentesPayload,
        plano: temPlano,
      },
      beneficiariosComDependentes: temPlano
        ? [
            {
              beneficiario: {
                dataInicio,
                titular: true,
                planoId: Number(planoId),
              },
            },
            ...dependentesPayload.map(() => ({
              beneficiario: {
                dataInicio,
                titular: false,
                planoId: Number(planoId),
              },
            })),
          ]
        : [],
    };

    if (associadoInicial) {
      const { senha, rua, numero, bairro, cidade, estado, cep, ...dados } =
        dadosAssociado;
      const associadoAtualizado: AssociadoUpdate = {
        ...dados,
        ...(senha.trim() ? { senha } : {}),
        endereco: { rua, numero, bairro, cidade, estado, cep },
        plano: temPlano,
      };

      setIsSaving(true);
      try {
        await alterarAssociado(
          associadoInicial.id,
          associadoAtualizado,
        );
        toast.success("Dados do associado alterados com sucesso.");
        onSaved?.();
      } catch (error) {
        toast.error(getSubmitErrorMessage(error, "alterar"));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setIsSaving(true);
    try {
      await registerAssoc(cadastro);
      toast.success("Associado cadastrado com sucesso.");
      setAssociado(criarFormulario());
      setTemPlano(false);
      setPlanoId("1");
      setTemDependentes(false);
      setDependentes([{ nome: "", parentesco: "", dataNasc: "" }]);
      onSaved?.();
    } catch (error) {
      toast.error(getSubmitErrorMessage(error, "cadastrar"));
    } finally {
      setIsSaving(false);
    }
  };

  const selectClass =
    "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow duration-[250ms] focus:shadow-[5.5px_7px_0_#000]";

  if (isLoading) {
    return (
      <main
        className="mx-auto w-full max-w-5xl py-2 font-sans"
        aria-live="polite"
      >
        Carregando dados do associado...
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl py-2 font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-(--text)">
        {associadoInicial ? "Alterar associado" : "Cadastrar associado"}
        </h1>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-3 text-sm font-medium text-(--muted) underline"
          >
            Voltar para a lista
          </button>
        )}
      </header>

      <form onSubmit={enviarCadastro} className="flex flex-col gap-8">
        <section className="rounded-xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold">
            Dados Pessoais
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div className="md:col-span-2">
              <InputForm
                type="text"
                placeholder="Nome completo"
                value={associado.nome}
                onChange={(value) => atualizarAssociado("nome", value)}
              />
            </div>
            <InputForm
              type="password"
              placeholder={
                associadoInicial
                  ? "Nova senha (opcional)"
                  : "Senha"
              }
              value={associado.senha}
              onChange={(value) => atualizarAssociado("senha", value)}
              required={!associadoInicial}
            />
            <div className="md:col-span-2">
              <InputForm
                type="email"
                placeholder="Email"
                value={associado.email}
                onChange={(value) => atualizarAssociado("email", value)}
              />
            </div>
            <InputForm
              type="text"
              placeholder="Telefone"
              value={associado.telefone}
              onChange={(value) => atualizarAssociado("telefone", value)}
            />
            <InputForm
              type="text"
              placeholder="CPF"
              value={associado.cpf}
              onChange={(value) => atualizarAssociado("cpf", value)}
            />
            <InputForm
              type="text"
              placeholder="RG"
              value={associado.rg}
              onChange={(value) => atualizarAssociado("rg", value)}
            />
            <InputForm
              type="text"
              placeholder="Data Nasc. (DD/MM/AAAA)"
              value={associado.dataNasc}
              onChange={(value) => atualizarAssociado("dataNasc", value)}
            />
            <InputForm
              type="text"
              placeholder="Nome do pai"
              value={associado.nomeDoPai}
              onChange={(value) => atualizarAssociado("nomeDoPai", value)}
            />
            <div className="md:col-span-2">
              <InputForm
                type="text"
                placeholder="Nome da mãe"
                value={associado.nomeDaMae}
                onChange={(value) => atualizarAssociado("nomeDaMae", value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold">
            Dados Profissionais
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <InputForm
              type="text"
              placeholder="Matrícula"
              value={associado.matricula}
              onChange={(value) => atualizarAssociado("matricula", value)}
            />
            <InputForm
              type="text"
              placeholder="Local de trabalho"
              value={associado.localDeTrabalho}
              onChange={(value) => atualizarAssociado("localDeTrabalho", value)}
            />
            <InputForm
              type="text"
              placeholder="Cargo"
              value={associado.cargo}
              onChange={(value) => atualizarAssociado("cargo", value)}
            />
            <select
              className={selectClass}
              value={associado.estadoCivil}
              onChange={(event) =>
                atualizarAssociado("estadoCivil", event.target.value)
              }
              required
            >
              <option value="" disabled>
                Estado Civil
              </option>
              <option value="SOLTEIRO">Solteiro(a)</option>
              <option value="CASADO">Casado(a)</option>
              <option value="VIUVO">Viúvo(a)</option>
              <option value="DIVORCIADO">Divorciado(a)</option>
            </select>
            <select
              className={selectClass}
              value={associado.escolaridade}
              onChange={(event) =>
                atualizarAssociado("escolaridade", event.target.value)
              }
              required
            >
              <option value="" disabled>
                Escolaridade
              </option>
              <option value="Ensino_Fundamental_Completo">
                Ensino fundamental completo
              </option>
              <option value="Ensino_Fundamental_Incompleto">
                Ensino fundamental incompleto
              </option>
              <option value="Ensino_Medio_Completo">
                Ensino médio completo
              </option>
              <option value="Ensino_Medio_Incompleto">
                Ensino médio incompleto
              </option>
              <option value="Ensino_Superior_Completo">
                Ensino superior completo
              </option>
              <option value="Ensino_Superior_Incompleto">
                Ensino superior incompleto
              </option>
            </select>
            <select
              className={selectClass}
              value={associado.vinculoDeTrabalho}
              onChange={(event) =>
                atualizarAssociado("vinculoDeTrabalho", event.target.value)
              }
              required
            >
              <option value="" disabled>
                Vínculo de Trabalho
              </option>
              <option value="CLT">CLT</option>
              <option value="COMISSIONADO">Comissionado</option>
              <option value="EFETIVO">Efetivo</option>
            </select>
          </div>
        </section>

        <section className="rounded-xl border-[1.5px] border-black bg-white p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-100 pb-2 text-2xl font-bold">
            Endereço
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <div className="md:col-span-2 lg:col-span-3">
              <InputForm
                type="text"
                placeholder="Rua"
                value={associado.rua}
                onChange={(value) => atualizarAssociado("rua", value)}
              />
            </div>
            <InputForm
              type="text"
              placeholder="Número"
              value={associado.numero}
              onChange={(value) => atualizarAssociado("numero", value)}
            />
            <div className="md:col-span-2">
              <InputForm
                type="text"
                placeholder="Bairro"
                value={associado.bairro}
                onChange={(value) => atualizarAssociado("bairro", value)}
              />
            </div>
            <div className="md:col-span-2">
              <InputForm
                type="text"
                placeholder="Cidade"
                value={associado.cidade}
                onChange={(value) => atualizarAssociado("cidade", value)}
              />
            </div>
            <InputForm
              type="text"
              placeholder="UF (Ex: SP)"
              value={associado.estado}
              onChange={(value) => atualizarAssociado("estado", value)}
            />
            <div>
              <InputForm
                type="text"
                placeholder="CEP"
                value={associado.cep}
                onChange={(value) => atualizarAssociado("cep", value)}
              />
              {isLookingUpCep && (
                <p className="mt-2 min-h-4 text-xs text-gray-600" role="status">
                  Pesquisando CEP...
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-xl border-[1.5px] border-black bg-blue-50/50 p-6 shadow-[4px_4px_0_rgba(0,0,0,0.1)] md:p-8">
          <h2 className="mb-6 border-b-2 border-gray-200 pb-2 text-2xl font-bold">
            Plano de Saúde
          </h2>
          <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-center">
            <span className="text-lg font-semibold text-gray-800">
              Deseja aderir ao plano de saúde?
            </span>
            <div className="flex gap-6">
              <label className="flex cursor-pointer items-center gap-2 text-lg">
                <input
                  type="radio"
                  name="temPlano"
                  className="h-5 w-5 accent-black"
                  checked={temPlano}
                  onChange={() => setTemPlano(true)}
                />{" "}
                Sim
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-lg">
                <input
                  type="radio"
                  name="temPlano"
                  className="h-5 w-5 accent-black"
                  checked={!temPlano}
                  onChange={() => {
                    setTemPlano(false);
                    setTemDependentes(false);
                  }}
                />{" "}
                Não
              </label>
            </div>
          </div>

          {temPlano && (
            <div className="space-y-6">
              <div className="w-full md:w-1/2">
                <select
                  className={selectClass}
                  value={planoId}
                  onChange={(event) => setPlanoId(event.target.value)}
                >
                  <option value="" disabled>
                    Escolha o plano de saúde
                  </option>
                  <option value="1">Plano Básico (Enfermaria)</option>
                  <option value="2">Plano Premium (Apartamento)</option>
                </select>
              </div>

              {!associadoInicial && (
                <>
                  <div className="flex flex-col gap-6 border-t border-gray-200 pt-4 md:flex-row md:items-center">
                    <span className="text-lg font-semibold text-gray-800">
                      Possui dependentes no plano?
                    </span>
                    <div className="flex gap-6">
                      <label className="flex cursor-pointer items-center gap-2 text-lg">
                        <input
                          type="radio"
                          name="temDependentes"
                          className="h-5 w-5 accent-black"
                          checked={temDependentes}
                          onChange={() => setTemDependentes(true)}
                        />{" "}
                        Sim
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-lg">
                        <input
                          type="radio"
                          name="temDependentes"
                          className="h-5 w-5 accent-black"
                          checked={!temDependentes}
                          onChange={() => setTemDependentes(false)}
                        />{" "}
                        Não
                      </label>
                    </div>
                  </div>

                  {temDependentes && (
                    <div className="mt-6 space-y-4">
                      <h3 className="mb-4 text-xl font-bold text-gray-800">
                        Dependentes
                      </h3>
                      {dependentes.map((dependente, indice) => (
                        <div
                          key={indice}
                          className="grid grid-cols-1 gap-4 rounded-lg border border-gray-300 bg-white p-4 md:grid-cols-3"
                        >
                          <InputForm
                            type="text"
                            placeholder="Nome do dependente"
                            value={dependente.nome}
                            onChange={(value) =>
                              setDependentes((atuais) =>
                                atuais.map((item, index) =>
                                  index === indice
                                    ? { ...item, nome: value }
                                    : item,
                                ),
                              )
                            }
                          />
                          <select
                            className={selectClass}
                            value={dependente.parentesco}
                            onChange={(event) =>
                              setDependentes((atuais) =>
                                atuais.map((item, index) =>
                                  index === indice
                                    ? {
                                        ...item,
                                        parentesco: event.target.value,
                                      }
                                    : item,
                                ),
                              )
                            }
                          >
                            <option value="" disabled>
                              Parentesco
                            </option>
                            <option value="CONJUGE">Cônjuge</option>
                            <option value="FILHO">Filho(a)</option>
                            <option value="AGREGADO">Agregado</option>
                          </select>
                          <InputForm
                            type="text"
                            placeholder="Data nasc. (DD/MM/AAAA)"
                            value={dependente.dataNasc}
                            onChange={(value) =>
                              setDependentes((atuais) =>
                                atuais.map((item, index) =>
                                  index === indice
                                    ? { ...item, dataNasc: maskDate(value) }
                                    : item,
                                ),
                              )
                            }
                          />
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setDependentes((atuais) => [
                            ...atuais,
                            { nome: "", parentesco: "", dataNasc: "" },
                          ])
                        }
                        className="mt-2 inline-block font-bold text-blue-600 underline hover:text-blue-800"
                      >
                        + Adicionar outro dependente
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        <div className="mt-4 flex justify-end">
          <ButtonCustom
            type="submit"
            disabled={isSaving}
            className="w-full rounded-xl border-[1.5px] border-black bg-(--primary) px-12 py-4 text-lg font-bold text-white shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-1 active:translate-y-0 md:w-auto"
          >
            {isSaving
              ? "Salvando..."
              : associadoInicial
                ? "Salvar alterações"
                : "Cadastrar associado"}
          </ButtonCustom>
        </div>
      </form>
    </main>
  );
}
