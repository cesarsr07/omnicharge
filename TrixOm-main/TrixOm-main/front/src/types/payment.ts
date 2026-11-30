export type PaymentStatus = 'pendente' | 'pago' | 'falhou' | 'cancelado' | 'reembolsado';

export interface IPaymentResponse {
  id: string;
  gateway: string;
  gateway_id: string;
  status: PaymentStatus;
  valor: number;
  metodo: 'pix' | 'cartao';
  copia_cola?: string;
  qr_code_base64?: string;
  ticket_url?: string;
  mensagem?: string;
  criado_em?: string;
}

export interface ICreatePixRequest {
  usuario_id: string;
  valor: number;
  descricao?: string;
  origem_tipo?: 'cobranca' | 'conta_receber' | 'produto' | 'venda_produto' | 'avulso';
  origem_id?: string;
  pagador: {
    nome: string;
    email: string;
    cpf_cnpj?: string;
    telefone?: string;
  };
}
