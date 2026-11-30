import { fetchApi } from './apiClient';
import {
  Asset,
  ICreateAssetInput,
  IUpdateAssetInput,
  IAllocateAssetInput,
  IAssetMetrics,
} from '../types/asset';

export const assetApi = {
  async listar(
    usuario_id: string,
    filtro: { status?: string; categoria?: string; busca?: string } = {}
  ): Promise<Asset[]> {
    const params = new URLSearchParams({ usuario_id });
    if (filtro.status) params.append('status', filtro.status);
    if (filtro.categoria) params.append('categoria', filtro.categoria);
    if (filtro.busca) params.append('busca', filtro.busca);

    return fetchApi<Asset[]>(`/ativos?${params.toString()}`);
  },

  async obterMetricas(usuario_id: string): Promise<IAssetMetrics> {
    return fetchApi<IAssetMetrics>(`/ativos/metricas?usuario_id=${usuario_id}`);
  },

  async buscarPorId(id: string, usuario_id: string): Promise<Asset> {
    return fetchApi<Asset>(`/ativos/${id}?usuario_id=${usuario_id}`);
  },

  async criar(dados: ICreateAssetInput): Promise<Asset> {
    return fetchApi<Asset>('/ativos', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  async editar(id: string, dados: IUpdateAssetInput & { usuario_id: string }): Promise<Asset> {
    return fetchApi<Asset>(`/ativos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(dados),
    });
  },

  async excluir(id: string, usuario_id: string): Promise<{ id: string }> {
    return fetchApi<{ id: string }>(`/ativos/${id}?usuario_id=${usuario_id}`, {
      method: 'DELETE',
    });
  },

  async alocar(id: string, dados: IAllocateAssetInput): Promise<Asset> {
    return fetchApi<Asset>(`/ativos/${id}/alocar`, {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  async devolver(
    id: string,
    usuario_id: string,
    localizacao?: string,
    observacao?: string
  ): Promise<Asset> {
    return fetchApi<Asset>(`/ativos/${id}/devolver`, {
      method: 'POST',
      body: JSON.stringify({ usuario_id, localizacao, observacao }),
    });
  },

  async enviarManutencao(
    id: string,
    usuario_id: string,
    motivo: string,
    prestador?: string
  ): Promise<Asset> {
    return fetchApi<Asset>(`/ativos/${id}/manutencao`, {
      method: 'POST',
      body: JSON.stringify({ usuario_id, motivo, prestador }),
    });
  },
};
