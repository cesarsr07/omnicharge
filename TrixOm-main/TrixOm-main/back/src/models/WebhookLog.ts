import { Schema, model, Document } from 'mongoose';

export interface IWebhookLogDocument extends Document {
  event_id: string;
  gateway: string;
  tipo_evento?: string;
  payload: Record<string, unknown>;
  status: 'processado' | 'duplicado' | 'erro';
  erro_mensagem?: string;
  criado_em: Date;
}

const WebhookLogSchema = new Schema<IWebhookLogDocument>(
  {
    event_id: { type: String, required: true, index: true },
    gateway: { type: String, required: true, index: true },
    tipo_evento: { type: String, default: '' },
    payload: { type: Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ['processado', 'duplicado', 'erro'], default: 'processado' },
    erro_mensagem: { type: String, default: '' },
    criado_em: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
  }
);

WebhookLogSchema.index({ gateway: 1, event_id: 1 }, { unique: true });

export const WebhookLog = model<IWebhookLogDocument>('WebhookLog', WebhookLogSchema);
