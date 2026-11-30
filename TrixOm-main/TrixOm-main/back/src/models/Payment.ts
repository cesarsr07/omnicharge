import { Schema, model, Document, Types } from 'mongoose';
import { PaymentMethod, PaymentOrigin, PaymentStatus } from '../types/payment.types';

export interface IPaymentDocument extends Document {
  usuario_id: Types.ObjectId;
  contato_id?: Types.ObjectId | null;
  gateway: string;
  gateway_id: string;
  origem_tipo: PaymentOrigin;
  origem_id?: string;
  metodo: PaymentMethod;
  status: PaymentStatus;
  valor: number;
  descricao: string;
  pagador: {
    nome: string;
    email: string;
    cpf_cnpj?: string;
    telefone?: string;
  };
  qr_code?: string;
  qr_code_base64?: string;
  chave_pix_copia_cola?: string;
  ticket_url?: string;
  pago_em?: Date;
  metadata?: Record<string, unknown>;
  criado_em: Date;
  atualizado_em: Date;
}

const PaymentSchema = new Schema<IPaymentDocument>(
  {
    usuario_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contato_id: { type: Schema.Types.ObjectId, ref: 'Contact', default: null, index: true },
    gateway: { type: String, required: true, default: 'mercadopago' },
    gateway_id: { type: String, required: true, index: true },
    origem_tipo: {
      type: String,
      enum: ['cobranca', 'conta_receber', 'produto', 'venda_produto', 'avulso'],
      default: 'cobranca',
    },
    origem_id: { type: String, default: '', index: true },
    metodo: { type: String, enum: ['pix', 'cartao'], required: true },
    status: {
      type: String,
      enum: ['pendente', 'pago', 'falhou', 'cancelado', 'reembolsado'],
      default: 'pendente',
      index: true,
    },
    valor: { type: Number, required: true },
    descricao: { type: String, default: '' },
    pagador: {
      nome: { type: String, default: '' },
      email: { type: String, default: '' },
      cpf_cnpj: { type: String, default: '' },
      telefone: { type: String, default: '' },
    },
    qr_code: { type: String, default: '' },
    qr_code_base64: { type: String, default: '' },
    chave_pix_copia_cola: { type: String, default: '' },
    ticket_url: { type: String, default: '' },
    pago_em: { type: Date, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    criado_em: { type: Date, default: Date.now },
    atualizado_em: { type: Date, default: Date.now },
  },
  {
    timestamps: { createdAt: 'criado_em', updatedAt: 'atualizado_em' },
    versionKey: false,
  }
);

PaymentSchema.index({ gateway: 1, gateway_id: 1 }, { unique: true });
PaymentSchema.index({ usuario_id: 1, status: 1 });

export const Payment = model<IPaymentDocument>('Payment', PaymentSchema);
