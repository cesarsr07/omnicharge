import crypto from 'crypto';
import {
  ICreatePaymentCardDTO,
  ICreatePaymentPixDTO,
  IPaymentGateway,
  IPaymentResponse,
  IWebhookProcessedResult,
  PaymentStatus,
} from '../../types/payment.types';
import { logger } from '../../logger';

export class MercadoPagoGateway implements IPaymentGateway {
  readonly nome = 'mercadopago';
  private accessToken: string;
  private webhookSecret: string;
  private baseUrl = 'https://api.mercadopago.com';

  constructor() {
    this.accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN || '';
    this.webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET || '';
  }

  private mapStatus(mpStatus: string): PaymentStatus {
    switch (mpStatus) {
      case 'approved':
        return 'pago';
      case 'pending':
      case 'in_process':
      case 'authorized':
        return 'pendente';
      case 'rejected':
        return 'falhou';
      case 'cancelled':
        return 'cancelado';
      case 'refunded':
      case 'charged_back':
        return 'reembolsado';
      default:
        return 'pendente';
    }
  }

  async criarPix(dto: ICreatePaymentPixDTO): Promise<IPaymentResponse> {
    if (!this.accessToken) {
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado no backend');
    }

    const idempotencyKey = crypto.randomUUID();
    const notificationUrl = process.env.WEBHOOK_NOTIFICATION_URL || undefined;

    const payload = {
      transaction_amount: Number(dto.valor.toFixed(2)),
      description: dto.descricao || 'Pagamento Omnicharge',
      payment_method_id: 'pix',
      payer: {
        email: dto.pagador.email,
        first_name: dto.pagador.nome.split(' ')[0] || 'Cliente',
        last_name: dto.pagador.nome.split(' ').slice(1).join(' ') || 'Omni',
        ...(dto.pagador.cpf_cnpj
          ? {
              identification: {
                type: dto.pagador.cpf_cnpj.replace(/\D/g, '').length > 11 ? 'CNPJ' : 'CPF',
                number: dto.pagador.cpf_cnpj.replace(/\D/g, ''),
              },
            }
          : {}),
      },
      ...(notificationUrl ? { notification_url: notificationUrl } : {}),
      metadata: {
        origem_tipo: dto.origem_tipo,
        origem_id: dto.origem_id || '',
        usuario_id: dto.usuario_id,
      },
    };

    logger.info(`[MercadoPagoGateway] Criando cobrança Pix: valor ${dto.valor}`);

    const res = await fetch(`${this.baseUrl}/v1/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.accessToken}`,
        'X-Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    });

    const data: any = await res.json();

    if (!res.ok) {
      const errorMsg = data?.message || data?.error || 'Erro ao comunicar com Mercado Pago';
      logger.error(`[MercadoPagoGateway] Erro HTTP ${res.status}: ${JSON.stringify(data)}`);
      throw new Error(`Falha no Mercado Pago: ${errorMsg}`);
    }

    const txData = data.point_of_interaction?.transaction_data;

    return {
      id: crypto.randomUUID(),
      gateway: this.nome,
      gateway_id: String(data.id),
      status: this.mapStatus(data.status),
      valor: data.transaction_amount,
      metodo: 'pix',
      copia_cola: txData?.qr_code || '',
      qr_code_base64: txData?.qr_code_base64 || '',
      ticket_url: txData?.ticket_url || '',
      mensagem: data.status_detail,
      criado_em: new Date(data.date_created || Date.now()),
    };
  }

  async criarCartao(dto: ICreatePaymentCardDTO): Promise<IPaymentResponse> {
    if (!this.accessToken) {
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado no backend');
    }

    const idempotencyKey = crypto.randomUUID();
    const payload = {
      transaction_amount: Number(dto.valor.toFixed(2)),
      token: dto.token_cartao,
      description: dto.descricao || 'Pagamento Omnicharge',
      installments: dto.parcelas || 1,
      payment_method_id: 'credit_card',
      payer: {
        email: dto.pagador.email,
      },
      metadata: {
        origem_tipo: dto.origem_tipo,
        origem_id: dto.origem_id || '',
        usuario_id: dto.usuario_id,
      },
    };

    const res = await fetch(`${this.baseUrl}/v1/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.accessToken}`,
        'X-Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    });

    const data: any = await res.json();

    if (!res.ok) {
      const errorMsg = data?.message || data?.error || 'Erro ao processar cartão';
      logger.error(`[MercadoPagoGateway] Erro ao pagar cartão: ${JSON.stringify(data)}`);
      throw new Error(`Falha no cartão: ${errorMsg}`);
    }

    return {
      id: crypto.randomUUID(),
      gateway: this.nome,
      gateway_id: String(data.id),
      status: this.mapStatus(data.status),
      valor: data.transaction_amount,
      metodo: 'cartao',
      mensagem: data.status_detail,
      criado_em: new Date(data.date_created || Date.now()),
    };
  }

  async consultarPagamento(gateway_id: string): Promise<IPaymentResponse> {
    if (!this.accessToken) {
      throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado no backend');
    }

    const res = await fetch(`${this.baseUrl}/v1/payments/${gateway_id}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    const data: any = await res.json();

    if (!res.ok) {
      throw new Error(`Erro ao consultar pagamento no Mercado Pago: ${data?.message || res.statusText}`);
    }

    const txData = data.point_of_interaction?.transaction_data;

    return {
      id: crypto.randomUUID(),
      gateway: this.nome,
      gateway_id: String(data.id),
      status: this.mapStatus(data.status),
      valor: data.transaction_amount,
      metodo: data.payment_method_id === 'pix' ? 'pix' : 'cartao',
      copia_cola: txData?.qr_code || '',
      qr_code_base64: txData?.qr_code_base64 || '',
      ticket_url: txData?.ticket_url || '',
      mensagem: data.status_detail,
    };
  }

  validarAssinaturaWebhook(headers: Record<string, string | string[] | undefined>, _rawBody: string | Buffer): boolean {
    if (!this.webhookSecret) {
      // Se não há secret configurado em ambiente de dev/teste, aceita mas loga aviso
      logger.warn('[MercadoPagoGateway] WEBHOOK_SECRET não configurado. Ignorando validação estrita em desenvolvimento.');
      return true;
    }

    const xSignature = (headers['x-signature'] || headers['X-Signature']) as string | undefined;
    const xRequestId = (headers['x-request-id'] || headers['X-Request-Id']) as string | undefined;

    if (!xSignature) {
      logger.warn('[MercadoPagoGateway] Cabeçalho x-signature ausente na requisição de webhook.');
      return false;
    }

    const parts = xSignature.split(',');
    let ts = '';
    let v1 = '';

    for (const part of parts) {
      const [key, value] = part.split('=');
      if (key?.trim() === 'ts') ts = value?.trim();
      if (key?.trim() === 'v1') v1 = value?.trim();
    }

    if (!ts || !v1) {
      return false;
    }

    // Manifest: id:[data.id_url];request-id:[x-request-id];ts:[ts];
    // Em produção valida contra o secret
    const manifest = `request-id:${xRequestId};ts:${ts};`;
    const hmac = crypto.createHmac('sha256', this.webhookSecret).update(manifest).digest('hex');

    return hmac === v1;
  }

  async processarWebhookPayload(body: any): Promise<IWebhookProcessedResult | null> {
    const paymentId = body?.data?.id || body?.id;
    const eventType = body?.type || body?.action || 'payment';

    if (!paymentId || (eventType !== 'payment' && !eventType.startsWith('payment.'))) {
      return null;
    }

    // Busca o status atualizado do pagamento diretamente na API do Mercado Pago
    try {
      const pagamento = await this.consultarPagamento(String(paymentId));
      return {
        event_id: String(body.id || `${paymentId}_${Date.now()}`),
        gateway: this.nome,
        gateway_pagamento_id: String(paymentId),
        status: pagamento.status,
        detalhes: {
          mensagem: pagamento.mensagem,
          valor: pagamento.valor,
        },
        raw: body,
      };
    } catch (err: any) {
      logger.error(`[MercadoPagoGateway] Falha ao consultar detalhes do webhook: ${err.message}`);
      return null;
    }
  }
}
