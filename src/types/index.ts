export type TipoOcorrencia = "DISCIPLINAR" | "PEDAGOGICA" | "POSITIVA" | "OUTRA";
export type StatusFrequencia = "PRESENTE" | "FALTA" | "JUSTIFICADA";

export interface Aluno {
  id: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  data_nascimento: string;
  rua: string;
  bairro: string;
  cidade: string;
  id_turma: number | null;
}

export interface Turma {
  id: number;
  nome: string;
  ano: number;
}

export interface Pessoa {
  id: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  rua: string;
  bairro: string;
  cidade: string;
  ativo: number;
}

export interface Ocorrencia {
  id: number;
  aluno_id: number;
  turma_id: number;
  professor_id: number;
  titulo: string;
  descricao: string;
  tipo: TipoOcorrencia;
  data_ocorrencia: string;
}

export interface Frequencia {
  id: number;
  aluno_id: number;
  turma_id: number;
  materia_id: number;
  data_aula: string;
  status: StatusFrequencia;
  registrado_em: string;
}

export interface Vinculo {
  professor_id: number;
  turma_id: number;
}

export interface Pendente {
  id: number;
  nome: string;
  cpf: string;
  cadastradoem?: string;
  cadastradoEm?: string;
}