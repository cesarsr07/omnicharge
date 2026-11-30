import { Request, Response } from 'express';
import { paymentService } from '../services/paymentService';
import { logger } from '../logger';

export class PaymentWebhookController {
  async receberMercadoPago(req: Request, res: Response): Promise<Response> {
    try {
      const rawBody = (req as any).rawBody || JSON.stringify(req.body);
      const resultado = await paymentService.processarWebhook('mercadopago', req.headers, rawBody, req.body);

      return res.status(200).json(resultado);
    } catch (err: any) {
      logger.error(`[PaymentWebhookController] Erro no webhook Mercado Pago: ${err.message}`);
      if (err.message.includes('Assinatura')) {
        return res.status(401).json({ erro: err.message });
      }
      // Gateways esperam 200/500
      return res.status(500).json({ erro: 'Falha no processamento do webhook.' });
    }
  }

  async receberGenerico(req: Request, res: Response): Promise<Response> {
    try {
      const { gateway } = req.params;
      const rawBody = (req as any).rawBody || JSON.stringify(req.body);
      const resultado = await paymentService.processarWebhook(gateway, req.headers, rawBody, req.body);

      return res.status(200).json(resultado);
    } catch (err: any) {
      logger.error(`[PaymentWebhookController] Erro no webhook genérico: ${err.message}`);
      return res.status(500).json({ erro: 'Falha no processamento do webhook.' });
    }
  }
}

export const paymentWebhookController = new PaymentWebhookController();
