import { EventEmitter } from 'events';
import { logger } from '../logger';

export interface IPaymentApprovedPayload {
  pagamento_id: string;
  usuario_id: string;
  origem_tipo: 'cobranca' | 'conta_receber' | 'produto' | 'venda_produto' | 'avulso';
  origem_id?: string;
  valor: number;
  metodo: 'pix' | 'cartao';
  descricao?: string;
  pagador: {
    nome: string;
    email: string;
    cpf_cnpj?: string;
    telefone?: string;
  };
  metadata?: Record<string, unknown>;
  pago_em: Date;
}

export interface IBillReceivablePaidPayload {
  conta_id: string;
  usuario_id: string;
  valor: number;
  titulo: string;
  descricao?: string;
  recebido_em: Date;
  nome_contato: string;
}

export interface IBillPayablePaidPayload {
  conta_id: string;
  usuario_id: string;
  valor: number;
  titulo: string;
  descricao?: string;
  pago_em: Date;
  nome_contato: string;
}

export type EventMap = {
  'payment.approved': IPaymentApprovedPayload;
  'payment.failed': { pagamento_id: string; motivo: string };
  'bill_receivable.paid': IBillReceivablePaidPayload;
  'bill_payable.paid': IBillPayablePaidPayload;
};

export class DomainEventBus {
  private emitter: EventEmitter;

  constructor() {
    this.emitter = new EventEmitter();
    // Aumenta o limite de listeners para evitar warnings de memory leak
    this.emitter.setMaxListeners(25);
  }

  public subscribe<K extends keyof EventMap>(
    event: K,
    handler: (payload: EventMap[K]) => Promise<void> | void
  ): void {
    this.emitter.on(event, async (payload: EventMap[K]) => {
      try {
        await handler(payload);
      } catch (err: any) {
        logger.error(`[EventBus] Erro ao executar handler do evento '${String(event)}': ${err.message}`, {
          stack: err.stack,
          payload,
        });
      }
    });
  }

  public async publish<K extends keyof EventMap>(event: K, payload: EventMap[K]): Promise<void> {
    logger.info(`[EventBus] Publicando evento de domínio: '${String(event)}'`, {
      evento: event,
    });
    this.emitter.emit(event, payload);
  }
}

export const eventBus = new DomainEventBus();
