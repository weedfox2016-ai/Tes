export type Setor = 'Qualidade' | 'Produção' | 'Almoxarifado' | 'Manutenção';

export const SETORES: Setor[] = ['Qualidade', 'Produção', 'Almoxarifado', 'Manutenção'];

export type StatusProduto = 'Disponível' | 'Bloqueado';
export type PerfilUsuario = 'Administrador' | 'Gestor' | 'Operador';
export type TipoMovimentacao = 'Entrada' | 'Saída' | 'Transferência' | 'Ajuste' | 'Bloqueio' | 'Desbloqueio';
export type CondicaoInspecao = 'Pendente' | 'Conforme' | 'Com Problema' | 'Crítico';

export interface Usuario {
  id: string;
  nome: string;
  login: string;
  email: string;
  setor: Setor;
  perfil: PerfilUsuario;
  salt: string;
  senhaHash: string;
  ativo: boolean;
  criadoEm: string;
  ultimoAcesso: string;
}

export interface Produto {
  id: string;
  codigoInterno: string;
  codigoEan: string;
  qrCode: string;
  descricao: string;
  categoria: string;
  setor: Setor;
  localizacao: string;
  quantidade: number;
  unidade: string;
  foto: string;
  status: StatusProduto;
  criadoEm: string;
  atualizadoEm: string;
  responsavel: string;
}

export interface Inventario {
  id: string;
  titulo: string;
  tipo: 'Geral' | 'Setor';
  setor: string;
  status: 'Em Andamento' | 'Concluído';
  responsavelAbertura: string;
  dataAbertura: string;
  dataConclusao: string;
  totalItens: number;
  divergencias: number;
  observacoes: string;
}

export interface ContagemItem {
  id: string;
  idInventario: string;
  idProduto: string;
  codigoInterno: string;
  descricao: string;
  setor: Setor;
  qtdSistema: number;
  qtdFisica: number | null;
  divergencia: number;
  recontagem: number;
  responsavel: string;
  dataHora: string;
  observacao: string;
}

export interface Movimentacao {
  id: string;
  tipo: TipoMovimentacao;
  idProduto: string;
  codigoInterno: string;
  descricao: string;
  quantidade: number;
  setorOrigem: Setor;
  setorDestino: Setor;
  statusAnterior: StatusProduto;
  statusNovo: StatusProduto;
  motivo: string;
  responsavel: string;
  dataHora: string;
}

export interface InspecaoMensal {
  id: string;
  mesAno: string;
  setor: Setor;
  status: 'Pendente' | 'Concluída';
  responsavel: string;
  dataHora: string;
  totalItens: number;
  itensComProblema: number;
  observacoes: string;
}

export interface InspecaoItem {
  id: string;
  idInspecao: string;
  mesAno: string;
  setor: Setor;
  idProduto: string;
  codigoInterno: string;
  descricao: string;
  condicao: CondicaoInspecao;
  observacao: string;
  foto: string;
  responsavel: string;
  dataHora: string;
}

export interface RegistroHistorico {
  id: string;
  dataHora: string;
  usuario: string;
  setor: string;
  modulo: string;
  acao: string;
  referencia: string;
  detalhes: string;
}

export interface DatabaseState {
  usuarios: Usuario[];
  produtos: Produto[];
  inventarios: Inventario[];
  contagens: ContagemItem[];
  movimentacoes: Movimentacao[];
  inspecoes: InspecaoMensal[];
  inspecoesItens: InspecaoItem[];
  historico: RegistroHistorico[];
}

export type AppView =
  | 'dashboard'
  | 'produtos'
  | 'estoque'
  | 'inventario'
  | 'scanner'
  | 'inspecoes'
  | 'relatorios'
  | 'usuarios'
  | 'google-sheets'
  | 'gas-export';
