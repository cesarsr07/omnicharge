import { Asset } from '../models/Asset';
import { Contact } from '../models/Contact';
import {
  IAsset,
  ICreateAssetDTO,
  IUpdateAssetDTO,
  IAllocateAssetDTO,
  IAssetMetrics,
} from '../types/asset.types';
import { logger } from '../logger';

export class AssetService {
  async criar(dados: ICreateAssetDTO): Promise<IAsset> {
    if (!dados.codigo_patrimonio) {
      throw new Error('Código do patrimônio é obrigatório.');
    }
    if (!dados.nome) {
      throw new Error('Nome do ativo é obrigatório.');
    }

<<<<<<< Updated upstream
=======
    // Verifica unicidade do código patrimonial para o usuário
>>>>>>> Stashed changes
    const existente = await Asset.findOne({
      usuario_id: dados.usuario_id,
      codigo_patrimonio: dados.codigo_patrimonio.trim(),
    });

    if (existente) {
      throw new Error(`Já existe um ativo cadastrado com o código ${dados.codigo_patrimonio}.`);
    }

<<<<<<< Updated upstream
=======
    // Se houver contato_id, busca os dados do contato
>>>>>>> Stashed changes
    if (dados.responsavel_contato_id) {
      const contato = await Contact.findById(dados.responsavel_contato_id);
      if (contato && !dados.responsavel_nome) {
        dados.responsavel_nome = contato.nome;
      }
    }

    const ativo = new Asset({
      ...dados,
      codigo_patrimonio: dados.codigo_patrimonio.trim(),
      status: dados.status || (dados.responsavel_nome ? 'em_uso' : 'disponivel'),
      historico: [
        {
          data: new Date(),
          tipo: 'aquisicao',
          responsavel: dados.responsavel_nome || 'Almoxarifado Central',
          departamento: dados.departamento || 'Patrimônio',
          localizacao: dados.localizacao || 'Estoque Central',
          observacao: dados.observacoes || 'Cadastro inicial e tombamento do ativo',
        },
      ],
    });

    logger.info(`[AssetService] Criando ativo ${ativo.codigo_patrimonio} - ${ativo.nome} (R$ ${ativo.valor_aquisicao})`);
    return ativo.save();
  }

  async listar(
    usuario_id: string,
    filtro: { status?: string; categoria?: string; busca?: string } = {}
  ): Promise<IAsset[]> {
    const query: Record<string, unknown> = { usuario_id };

    if (filtro.status && filtro.status !== 'todos') {
      if (filtro.status === 'alocado') {
        query.status = { $in: ['em_uso', 'emprestado'] };
      } else {
        query.status = filtro.status;
      }
    }

    if (filtro.categoria && filtro.categoria !== 'todas') {
      query.categoria = { $regex: `^${filtro.categoria.trim()}$`, $options: 'i' };
    }

    if (filtro.busca) {
      const regex = { $regex: filtro.busca.trim(), $options: 'i' };
      query.$or = [
        { nome: regex },
        { codigo_patrimonio: regex },
        { responsavel_nome: regex },
        { numero_serie: regex },
        { departamento: regex },
      ];
    }

    return Asset.find(query).sort({ codigo_patrimonio: 1 });
  }

  async buscarPorId(id: string, usuario_id: string): Promise<IAsset | null> {
    return Asset.findOne({ _id: id, usuario_id });
  }

  async editar(id: string, usuario_id: string, dados: IUpdateAssetDTO): Promise<IAsset | null> {
    return Asset.findOneAndUpdate(
      { _id: id, usuario_id },
      { $set: dados },
      { new: true, runValidators: true }
    );
  }

  async excluir(id: string, usuario_id: string): Promise<{ id: string } | null> {
    const deletado = await Asset.findOneAndDelete({ _id: id, usuario_id });
    if (!deletado) return null;
    return { id };
  }

  async alocar(id: string, usuario_id: string, dados: IAllocateAssetDTO): Promise<IAsset> {
    const ativo = await Asset.findOne({ _id: id, usuario_id });
    if (!ativo) {
      throw new Error('Ativo não encontrado.');
    }

    if (ativo.status === 'baixado') {
      throw new Error('Não é possível alocar um ativo que já foi baixado/alienado.');
    }

    if (ativo.status === 'manutencao') {
      throw new Error('O ativo está em manutenção e não pode ser alocado no momento.');
    }

    let nomeResponsavel = dados.responsavel_nome;
    if (dados.responsavel_contato_id) {
      const contato = await Contact.findById(dados.responsavel_contato_id);
      if (contato) nomeResponsavel = contato.nome;
    }

    ativo.status = 'em_uso';
    ativo.responsavel_nome = nomeResponsavel;
    ativo.responsavel_contato_id = dados.responsavel_contato_id ? (dados.responsavel_contato_id as any) : null;
    ativo.departamento = dados.departamento || ativo.departamento;
    if (dados.localizacao) ativo.localizacao = dados.localizacao;
    if (dados.data_devolucao_prevista) {
      ativo.data_devolucao_prevista = new Date(dados.data_devolucao_prevista);
    }

    ativo.historico.push({
      data: new Date(),
      tipo: 'alocacao',
      responsavel: nomeResponsavel,
      departamento: dados.departamento || ativo.departamento,
      localizacao: dados.localizacao || ativo.localizacao,
      observacao: dados.observacao || 'Ativo alocado/transferido de custódia',
    });

    logger.info(`[AssetService] Ativo ${ativo.codigo_patrimonio} alocado para ${nomeResponsavel}`);
    return ativo.save();
  }

  async devolver(id: string, usuario_id: string, localizacao?: string, observacao?: string): Promise<IAsset> {
    const ativo = await Asset.findOne({ _id: id, usuario_id });
    if (!ativo) {
      throw new Error('Ativo não encontrado.');
    }

    const responsavelAnterior = ativo.responsavel_nome || 'Custodiante';

    ativo.status = 'disponivel';
    ativo.responsavel_nome = '';
    ativo.responsavel_contato_id = null;
    ativo.data_devolucao_prevista = null;
    if (localizacao) ativo.localizacao = localizacao;

    ativo.historico.push({
      data: new Date(),
      tipo: 'devolucao',
      responsavel: 'Estoque Central',
      localizacao: localizacao || ativo.localizacao,
      observacao: observacao || `Devolvido por ${responsavelAnterior}`,
    });

    logger.info(`[AssetService] Ativo ${ativo.codigo_patrimonio} devolvido ao estoque`);
    return ativo.save();
  }

  async enviarManutencao(
    id: string,
    usuario_id: string,
    motivo: string,
    prestador: string = 'Assistência Técnica'
  ): Promise<IAsset> {
    const ativo = await Asset.findOne({ _id: id, usuario_id });
    if (!ativo) {
      throw new Error('Ativo não encontrado.');
    }

    ativo.status = 'manutencao';

    ativo.historico.push({
      data: new Date(),
      tipo: 'manutencao',
      responsavel: prestador,
      observacao: motivo || 'Encaminhado para manutenção corretiva/preventiva',
    });

    logger.info(`[AssetService] Ativo ${ativo.codigo_patrimonio} enviado para manutenção`);
    return ativo.save();
  }

  async obterMetricas(usuario_id: string): Promise<IAssetMetrics> {
    const ativos = await Asset.find({ usuario_id });

    const total_ativos = ativos.length;
    const valor_patrimonial_total = ativos.reduce((acc, a) => acc + (a.valor_aquisicao || 0), 0);
    const disponiveis = ativos.filter((a) => a.status === 'disponivel').length;
    const alocados = ativos.filter((a) => a.status === 'em_uso' || a.status === 'emprestado').length;
    const manutencao = ativos.filter((a) => a.status === 'manutencao').length;
    const baixados = ativos.filter((a) => a.status === 'baixado').length;

    return {
      total_ativos,
      valor_patrimonial_total,
      disponiveis,
      alocados,
      manutencao,
      baixados,
    };
  }
}

export const assetService = new AssetService();
