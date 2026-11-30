export type PaymentStatus = 'pendente' | 'pago' | 'falhou' | 'cancelado' | 'reembolsado';
export type PaymentMethod = 'pix' | 'cartao';
export type PaymentOrigin = 'cobranca' | 'conta_receber' | 'produto' | 'venda_produto' | 'avulso';

export interface IPayerInfo {
  nome: string;
  email: string;
  cpf_cnpj?: string;
  telefone?: string;
  contato_id?: string;
}

export interface ICreatePaymentPixDTO {
  usuario_id: string;
  valor: number;
  descricao: string;
  origem_tipo: PaymentOrigin;
  origem_id?: string;
  pagador: IPayerInfo;
}

export interface ICreatePaymentCardDTO {
  usuario_id: string;
  valor: number;
  descricao: string;
  origem_tipo: PaymentOrigin;
  origem_id?: string;
  token_cartao: string;
  parcelas?: number;
  pagador: IPayerInfo;
}

export interface IPaymentResponse {
  id: string;
  gateway: string;
  gateway_id: string;
  status: PaymentStatus;
  valor: number;
  metodo: PaymentMethod;
  qr_code?: string;
  qr_code_base64?: string;
  copia_cola?: string;
  ticket_url?: string;
  mensagem?: string;
  criado_em?: Date;
}

export interface IWebhookProcessedResult {
  event_id: string;
  gateway: string;
  gateway_pagamento_id: string;
  status: PaymentStatus;
  detalhes?: Record<string, unknown>;
  raw: unknown;
}

export interface IPaymentGateway {
  readonly nome: string;
  criarPix(dto: ICreatePaymentPixDTO): Promise<IPaymentResponse>;
  criarCartao(dto: ICreatePaymentCardDTO): Promise<IPaymentResponse>;
  consultarPagamento(gateway_id: string): Promise<IPaymentResponse>;
  validarAssinaturaWebhook(headers: Record<string, string | string[] | undefined>, rawBody: string | Buffer): boolean;
  processarWebhookPayload(body: any, headers?: Record<string, any>): Promise<IWebhookProcessedResult | null>;
}
