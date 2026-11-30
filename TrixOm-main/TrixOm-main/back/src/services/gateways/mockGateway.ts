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

// Mock storage em memória para simulações locais
const mockDb = new Map<string, { status: PaymentStatus; valor: number; metodo: 'pix' | 'cartao'; criado_em: Date }>();

export class MockGateway implements IPaymentGateway {
  readonly nome = 'mock';

  async criarPix(dto: ICreatePaymentPixDTO): Promise<IPaymentResponse> {
    const gatewayId = `mock_pix_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const copiaCola = `00020126580014BR.GOV.BCB.PIX0136${crypto.randomUUID()}520400005303986540${dto.valor.toFixed(2)}5802BR5920OMNICHARGE PLATAFORM6009SAO PAULO62070503***6304ABCD`;

    // Base64 de uma imagem QR Code genérica de teste (1x1 transparente ou SVG codificado)
    const svgQr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#ffffff"/><rect x="10" y="10" width="30" height="30" fill="#000000"/><rect x="15" y="15" width="20" height="20" fill="#ffffff"/><rect x="20" y="20" width="10" height="10" fill="#000000"/><rect x="60" y="10" width="30" height="30" fill="#000000"/><rect x="65" y="15" width="20" height="20" fill="#ffffff"/><rect x="70" y="20" width="10" height="10" fill="#000000"/><rect x="10" y="60" width="30" height="30" fill="#000000"/><rect x="15" y="65" width="20" height="20" fill="#ffffff"/><rect x="20" y="70" width="10" height="10" fill="#000000"/><rect x="50" y="50" width="15" height="15" fill="#000000"/><rect x="70" y="70" width="20" height="20" fill="#000000"/></svg>`;
    const qrCodeBase64 = Buffer.from(svgQr).toString('base64');

    mockDb.set(gatewayId, {
      status: 'pendente',
      valor: dto.valor,
      metodo: 'pix',
      criado_em: new Date(),
    });

    logger.info(`[MockGateway] Cobrança Pix criada: id=${gatewayId}, valor=R$ ${dto.valor}`);

    return {
      id: crypto.randomUUID(),
      gateway: this.nome,
      gateway_id: gatewayId,
      status: 'pendente',
      valor: dto.valor,
      metodo: 'pix',
      copia_cola: copiaCola,
      qr_code_base64: qrCodeBase64,
      mensagem: 'Pix gerado com sucesso no modo Simulação/Sandbox',
      criado_em: new Date(),
    };
  }

  async criarCartao(dto: ICreatePaymentCardDTO): Promise<IPaymentResponse> {
    const gatewayId = `mock_card_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    mockDb.set(gatewayId, {
      status: 'pago',
      valor: dto.valor,
      metodo: 'cartao',
      criado_em: new Date(),
    });

    logger.info(`[MockGateway] Cartão aprovado com sucesso: id=${gatewayId}, valor=R$ ${dto.valor}`);

    return {
      id: crypto.randomUUID(),
      gateway: this.nome,
      gateway_id: gatewayId,
      status: 'pago',
      valor: dto.valor,
      metodo: 'cartao',
      mensagem: 'Pagamento com cartão simulado e aprovado com sucesso',
      criado_em: new Date(),
    };
  }

  async consultarPagamento(gateway_id: string): Promise<IPaymentResponse> {
    const item = mockDb.get(gateway_id);
    if (!item) {
      throw new Error(`Pagamento mock não encontrado: ${gateway_id}`);
    }

    return {
      id: crypto.randomUUID(),
      gateway: this.nome,
      gateway_id,
      status: item.status,
      valor: item.valor,
      metodo: item.metodo,
      mensagem: `Status mock: ${item.status}`,
    };
  }

  validarAssinaturaWebhook(_headers: Record<string, string | string[] | undefined>, _rawBody: string | Buffer): boolean {
    return true;
  }

  async processarWebhookPayload(body: any): Promise<IWebhookProcessedResult | null> {
    const paymentId = body?.data?.id || body?.id || body?.gateway_id;
    if (!paymentId) return null;

    const item = mockDb.get(String(paymentId));
    const status: PaymentStatus = body?.status || (item ? item.status : 'pago');

    return {
      event_id: `evt_mock_${Date.now()}`,
      gateway: this.nome,
      gateway_pagamento_id: String(paymentId),
      status,
      detalhes: { simulado: true },
      raw: body,
    };
  }

  // Método utilitário para forçar aprovação em ambiente de testes/demonstração
  simularAprovacao(gateway_id: string): boolean {
    const item = mockDb.get(gateway_id);
    if (item) {
      item.status = 'pago';
      mockDb.set(gateway_id, item);
      return true;
    }
    return false;
  }
}
