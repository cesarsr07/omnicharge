export type AssetStatus = 'disponivel' | 'em_uso' | 'emprestado' | 'manutencao' | 'baixado';
export type AssetCondition = 'Nova' | 'Excelente' | 'Boa' | 'Desgastada' | 'Danificada';
export type AssetMovementType = 'aquisicao' | 'alocacao' | 'devolucao' | 'manutencao' | 'baixa';

export interface IAssetMovement {
  data: string;
  tipo: AssetMovementType;
  responsavel: string;
  departamento?: string;
  localizacao?: string;
  observacao?: string;
}

export interface Asset {
  _id: string;
  usuario_id: string;
  codigo_patrimonio: string;
  nome: string;
  categoria: string;
  numero_serie?: string;
  valor_aquisicao: number;
  data_aquisicao: string;
  status: AssetStatus;
  condicao: AssetCondition;
  localizacao: string;
  responsavel_nome?: string;
  responsavel_contato_id?: string | null;
  departamento?: string;
  data_devolucao_prevista?: string | null;
  observacoes?: string;
  historico: IAssetMovement[];
  criado_em: string;
  atualizado_em: string;
}

export interface ICreateAssetInput {
  usuario_id: string;
  codigo_patrimonio: string;
  nome: string;
  categoria: string;
  numero_serie?: string;
  valor_aquisicao: number;
  data_aquisicao?: string;
  status?: AssetStatus;
  condicao?: AssetCondition;
  localizacao?: string;
  responsavel_nome?: string;
  responsavel_contato_id?: string | null;
  departamento?: string;
  data_devolucao_prevista?: string | null;
  observacoes?: string;
}

export interface IUpdateAssetInput {
  codigo_patrimonio?: string;
  nome?: string;
  categoria?: string;
  numero_serie?: string;
  valor_aquisicao?: number;
  data_aquisicao?: string;
  status?: AssetStatus;
  condicao?: AssetCondition;
  localizacao?: string;
  responsavel_nome?: string;
  responsavel_contato_id?: string | null;
  departamento?: string;
  data_devolucao_prevista?: string | null;
  observacoes?: string;
}

export interface IAllocateAssetInput {
  usuario_id: string;
  responsavel_nome: string;
  responsavel_contato_id?: string | null;
  departamento?: string;
  localizacao?: string;
  data_devolucao_prevista?: string | null;
  observacao?: string;
}

export interface IAssetMetrics {
  total_ativos: number;
  valor_patrimonial_total: number;
  disponiveis: number;
  alocados: number;
  manutencao: number;
  baixados: number;
}
