import { PaymentService } from './paymentService';
import { Payment } from '../models/Payment';
import { WebhookLog } from '../models/WebhookLog';
import { BillReceivable } from '../models/BillReceivable';
import { billReceivableService } from './billReceivableService';
import { notificationService } from './notificationService';
import { GatewayFactory } from './gateways/gatewayFactory';
import { MockGateway } from './gateways/mockGateway';
import { setupPaymentSubscribers } from '../events/subscribers/paymentSubscribers';
import { eventBus } from '../events/eventBus';

jest.mock('../models/Payment');
jest.mock('../models/WebhookLog');
jest.mock('../models/BillReceivable');
jest.mock('./billReceivableService');
jest.mock('./notificationService');
jest.mock('../logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

describe('PaymentService & Arquitetura de Eventos', () => {
  let service: PaymentService;
  const mockGateway = new MockGateway();

  beforeAll(() => {
    setupPaymentSubscribers();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    GatewayFactory.setGateway(mockGateway);
    service = new PaymentService();
  });

  describe('criarPix', () => {
    it('deve gerar uma cobrança Pix com sucesso', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      (Payment as unknown as jest.Mock).mockImplementation((data) => ({
        ...data,
        _id: 'payment_123',
        criado_em: new Date(),
        save: mockSave,
      }));

      const dto = {
        usuario_id: '507f1f77bcf86cd799439011',
        valor: 150.0,
        descricao: 'Teste Pix',
        origem_tipo: 'cobranca' as const,
        origem_id: '507f1f77bcf86cd799439022',
        pagador: {
          nome: 'Carlos Souza',
          email: 'carlos@teste.com',
          cpf_cnpj: '12345678901',
        },
      };

      (BillReceivable.findById as jest.Mock).mockResolvedValue({
        _id: dto.origem_id,
        nome_devedor: 'Carlos Souza',
        email: 'carlos@teste.com',
      });
      (BillReceivable.findByIdAndUpdate as jest.Mock).mockResolvedValue(true);

      const res = await service.criarPix(dto);

      expect(res).toBeDefined();
      expect(res.metodo).toBe('pix');
      expect(res.valor).toBe(150.0);
      expect(res.copia_cola).toContain('BR.GOV.BCB.PIX');
      expect(mockSave).toHaveBeenCalled();
      expect(BillReceivable.findByIdAndUpdate).toHaveBeenCalledWith(
        dto.origem_id,
        expect.objectContaining({
          $set: expect.objectContaining({
            codigo_pagamento: expect.stringContaining('BR.GOV.BCB.PIX'),
          }),
        })
      );
    });

    it('deve rejeitar pagamento com valor zero ou negativo', async () => {
      await expect(
        service.criarPix({
          usuario_id: 'user_1',
          valor: 0,
          descricao: 'Invalido',
          origem_tipo: 'avulso',
          pagador: { nome: 'A', email: 'a@a.com' },
        })
      ).rejects.toThrow('O valor do pagamento deve ser superior a zero');
    });
  });

  describe('processarWebhook & Idempotência Atômica', () => {
    it('deve processar webhook, atualizar status atomicamente e emitir evento que aciona subscribers', async () => {
      const mockPaymentDoc = {
        _id: 'pay_123',
        gateway: 'mock',
        gateway_id: 'gw_123',
        status: 'pendente',
        origem_tipo: 'cobranca',
        origem_id: 'bill_999',
        usuario_id: '507f1f77bcf86cd799439011',
        valor: 100,
        pagador: { nome: 'Ana', email: 'ana@teste.com' },
        metodo: 'pix',
        save: jest.fn().mockResolvedValue(true),
      };

      const mockUpdatedPaymentDoc = {
        ...mockPaymentDoc,
        status: 'pago',
        pago_em: new Date(),
      };

      (WebhookLog.findOne as jest.Mock).mockResolvedValue(null);
      (WebhookLog.prototype.save as jest.Mock) = jest.fn().mockResolvedValue(true);
      (Payment.findOne as jest.Mock).mockResolvedValue(mockPaymentDoc);
      (Payment.findOneAndUpdate as jest.Mock).mockResolvedValue(mockUpdatedPaymentDoc);
      (BillReceivable.findById as jest.Mock).mockResolvedValue({
        _id: 'bill_999',
        status: 'pendente',
      });

      const spyPublish = jest.spyOn(eventBus, 'publish');

      const res = await service.processarWebhook(
        'mock',
        {},
        'raw_body_mock',
        { id: 'gw_123', status: 'pago' }
      );

      expect(res.status).toBe('sucesso');
      expect(Payment.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'pay_123', status: { $ne: 'pago' } },
        expect.objectContaining({
          $set: expect.objectContaining({ status: 'pago' }),
        }),
        { new: true }
      );

      expect(spyPublish).toHaveBeenCalledWith(
        'payment.approved',
        expect.objectContaining({
          pagamento_id: 'pay_123',
          origem_id: 'bill_999',
          origem_tipo: 'cobranca',
        })
      );

      // Aguarda processamento dos subscribers assíncronos
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(billReceivableService.marcarComoRecebido).toHaveBeenCalledWith(
        'bill_999',
        '507f1f77bcf86cd799439011'
      );
      expect(notificationService.criar).toHaveBeenCalled();
    });

    it('deve descartar eventos repetidos garantindo idempotência', async () => {
      (WebhookLog.findOne as jest.Mock).mockResolvedValue({
        event_id: 'evt_dup_1',
        status: 'processado',
      });

      const res = await service.processarWebhook(
        'mock',
        {},
        'raw',
        { id: 'gw_123', status: 'pago' }
      );

      expect(res.status).toBe('duplicado');
      expect(res.mensagem).toContain('já processado anteriormente');
      expect(Payment.findOne).not.toHaveBeenCalled();
    });

    it('deve capturar colisão de índice único (código 11000) e retornar duplicado com segurança', async () => {
      (WebhookLog.findOne as jest.Mock).mockResolvedValue(null);
      const duplicateError: any = new Error('E11000 duplicate key');
      duplicateError.code = 11000;
      (WebhookLog.prototype.save as jest.Mock) = jest.fn().mockRejectedValue(duplicateError);

      const res = await service.processarWebhook(
        'mock',
        {},
        'raw',
        { id: 'gw_123', status: 'pago' }
      );

      expect(res.status).toBe('duplicado');
      expect(res.mensagem).toContain('já processado anteriormente');
      expect(Payment.findOne).not.toHaveBeenCalled();
    });
  });
});
