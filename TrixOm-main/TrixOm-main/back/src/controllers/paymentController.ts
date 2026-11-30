import { Request, Response } from 'express';
import { paymentService } from '../services/paymentService';
import { logger } from '../logger';

export class PaymentController {
  async criarPix(req: Request, res: Response): Promise<Response> {
    try {
      const { usuario_id, valor, descricao, origem_tipo, origem_id, pagador } = req.body;

      if (!valor || valor <= 0) {
        return res.status(400).json({ erro: 'O valor deve ser maior que zero.' });
      }

      if (!usuario_id) {
        return res.status(400).json({ erro: 'O campo usuario_id é obrigatório.' });
      }

      const resultado = await paymentService.criarPix({
        usuario_id,
        valor: Number(valor),
        descricao: descricao || 'Cobrança via Pix',
        origem_tipo: origem_tipo || 'cobranca',
        origem_id,
        pagador: pagador || {
          nome: 'Cliente',
          email: 'cliente@exemplo.com',
        },
      });

      return res.status(201).json(resultado);
    } catch (err: any) {
      logger.error(`[PaymentController] Erro ao gerar Pix: ${err.message}`);
      return res.status(500).json({
        erro: 'Não foi possível gerar a cobrança Pix.',
        detalhes: err.message,
      });
    }
  }

  async criarCartao(req: Request, res: Response): Promise<Response> {
    try {
      const { usuario_id, valor, descricao, origem_tipo, origem_id, token_cartao, parcelas, pagador } = req.body;

      if (!valor || valor <= 0) {
        return res.status(400).json({ erro: 'O valor deve ser maior que zero.' });
      }
      if (!token_cartao) {
        return res.status(400).json({ erro: 'Token do cartão de crédito não fornecido.' });
      }

      const resultado = await paymentService.criarCartao({
        usuario_id,
        valor: Number(valor),
        descricao: descricao || 'Pagamento via Cartão',
        origem_tipo: origem_tipo || 'cobranca',
        origem_id,
        token_cartao,
        parcelas: Number(parcelas) || 1,
        pagador: pagador || {
          nome: 'Cliente',
          email: 'cliente@exemplo.com',
        },
      });

      return res.status(201).json(resultado);
    } catch (err: any) {
      logger.error(`[PaymentController] Erro ao pagar com cartão: ${err.message}`);
      return res.status(500).json({
        erro: 'Falha no processamento do cartão de crédito.',
        detalhes: err.message,
      });
    }
  }

  async buscarPorId(req: Request, res: Response): Promise<Response> {
    try {
      const { id } = req.params;
      const pagamento = await paymentService.buscarPorId(id);

      if (!pagamento) {
        return res.status(404).json({ erro: 'Pagamento não encontrado.' });
      }

      return res.status(200).json(pagamento);
    } catch (err: any) {
      logger.error(`[PaymentController] Erro ao buscar pagamento ${req.params.id}: ${err.message}`);
      return res.status(500).json({ erro: 'Erro interno ao consultar pagamento.' });
    }
  }

  async buscarPorOrigem(req: Request, res: Response): Promise<Response> {
    try {
      const { tipo, id } = req.params;
      const pagamentos = await paymentService.buscarPorOrigem(tipo, id);
      return res.status(200).json(pagamentos);
    } catch (err: any) {
      logger.error(`[PaymentController] Erro ao buscar pagamentos por origem: ${err.message}`);
      return res.status(500).json({ erro: 'Erro interno ao consultar pagamentos.' });
    }
  }

  // Rota para simular aprovação rápida em ambiente de desenvolvimento/teste
  async simularAprovacao(req: Request, res: Response): Promise<Response> {
    try {
      const { id } = req.params;
      const atualizado = await paymentService.simularAprovacao(id);

      if (!atualizado) {
        return res.status(404).json({ erro: 'Pagamento não encontrado para simulação.' });
      }

      return res.status(200).json({
        mensagem: 'Pagamento aprovado com sucesso via simulação sandbox!',
        pagamento: atualizado,
      });
    } catch (err: any) {
      logger.error(`[PaymentController] Erro na simulação de aprovação: ${err.message}`);
      return res.status(500).json({ erro: 'Falha ao simular aprovação.' });
    }
  }
}

export const paymentController = new PaymentController();
