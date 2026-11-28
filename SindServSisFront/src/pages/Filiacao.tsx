import InputForm from "../components/InputForm";
import { Navbar } from "../components/NavbarHome";
import { useNavigate } from "react-router-dom";
import { AUTH_TOKEN_STORAGE_KEY } from "../services/api";
import { useState } from "react";
import { ButtonCustom } from "../components/Button";
import { registerAssoc } from "../services/auth";

// --- Funções de Máscara ---
const maskDate = (value: string) => {
  return value
    .replace(/\D/g, "")
    .replace(/(\d{2})(\d)/, "$1/$2")
    .replace(/(\d{2})(\d)/, "$1/$2")
    .slice(0, 10);
};

const maskPhone = (value: string) => {
  return value
    .replace(/\D/g, "")
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2")
    .slice(0, 15);
};

const maskUF = (value: string) => {
  return value
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, 2);
};

export function Filiacao() {
  const navigate = useNavigate();

  const [associado, setAssociado] = useState({
    nome: "", email: "", senha: "", telefone: "", matricula: "", cpf: "",
    dataNasc: "", rg: "", rua: "", numero: "", bairro: "", cidade: "",
    estado: "", cep: "", estadoCivil: "", nomeDoPai: "", nomeDaMae: "",
    escolaridade: "", localDeTrabalho: "", vinculoDeTrabalho: "", cargo: "",
  });

  const [temPlano, setTemPlano] = useState(false);
  const [planoId, setPlanoId] = useState("1");
  const [temDependentes, setTemDependentes] = useState(false);
  const [dependentes, setDependentes] = useState([{ nome: "", parentesco: "", dataNasc: "" }]);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [enviando, setEnviando] = useState(false);

  const atualizarAssociado = (campo: keyof typeof associado, valor: string) => {
    let valorFormatado = valor;
    if (campo === "dataNasc") valorFormatado = maskDate(valor);
    if (campo === "telefone") valorFormatado = maskPhone(valor);
    if (campo === "estado") valorFormatado = maskUF(valor);

    setAssociado((atual) => ({ ...atual, [campo]: valorFormatado }));
  };

  const enviarFiliacao = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro("");
    setSucesso("");
    setEnviando(true);

    const dependentesValidos = temPlano && temDependentes
      ? dependentes.filter(dep => dep.nome.trim() !== "" && dep.parentesco.trim() !== "" && dep.dataNasc.trim() !== "")
      : [];
    const dataInicio = new Date().toLocaleDateString("pt-BR");
    const {
      rua,
      numero,
      bairro,
      cidade,
      estado,
      cep,
      ...dadosAssociado
    } = associado;

    const cadastro = {
      associado: {
        ...dadosAssociado,
        endereco: { rua, numero, bairro, cidade, estado, cep },
        dependentes: dependentesValidos,
        plano: temPlano,
      },
      ...(temPlano && {
        beneficiariosComDependentes: [
          { beneficiario: { dataInicio, titular: true, planoId: Number(planoId) } },
          ...dependentesValidos.map(() => ({
            beneficiario: { dataInicio, titular: false, planoId: Number(planoId) },
          })),
        ],
      }),
    };

    try {
      await registerAssoc(cadastro);
      setSucesso("Solicitação de filiação enviada com sucesso.");
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar a solicitação. Tente novamente.",
      );
    } finally {
      setEnviando(false);
    }
  };

  // Classe padrão para os selects (combinando com o seu InputForm Neo-Brutalista)
  const selectClass = "w-full h-12 px-4 rounded-lg border-[1.5px] border-black shadow-[2.5px_3px_0_#000] focus:shadow-[5.5px_7px_0_#000] outline-none transition-shadow duration-[250ms] bg-white text-gray-900";

  return (
    <div className="min-h-screen bg-(--bg-second) font-sans">
      <Navbar
        title="SindServSis"
        items={[
          { label: "Home", href: "/", contrast: true },
          { label: "Sobre", href: "/sobre" },
          { label: "Serviços", href: "/servicos" },
          { label: "Contato", href: "/contato" },
        ]}
        actionButton={{
          label: "Área restrita",
          onClick: () =>
            navigate(
              localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
                ? "/dashboard"
                : "/login",
            ),
        }}
      />

      {/* Container Principal Centralizado */}
      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        
        <header className="mb-10 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-(--text)">
            Ficha de Filiação
          </h1>
          <p className="text-gray-600 mt-2 text-lg">Preencha os dados abaixo para se associar.</p>
        </header>

        <form onSubmit={enviarFiliacao} className="flex flex-col gap-8">
          
          {/* --- CARD 1: DADOS PESSOAIS --- */}
          <section className="bg-white p-6 md:p-8 rounded-2xl border-[1.5px] border-black shadow-[4px_4px_0_rgba(0,0,0,0.1)]">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b-2 border-gray-100">Dados Pessoais</h2>
            {/* Grid: 1 coluna no mobile, 2 no tablet, 3 no desktop */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="md:col-span-2"><InputForm type="text" placeholder="Nome completo" value={associado.nome} onChange={(v) => atualizarAssociado("nome", v)} /></div>
              <div><InputForm type="password" placeholder="Senha" value={associado.senha} onChange={(v) => atualizarAssociado("senha", v)} /></div>
              <div className="md:col-span-2"><InputForm type="email" placeholder="Email" value={associado.email} onChange={(v) => atualizarAssociado("email", v)} /></div>
              <div><InputForm type="text" placeholder="Telefone" value={associado.telefone} onChange={(v) => atualizarAssociado("telefone", v)} /></div>
              <div><InputForm type="text" placeholder="CPF" value={associado.cpf} onChange={(v) => atualizarAssociado("cpf", v)} /></div>
              <div><InputForm type="text" placeholder="RG" value={associado.rg} onChange={(v) => atualizarAssociado("rg", v)} /></div>
              <div><InputForm type="text" placeholder="Data Nasc. (DD/MM/AAAA)" value={associado.dataNasc} onChange={(v) => atualizarAssociado("dataNasc", v)} /></div>
              <div className="md:col-span-1 lg:col-span-1"><InputForm type="text" placeholder="Nome do pai" value={associado.nomeDoPai} onChange={(v) => atualizarAssociado("nomeDoPai", v)} /></div>
              <div className="md:col-span-2 lg:col-span-2"><InputForm type="text" placeholder="Nome da mãe" value={associado.nomeDaMae} onChange={(v) => atualizarAssociado("nomeDaMae", v)} /></div>
            </div>
          </section>

          {/* --- CARD 2: DADOS PROFISSIONAIS --- */}
          <section className="bg-white p-6 md:p-8 rounded-2xl border-[1.5px] border-black shadow-[4px_4px_0_rgba(0,0,0,0.1)]">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b-2 border-gray-100">Dados Profissionais</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div><InputForm type="text" placeholder="Matrícula" value={associado.matricula} onChange={(v) => atualizarAssociado("matricula", v)} /></div>
              <div><InputForm type="text" placeholder="Local de trabalho" value={associado.localDeTrabalho} onChange={(v) => atualizarAssociado("localDeTrabalho", v)} /></div>
              <div><InputForm type="text" placeholder="Cargo" value={associado.cargo} onChange={(v) => atualizarAssociado("cargo", v)} /></div>
              
              <select className={selectClass} value={associado.estadoCivil} onChange={(e) => atualizarAssociado("estadoCivil", e.target.value)} required>
                <option value="" disabled>Estado Civil</option>
                <option value="Solteiro">Solteiro(a)</option>
                <option value="Casado">Casado(a)</option>
                <option value="Divorciado">Divorciado(a)</option>
                <option value="Viuvo">Viúvo(a)</option>
              </select>

              <select className={selectClass} value={associado.escolaridade} onChange={(e) => atualizarAssociado("escolaridade", e.target.value)} required>
                <option value="" disabled>Escolaridade</option>
                <option value="Ensino fundamental">Ensino fundamental</option>
                <option value="Ensino medio">Ensino médio</option>
                <option value="Ensino superior">Ensino superior</option>
              </select>

              <select className={selectClass} value={associado.vinculoDeTrabalho} onChange={(e) => atualizarAssociado("vinculoDeTrabalho", e.target.value)} required>
                <option value="" disabled>Vínculo de Trabalho</option>
                <option value="Efetivo">Efetivo</option>
                <option value="Comissionado">Comissionado</option>
                <option value="Seletista">Seletista</option>
              </select>
            </div>
          </section>

          {/* --- CARD 3: ENDEREÇO --- */}
          <section className="bg-white p-6 md:p-8 rounded-2xl border-[1.5px] border-black shadow-[4px_4px_0_rgba(0,0,0,0.1)]">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b-2 border-gray-100">Endereço</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="md:col-span-2 lg:col-span-3"><InputForm type="text" placeholder="Rua" value={associado.rua} onChange={(v) => atualizarAssociado("rua", v)} /></div>
              <div><InputForm type="text" placeholder="Número" value={associado.numero} onChange={(v) => atualizarAssociado("numero", v)} /></div>
              <div className="md:col-span-2"><InputForm type="text" placeholder="Bairro" value={associado.bairro} onChange={(v) => atualizarAssociado("bairro", v)} /></div>
              <div className="md:col-span-2"><InputForm type="text" placeholder="Cidade" value={associado.cidade} onChange={(v) => atualizarAssociado("cidade", v)} /></div>
              <div><InputForm type="text" placeholder="UF (Ex: SP)" value={associado.estado} onChange={(v) => atualizarAssociado("estado", v)} /></div>
              <div><InputForm type="text" placeholder="CEP" value={associado.cep} onChange={(v) => atualizarAssociado("cep", v)} /></div>
            </div>
          </section>

          {/* --- CARD 4: PLANO DE SAÚDE --- */}
          <section className="bg-blue-50/50 p-6 md:p-8 rounded-2xl border-[1.5px] border-black shadow-[4px_4px_0_rgba(0,0,0,0.1)]">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b-2 border-gray-200">Plano de Saúde</h2>
            
            <div className="flex flex-col md:flex-row md:items-center gap-6 mb-8">
              <span className="font-semibold text-lg text-gray-800">Deseja aderir ao plano de saúde?</span>
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-lg">
                  <input type="radio" name="temPlano" className="w-5 h-5 accent-black" checked={temPlano === true} onChange={() => setTemPlano(true)} /> Sim
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-lg">
                  <input type="radio" name="temPlano" className="w-5 h-5 accent-black" checked={temPlano === false} onChange={() => { setTemPlano(false); setTemDependentes(false); }} /> Não
                </label>
              </div>
            </div>

            {temPlano && (
              <div className="space-y-6 animate-fade-in">
                <div className="w-full md:w-1/2">
                  <select className={selectClass} value={planoId} onChange={(e) => setPlanoId(e.target.value)}>
                    <option value="" disabled>Escolha o plano de saúde</option>
                    <option value="1">Plano Básico (Enfermaria)</option>
                    <option value="2">Plano Premium (Apartamento)</option>
                  </select>
                </div>

                <div className="flex flex-col md:flex-row md:items-center gap-6 pt-4 border-t border-gray-200">
                  <span className="font-semibold text-lg text-gray-800">Possui dependentes no plano?</span>
                  <div className="flex gap-6">
                    <label className="flex items-center gap-2 cursor-pointer text-lg">
                      <input type="radio" name="temDependentes" className="w-5 h-5 accent-black" checked={temDependentes === true} onChange={() => setTemDependentes(true)} /> Sim
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-lg">
                      <input type="radio" name="temDependentes" className="w-5 h-5 accent-black" checked={temDependentes === false} onChange={() => setTemDependentes(false)} /> Não
                    </label>
                  </div>
                </div>

                {temDependentes && (
                  <div className="mt-6 space-y-4">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Dependentes</h3>
                    {dependentes.map((dependente, indice) => (
                      <div key={indice} className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-gray-300 relative">
                        <InputForm type="text" placeholder="Nome do dependente" value={dependente.nome} onChange={(v) => setDependentes(atuais => atuais.map((item, i) => i === indice ? { ...item, nome: v } : item))} />
                        <select className={selectClass} value={dependente.parentesco} onChange={(e) => setDependentes(atuais => atuais.map((item, i) => i === indice ? { ...item, parentesco: e.target.value } : item))}>
                          <option value="" disabled>Parentesco</option>
                          <option value="Filho">Filho(a)</option>
                          <option value="Cônjuge">Cônjuge</option>
                        </select>
                        <InputForm type="text" placeholder="Data nasc. (DD/MM/AAAA)" value={dependente.dataNasc} onChange={(v) => setDependentes(atuais => atuais.map((item, i) => i === indice ? { ...item, dataNasc: maskDate(v) } : item))} />
                      </div>
                    ))}
                    
                    <button type="button" onClick={() => setDependentes(atuais => [...atuais, { nome: "", parentesco: "", dataNasc: "" }])} className="text-blue-600 hover:text-blue-800 font-bold underline mt-2 inline-block">
                      + Adicionar outro dependente
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* BOTÃO SUBMIT */}
          <div className="flex justify-end mt-4">
            <ButtonCustom type="submit" disabled={enviando} className="w-full md:w-auto px-12 py-4 text-lg rounded-xl bg-(--primary) text-white font-bold shadow-[4px_4px_0_#000] border-[1.5px] border-black transition-transform hover:-translate-y-1 active:translate-y-0">
              {enviando ? "Enviando..." : "Enviar Solicitação"}
            </ButtonCustom>
          </div>
          {erro && <p className="text-sm text-red-600" role="alert">{erro}</p>}
          {sucesso && <p className="text-sm text-green-700" role="status">{sucesso}</p>}

        </form>
      </main>
    </div>
  );
}