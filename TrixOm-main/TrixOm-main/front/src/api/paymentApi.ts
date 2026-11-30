import { fetchApi } from './apiClient';
import { ICreatePixRequest, IPaymentResponse } from '../types/payment';

export const paymentApi = {
  async gerarPix(dados: ICreatePixRequest): Promise<IPaymentResponse> {
    return fetchApi<IPaymentResponse>('/pagamentos/pix', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  async buscarPorId(id: string): Promise<IPaymentResponse> {
    return fetchApi<IPaymentResponse>(`/pagamentos/${id}`);
  },

  async buscarPorOrigem(tipo: string, id: string): Promise<IPaymentResponse[]> {
    return fetchApi<IPaymentResponse[]>(`/pagamentos/origem/${tipo}/${id}`);
  },

  async simularAprovacao(id: string): Promise<{ mensagem: string; pagamento: IPaymentResponse }> {
    return fetchApi<{ mensagem: string; pagamento: IPaymentResponse }>(
      `/pagamentos/${id}/simular-aprovacao`,
      {
        method: 'POST',
      }
    );
  },
};
