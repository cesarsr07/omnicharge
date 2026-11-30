import { Document, Types } from 'mongoose';

export type AssetStatus = 'disponivel' | 'em_uso' | 'emprestado' | 'manutencao' | 'baixado';
export type AssetCondition = 'Nova' | 'Excelente' | 'Boa' | 'Desgastada' | 'Danificada';
export type AssetMovementType = 'aquisicao' | 'alocacao' | 'devolucao' | 'manutencao' | 'baixa';

export interface IAssetMovement {
  data: Date;
  tipo: AssetMovementType;
  responsavel: string;
  departamento?: string;
  localizacao?: string;
  observacao?: string;
}

export interface IAsset extends Document {
  usuario_id: Types.ObjectId;
  codigo_patrimonio: string;
  nome: string;
  categoria: string;
  numero_serie?: string;
  valor_aquisicao: number;
  data_aquisicao: Date;
  status: AssetStatus;
  condicao: AssetCondition;
  localizacao: string;
  responsavel_nome?: string;
  responsavel_contato_id?: Types.ObjectId | null;
  departamento?: string;
  data_devolucao_prevista?: Date | null;
  observacoes?: string;
  historico: IAssetMovement[];
  criado_em: Date;
  atualizado_em: Date;
}

export interface ICreateAssetDTO {
  usuario_id: string;
  codigo_patrimonio: string;
  nome: string;
  categoria: string;
  numero_serie?: string;
  valor_aquisicao: number;
  data_aquisicao?: Date | string;
  status?: AssetStatus;
  condicao?: AssetCondition;
  localizacao?: string;
  responsavel_nome?: string;
  responsavel_contato_id?: string | null;
  departamento?: string;
  data_devolucao_prevista?: Date | string | null;
  observacoes?: string;
}

export interface IUpdateAssetDTO {
  codigo_patrimonio?: string;
  nome?: string;
  categoria?: string;
  numero_serie?: string;
  valor_aquisicao?: number;
  data_aquisicao?: Date | string;
  status?: AssetStatus;
  condicao?: AssetCondition;
  localizacao?: string;
  responsavel_nome?: string;
  responsavel_contato_id?: string | null;
  departamento?: string;
  data_devolucao_prevista?: Date | string | null;
  observacoes?: string;
}

export interface IAllocateAssetDTO {
  responsavel_nome: string;
  responsavel_contato_id?: string | null;
  departamento?: string;
  localizacao?: string;
  data_devolucao_prevista?: Date | string | null;
  observacao?: string;
}

export interface IAssetMetrics {
  total_ativos: number;
  valor_patrimonial_total: number;
  disponiveis: number;
<<<<<<< Updated upstream
  alocados: number;
=======
  alocados: number; // em_uso + emprestado
>>>>>>> Stashed changes
  manutencao: number;
  baixados: number;
}
