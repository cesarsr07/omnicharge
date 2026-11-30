import { Schema, model } from 'mongoose';
import { IAsset } from '../types/asset.types';

const AssetMovementSchema = new Schema(
  {
    data: { type: Date, default: Date.now },
    tipo: {
      type: String,
      enum: ['aquisicao', 'alocacao', 'devolucao', 'manutencao', 'baixa'],
      required: true,
    },
    responsavel: { type: String, required: true },
    departamento: { type: String, default: '' },
    localizacao: { type: String, default: '' },
    observacao: { type: String, default: '' },
  },
  { _id: false }
);

const AssetSchema = new Schema<IAsset>(
  {
    usuario_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    codigo_patrimonio: { type: String, required: true, trim: true },
    nome: { type: String, required: true, trim: true },
    categoria: { type: String, required: true, trim: true },
    numero_serie: { type: String, default: '', trim: true },
    valor_aquisicao: { type: Number, required: true, default: 0.0 },
    data_aquisicao: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['disponivel', 'em_uso', 'emprestado', 'manutencao', 'baixado'],
      default: 'disponivel',
    },
    condicao: {
      type: String,
      enum: ['Nova', 'Excelente', 'Boa', 'Desgastada', 'Danificada'],
      default: 'Nova',
    },
    localizacao: { type: String, default: 'Estoque Central', trim: true },
    responsavel_nome: { type: String, default: '' },
    responsavel_contato_id: { type: Schema.Types.ObjectId, ref: 'Contact', default: null },
    departamento: { type: String, default: '' },
    data_devolucao_prevista: { type: Date, default: null },
    observacoes: { type: String, default: '' },
    historico: { type: [AssetMovementSchema], default: [] },
    criado_em: { type: Date, default: Date.now },
    atualizado_em: { type: Date, default: Date.now },
  },
  {
    timestamps: { createdAt: 'criado_em', updatedAt: 'atualizado_em' },
    versionKey: false,
  }
);

AssetSchema.index({ usuario_id: 1, codigo_patrimonio: 1 }, { unique: true });
AssetSchema.index({ usuario_id: 1, status: 1 });
AssetSchema.index({ usuario_id: 1, categoria: 1 });

export const Asset = model<IAsset>('Asset', AssetSchema);
