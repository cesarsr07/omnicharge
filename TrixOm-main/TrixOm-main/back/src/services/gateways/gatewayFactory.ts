import { IPaymentGateway } from '../../types/payment.types';
import { MercadoPagoGateway } from './mercadopagoGateway';
import { MockGateway } from './mockGateway';
import { logger } from '../../logger';

export class GatewayFactory {
  private static instance: IPaymentGateway;
  public static mockGateway = new MockGateway();

  public static getGateway(): IPaymentGateway {
    if (this.instance) {
      return this.instance;
    }

    const driver = process.env.PAYMENT_GATEWAY_DRIVER?.toLowerCase();
    const hasMpToken = Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN);

    if (driver === 'mock' || (!hasMpToken && driver !== 'mercadopago')) {
      logger.info('[GatewayFactory] Usando MockGateway para testes e desenvolvimento.');
      this.instance = this.mockGateway;
    } else {
      logger.info('[GatewayFactory] Usando MercadoPagoGateway.');
      this.instance = new MercadoPagoGateway();
    }

    return this.instance;
  }

  // Permite trocar o driver em tempo de execução para testes se necessário
  public static setGateway(gateway: IPaymentGateway): void {
    this.instance = gateway;
  }
}
