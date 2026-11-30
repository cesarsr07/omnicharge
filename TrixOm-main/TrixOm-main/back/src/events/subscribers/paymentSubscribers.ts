import { eventBus, IPaymentApprovedPayload } from '../eventBus';
import { billReceivableService } from '../../services/billReceivableService';
import { productService } from '../../services/productService';
import { financialExtractService } from '../../services/financialExtractService';
import { notificationService } from '../../services/notificationService';
import { logger } from '../../logger';

let subscribersInitialized = false;

export function setupPaymentSubscribers(): void {
  if (subscribersInitialized) {
    return;
  }
  subscribersInitialized = true;

  logger.info('[Subscribers] Registrando ouvintes de eventos de domínio de pagamento...');

  // 1. Ouvinte: Liquidação de Conta a Receber
  eventBus.subscribe('payment.approved', async (payload: IPaymentApprovedPayload) => {
    const isCobranca = payload.origem_tipo === 'cobranca' || payload.origem_tipo === 'conta_receber';
    if (isCobranca && payload.origem_id) {
      logger.info(`[Subscriber:BillReceivable] Liquidando conta a receber ${payload.origem_id}`);
      await billReceivableService.marcarComoRecebido(payload.origem_id, payload.usuario_id);
    }
  });

  // 2. Ouvinte: Baixa de Estoque e Registro Financeiro para Produtos
  eventBus.subscribe('payment.approved', async (payload: IPaymentApprovedPayload) => {
    const isProduto = payload.origem_tipo === 'produto' || payload.origem_tipo === 'venda_produto';
    if (isProduto && payload.origem_id) {
      logger.info(`[Subscriber:Stock] Efetuando saída de estoque do produto ${payload.origem_id}`);
      const quantidade = (payload.metadata?.quantidade as number) || 1;
      
      await productService.vender(
        payload.origem_id,
        payload.usuario_id,
        quantidade,
        payload.usuario_id
      );

      await financialExtractService.registrar({
        usuario_id: payload.usuario_id,
        tipo: 'Entrada',
        categoria: 'Venda de Produto',
        titulo: payload.descricao || 'Venda de Produto',
        descricao: `Venda aprovada via ${payload.metodo.toUpperCase()}`,
        valor: payload.valor,
        data_vencimento: payload.pago_em,
        data_pagamento: payload.pago_em,
        status: 'Pago',
        origem_tipo: 'venda_produto',
        origem_id: payload.origem_id,
        nome_contato: payload.pagador.nome,
      });
    }
  });

  // 3. Ouvinte: Notificação ao Usuário / Comprovante
  eventBus.subscribe('payment.approved', async (payload: IPaymentApprovedPayload) => {
    logger.info(`[Subscriber:Notification] Gerando notificação de pagamento para ${payload.pagador.email}`);
    const isCobranca = payload.origem_tipo === 'cobranca' || payload.origem_tipo === 'conta_receber';
    
    await notificationService.criar({
      conta_receber_id: isCobranca && payload.origem_id ? payload.origem_id : undefined,
      destinatario: payload.pagador.email || 'financeiro@omnicharge.com',
      mensagem: `Pagamento de R$ ${payload.valor.toFixed(2)} recebido com sucesso via ${payload.metodo.toUpperCase()}!`,
      tipo: 'Comprovante',
    });
  });
}
