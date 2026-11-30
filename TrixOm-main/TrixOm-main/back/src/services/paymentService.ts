import { Types } from 'mongoose';
import { Payment, IPaymentDocument } from '../models/Payment';
import { WebhookLog } from '../models/WebhookLog';
import { BillReceivable } from '../models/BillReceivable';
import { Contact } from '../models/Contact';
import { GatewayFactory } from './gateways/gatewayFactory';
import { eventBus } from '../events/eventBus';
import {
  ICreatePaymentCardDTO,
  ICreatePaymentPixDTO,
  IPaymentResponse,
  PaymentStatus,
} from '../types/payment.types';
import { logger } from '../logger';

export class PaymentService {
  async criarPix(dto: ICreatePaymentPixDTO): Promise<IPaymentResponse> {
    if (!dto.valor || dto.valor <= 0) {
      throw new Error('O valor do pagamento deve ser superior a zero.');
    }
    if (!dto.usuario_id) {
      throw new Error('usuario_id é obrigatório.');
    }
    if (!dto.pagador?.email) {
      throw new Error('E-mail do pagador é obrigatório.');
    }

    const gateway = GatewayFactory.getGateway();
    logger.info(`[PaymentService] Iniciando geração de Pix via ${gateway.nome} para usuario ${dto.usuario_id}`);

    // Se a cobrança de origem existir, sincroniza dados cadastrais
    if ((dto.origem_tipo === 'cobranca' || dto.origem_tipo === 'conta_receber') && dto.origem_id) {
      const conta = await BillReceivable.findById(dto.origem_id);
      if (conta) {
        if (!dto.descricao) dto.descricao = conta.descricao || conta.apelido;
        if (!dto.pagador.nome) dto.pagador.nome = conta.nome_devedor;
        if (!dto.pagador.email && conta.email) dto.pagador.email = conta.email;
        if (!dto.pagador.telefone && conta.contato) dto.pagador.telefone = conta.contato;

        // Se a conta possuir contato_id vinculado, busca telefone e e-mail atualizados
        if (conta.contato_id) {
          const contato = await Contact.findById(conta.contato_id);
          if (contato) {
            if (contato.email) dto.pagador.email = contato.email;
            if (contato.telefone) dto.pagador.telefone = contato.telefone;
          }
        }
      }
    }

    const gatewayRes = await gateway.criarPix(dto);

    // Salva a transação de pagamento no banco de dados
    const payment = new Payment({
      usuario_id: new Types.ObjectId(dto.usuario_id),
      gateway: gateway.nome,
      gateway_id: gatewayRes.gateway_id,
      origem_tipo: dto.origem_tipo,
      origem_id: dto.origem_id || '',
      metodo: 'pix',
      status: gatewayRes.status,
      valor: dto.valor,
      descricao: dto.descricao,
      pagador: dto.pagador,
      qr_code: gatewayRes.qr_code,
      qr_code_base64: gatewayRes.qr_code_base64,
      chave_pix_copia_cola: gatewayRes.copia_cola,
      ticket_url: gatewayRes.ticket_url,
    });

    await payment.save();

    // Se associado a uma conta a receber, salva o código no registro
    if ((dto.origem_tipo === 'cobranca' || dto.origem_tipo === 'conta_receber') && dto.origem_id) {
      await BillReceivable.findByIdAndUpdate(dto.origem_id, {
        $set: {
          codigo_pagamento: gatewayRes.copia_cola,
          qr_code_url: gatewayRes.ticket_url || gatewayRes.copia_cola,
        },
      });
    }

    return {
      id: payment._id.toString(),
      gateway: payment.gateway,
      gateway_id: payment.gateway_id,
      status: payment.status,
      valor: payment.valor,
      metodo: payment.metodo,
      copia_cola: payment.chave_pix_copia_cola,
      qr_code_base64: payment.qr_code_base64,
      ticket_url: payment.ticket_url,
      mensagem: gatewayRes.mensagem,
      criado_em: payment.criado_em,
    };
  }

  async criarCartao(dto: ICreatePaymentCardDTO): Promise<IPaymentResponse> {
    if (!dto.valor || dto.valor <= 0) {
      throw new Error('O valor do pagamento deve ser superior a zero.');
    }
    if (!dto.token_cartao) {
      throw new Error('Token do cartão de crédito é obrigatório.');
    }

    const gateway = GatewayFactory.getGateway();
    logger.info(`[PaymentService] Processando cartão via ${gateway.nome} para usuario ${dto.usuario_id}`);

    const gatewayRes = await gateway.criarCartao(dto);

    const payment = new Payment({
      usuario_id: new Types.ObjectId(dto.usuario_id),
      gateway: gateway.nome,
      gateway_id: gatewayRes.gateway_id,
      origem_tipo: dto.origem_tipo,
      origem_id: dto.origem_id || '',
      metodo: 'cartao',
      status: gatewayRes.status,
      valor: dto.valor,
      descricao: dto.descricao,
      pagador: dto.pagador,
      pago_em: gatewayRes.status === 'pago' ? new Date() : null,
    });

    await payment.save();

    // Se já foi aprovado na hora, dispara a liquidação atômica e eventos
    if (payment.status === 'pago') {
      await this.processarAprovacao(payment);
    }

    return {
      id: payment._id.toString(),
      gateway: payment.gateway,
      gateway_id: payment.gateway_id,
      status: payment.status,
      valor: payment.valor,
      metodo: payment.metodo,
      mensagem: gatewayRes.mensagem,
      criado_em: payment.criado_em,
    };
  }

  async buscarPorId(id: string): Promise<IPaymentDocument | null> {
    return Payment.findById(id);
  }

  async buscarPorOrigem(origem_tipo: string, origem_id: string): Promise<IPaymentDocument[]> {
    return Payment.find({ origem_tipo, origem_id }).sort({ criado_em: -1 });
  }

  async processarWebhook(
    gatewayNome: string,
    headers: Record<string, any>,
    rawBody: string | Buffer,
    body: any
  ): Promise<{ status: string; mensagem: string }> {
    const gateway = GatewayFactory.getGateway();

    // 1. Validação de assinatura criptográfica
    const assinaturaValida = gateway.validarAssinaturaWebhook(headers, rawBody);
    if (!assinaturaValida) {
      logger.warn(`[PaymentWebhook] Assinatura inválida recebida para ${gatewayNome}`);
      throw new Error('Assinatura do webhook inválida.');
    }

    // 2. Extração do payload do evento
    const evento = await gateway.processarWebhookPayload(body, headers);
    if (!evento) {
      return { status: 'ignorado', mensagem: 'Evento não relevante ou formato não reconhecido.' };
    }

    // 3. Verificação de idempotência (com proteção atômica contra race conditions)
    const logExistente = await WebhookLog.findOne({
      gateway: evento.gateway,
      event_id: evento.event_id,
    });

    if (logExistente && logExistente.status === 'processado') {
      logger.info(`[PaymentWebhook] Evento duplicado ignorado (idempotência): ${evento.event_id}`);
      return { status: 'duplicado', mensagem: 'Evento já processado anteriormente.' };
    }

    try {
      const webhookLog = new WebhookLog({
        event_id: evento.event_id,
        gateway: evento.gateway,
        tipo_evento: (body?.action || body?.type || 'payment') as string,
        payload: body,
        status: 'processado',
      });
      await webhookLog.save();
    } catch (err: any) {
      if (err.code === 11000) {
        logger.info(`[PaymentWebhook] Colisão única interceptada: evento ${evento.event_id} já registrado.`);
        return { status: 'duplicado', mensagem: 'Evento já processado anteriormente.' };
      }
      throw err;
    }

    // 4. Busca o pagamento
    const payment = await Payment.findOne({
      gateway: evento.gateway,
      gateway_id: evento.gateway_pagamento_id,
    });

    if (!payment) {
      logger.warn(`[PaymentWebhook] Pagamento não localizado para gateway_id: ${evento.gateway_pagamento_id}`);
      return { status: 'aviso', mensagem: 'Pagamento não localizado no banco local.' };
    }

    // 5. Se o novo status for pago, executa a liquidação atômica e emite evento
    if (evento.status === 'pago') {
      await this.processarAprovacao(payment);
    } else if (payment.status !== evento.status) {
      payment.status = evento.status;
      await payment.save();
    }

    return { status: 'sucesso', mensagem: `Pagamento atualizado para ${evento.status}` };
  }

  /**
   * Executa a transição atômica de status para 'pago' (Check-and-Set)
   * e publica o evento de domínio 'payment.approved'.
   */
  async processarAprovacao(paymentDoc: IPaymentDocument): Promise<IPaymentDocument | null> {
    // Atomic Check-and-Set: Garante que apenas 1 thread/worker execute a aprovação
    const payment = await Payment.findOneAndUpdate(
      {
        _id: paymentDoc._id,
        status: { $ne: 'pago' },
      },
      {
        $set: {
          status: 'pago',
          pago_em: new Date(),
        },
      },
      { new: true }
    );

    if (!payment) {
      logger.info(`[PaymentService] Pagamento ${paymentDoc._id} já aprovado previamente. Ignorando reprocessamento.`);
      return paymentDoc;
    }

    logger.info(`[PaymentService] Pagamento ${payment._id} aprovado atomicamente. Publicando evento de domínio...`);

    // Publica o evento desacoplado para todos os subscribers ouvintes
    await eventBus.publish('payment.approved', {
      pagamento_id: payment._id.toString(),
      usuario_id: payment.usuario_id.toString(),
      origem_tipo: payment.origem_tipo as any,
      origem_id: payment.origem_id,
      valor: payment.valor,
      metodo: payment.metodo,
      descricao: payment.descricao,
      pagador: payment.pagador,
      metadata: payment.metadata,
      pago_em: payment.pago_em || new Date(),
    });

    return payment;
  }

  // Utilitário para testes e sandbox
  async simularAprovacao(paymentId: string): Promise<IPaymentDocument | null> {
    const payment = await Payment.findById(paymentId);
    if (!payment) return null;

    return this.processarAprovacao(payment);
  }
}

export const paymentService = new PaymentService();
