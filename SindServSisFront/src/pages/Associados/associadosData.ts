export type AssociadoDependente = {
  nome: string;
  parentesco: string;
  dataNasc: string;
};

export type AssociadoStatus = "STATUS_ATIVO" | "STATUS_INATIVO";

export type Associado = {
  id: number | string;
  nome: string;
  email?: string;
  matricula?: string;
  cargo?: string;
  localDeTrabalho?: string;
  telefone?: string;
  status?: boolean | AssociadoStatus | null;
  plano: boolean;
  cpf?: string;
  dataNasc?: string;
  rg?: string;
  rua?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  cep?: string;
  estadoCivil?: string;
  nomeDoPai?: string;
  nomeDaMae?: string;
  escolaridade?: string;
  vinculoDeTrabalho?: string;
  dependentes?: AssociadoDependente[];
  planoId?: number;
};

export const demoAssociados: Associado[] = [
  {
    nome: "Maicom",
    email: "joaosenha01@email.com",
    telefone: "(17) 99999-9799",
    id: 3,
    matricula: "123756",
    cpf: "49332091897",
    localDeTrabalho: "Prefeitura",
    cargo: "Analista de Sistemas",
    plano: true,
  },
  {
    nome: "Ana Carolina",
    email: "ana.carolina@email.com",
    telefone: "(17) 98888-1111",
    id: 4,
    matricula: "123757",
    cpf: "11122233344",
    localDeTrabalho: "Posto de Saúde",
    cargo: "Enfermeira",
    plano: false,
  },
];
