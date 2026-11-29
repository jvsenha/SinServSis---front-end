import { lazy, Suspense, useState } from "react";
import type { ReactNode } from "react";
import { Sidebar } from "../../components/Sidebar";
import type { Beneficiario } from "../../services/beneficiarios";
import type { Dependente } from "../../services/dependentes";
import type { Associado } from "../Associados/associadosData";

const CadastrarAssoc = lazy(() =>
  import("../Associados/CadastrarAssoc").then((module) => ({
    default: module.CadastrarAssoc,
  })),
);
const FichasAssoc = lazy(() =>
  import("../Associados/FichasAssoc").then((module) => ({
    default: module.FichasAssoc,
  })),
);
const ListarAssoc = lazy(() =>
  import("../Associados/ListarAssoc").then((module) => ({
    default: module.ListarAssoc,
  })),
);
const CadastroOperadora = lazy(() =>
  import("../Planos/CadastroOperadora").then((module) => ({
    default: module.CadastroOperadora,
  })),
);
const ListarOperadoras = lazy(() =>
  import("../Planos/ListarOperadoras").then((module) => ({
    default: module.ListarOperadoras,
  })),
);
const CadastrarPlano = lazy(() =>
  import("../Planos/CadastrarPlano").then((module) => ({
    default: module.CadastrarPlano,
  })),
);
const ListaPlano = lazy(() =>
  import("../Planos/ListaPlano").then((module) => ({
    default: module.ListaPlano,
  })),
);
const CadastrarBeneficiario = lazy(() =>
  import("../Beneficiario/CadastrarBeneficiario").then((module) => ({
    default: module.CadastrarBeneficiario,
  })),
);
const ListarBeneficiario = lazy(() =>
  import("../Beneficiario/ListarBeneficiario").then((module) => ({
    default: module.ListarBeneficiario,
  })),
);
const AlterarBeneficiario = lazy(() =>
  import("../Beneficiario/AlterarBeneficiario").then((module) => ({
    default: module.AlterarBeneficiario,
  })),
);
const CadastrarDep = lazy(() =>
  import("../Dependente/CadastrarDep").then((module) => ({
    default: module.CadastrarDep,
  })),
);
const ListarDep = lazy(() =>
  import("../Dependente/ListarDep").then((module) => ({
    default: module.ListarDep,
  })),
);
const AlterarDep = lazy(() =>
  import("../Dependente/AlterarDep").then((module) => ({
    default: module.AlterarDep,
  })),
);
const DashboardResumoView = lazy(() =>
  import("./DashboardResumo").then((module) => ({
    default: module.DashboardResumoView,
  })),
);

// 1. Tipagem para garantir segurança no código
type SubRoute = {
  label: string;
  component?: ReactNode; // É opcional. Se não houver, mostraremos um título padrão.
};

type MenuSection = {
  label: string;
  subItems: SubRoute[];
};

// 2. ÚNICA FONTE DE VERDADE: Adicione ou remova rotas apenas aqui!
const MENU_CONFIG: MenuSection[] = [
  {
    label: "Início",
    subItems: [{ label: "Visão geral" }],
  },
  {
    label: "Associados",
    subItems: [
      { label: "Cadastrar associado", component: <CadastrarAssoc /> },
      { label: "Listar associados", component: <ListarAssoc /> },
      { label: "Fichas" },

    ],
  },
  {
    label: "Planos",
    subItems: [
      { label: "Cadastrar operadora", component: <CadastroOperadora /> },
      { label: "Listar operadoras", component: <ListarOperadoras /> },
      { label: "Cadastrar plano", component: <CadastrarPlano /> },
      { label: "Listar planos", component: <ListaPlano /> },
    ],
  },
  {
    label: "Beneficiários",
    subItems: [
      { label: "Cadastrar beneficiário", component: <CadastrarBeneficiario /> },
      { label: "Listar beneficiários", component: <ListarBeneficiario /> },
    ],
  },
  {
    label: "Dependentes",
    subItems: [
      { label: "Cadastrar dependente", component: <CadastrarDep /> },
      { label: "Listar dependentes", component: <ListarDep /> },
    ],
  },
  {
    label: "Financeiro",
    subItems: [{ label: "Resumo financeiro" }, { label: "Receitas" }, { label: "Despesas" }],
  },
  {
    label: "Boletos",
    subItems: [{ label: "Emitidos" }, { label: "Pendentes" }],
  },
  {
    label: "Atendimentos",
    subItems: [{ label: "Solicitações" }, { label: "Histórico" }],
  },
  {
    label: "Agenda",
    subItems: [{ label: "Calendário" }, { label: "Eventos" }],
  },
  {
    label: "Configurações",
    subItems: [{ label: "Perfil" }, { label: "Usuários" }],
  },
];

// 3. Processamento Automático (Roda apenas uma vez ao carregar o arquivo)
// Gera o formato que o seu componente <Sidebar /> espera
const sidebarItems = MENU_CONFIG.map((section) => ({
  label: section.label,
  subItems: section.subItems.map((sub) => sub.label),
}));

// Gera um dicionário { "Nome da Rota": <Componente /> } para busca super rápida (O(1))
const routeComponents = MENU_CONFIG.reduce((acc, section) => {
  section.subItems.forEach((sub) => {
    if (sub.component) acc[sub.label] = sub.component;
  });
  return acc;
}, {} as Record<string, ReactNode>);

// 4. Componente reutilizável para páginas em construção ou sem componente definido
const DefaultPageView = ({ title }: { title: string }) => (
  <h2 className="text-3xl font-bold text-(--text)">{title}</h2>
);

export function Dashboard() {
  const [selectedPage, setSelectedPage] = useState("Visão geral");
  const [beneficiarioEditando, setBeneficiarioEditando] =
    useState<Beneficiario | null>(null);
  const [dependenteEditando, setDependenteEditando] =
    useState<Dependente | null>(null);
  const [associadoEditando, setAssociadoEditando] =
    useState<Associado | null>(null);
  const [operadoraEditandoId, setOperadoraEditandoId] = useState<
    number | string | null
  >(null);

  return (
    <div>
      <main className="flex h-screen overflow-hidden">
        <Sidebar
          title="SindServSis"
          items={sidebarItems}
          selectedItem={selectedPage}
          onSelect={setSelectedPage}
        />
        
        <section className="min-h-0 min-w-0 flex-1 overflow-y-auto p-7" aria-live="polite">
          <Suspense fallback={null}>
          {/* Renderiza o componente da rota, ou cai no componente padrão */}
          {selectedPage === "Alterar dependente" && dependenteEditando ? (
            <AlterarDep
              dependente={dependenteEditando}
              onBack={() => setSelectedPage("Listar dependentes")}
              onSaved={() => setSelectedPage("Listar dependentes")}
            />
          ) : selectedPage === "Cadastrar dependente" ? (
            <CadastrarDep
              onCancel={() => setSelectedPage("Listar dependentes")}
              onSaved={() => setSelectedPage("Listar dependentes")}
            />
          ) : selectedPage === "Listar dependentes" ? (
            <ListarDep
              onRequestCreate={() => setSelectedPage("Cadastrar dependente")}
              onEdit={(dependente) => {
                setDependenteEditando(dependente);
                setSelectedPage("Alterar dependente");
              }}
            />
          ) : selectedPage === "Alterar beneficiário" && beneficiarioEditando ? (
            <AlterarBeneficiario
              beneficiario={beneficiarioEditando}
              onBack={() => setSelectedPage("Listar beneficiários")}
              onSaved={() => setSelectedPage("Listar beneficiários")}
            />
          ) : selectedPage === "Cadastrar beneficiário" ? (
            <CadastrarBeneficiario
              onCancel={() => setSelectedPage("Listar beneficiários")}
            />
          ) : selectedPage === "Listar beneficiários" ? (
            <ListarBeneficiario
              onRequestCreate={() => setSelectedPage("Cadastrar beneficiário")}
              onEdit={(beneficiario) => {
                setBeneficiarioEditando(beneficiario);
                setSelectedPage("Alterar beneficiário");
              }}
            />
          ) : selectedPage === "Visão geral" ? (
            <DashboardResumoView />
          ) : selectedPage === "Fichas" ? (
            <FichasAssoc />
          ) : selectedPage === "Alterar associado" && associadoEditando ? (
            <CadastrarAssoc
              key={associadoEditando.id}
              associadoInicial={associadoEditando}
              onCancel={() => setSelectedPage("Listar associados")}
              onSaved={() => setSelectedPage("Listar associados")}
            />
          ) : selectedPage === "Listar associados" ? (
            <ListarAssoc
              onRequestCreate={() => setSelectedPage("Cadastrar associado")}
              onEdit={(associado) => {
                setAssociadoEditando(associado);
                setSelectedPage("Alterar associado");
              }}
            />
          ) : selectedPage === "Alterar operadora" &&
            operadoraEditandoId !== null ? (
            <CadastroOperadora
              key={operadoraEditandoId}
              operadoraId={operadoraEditandoId}
              onCancel={() => {
                setOperadoraEditandoId(null);
                setSelectedPage("Listar operadoras");
              }}
              onSaved={() => {
                setOperadoraEditandoId(null);
                setSelectedPage("Listar operadoras");
              }}
            />
          ) : selectedPage === "Listar operadoras" ? (
            <ListarOperadoras
              onRequestCreate={() => setSelectedPage("Cadastrar operadora")}
              onEdit={(operadora) => {
                setOperadoraEditandoId(operadora.id);
                setSelectedPage("Alterar operadora");
              }}
            />
          ) : selectedPage === "Listar planos" ? (
            <ListaPlano
              onRequestCreate={() => setSelectedPage("Cadastrar plano")}
            />
          ) : (
            routeComponents[selectedPage] ?? (
              <DefaultPageView title={selectedPage} />
            )
          )}
          </Suspense>
        </section>
      </main>
    </div>
  );
}