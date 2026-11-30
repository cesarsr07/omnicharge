import { Request, Response } from 'express';
import { assetService } from '../services/assetService';

export class AssetController {
  async criar(req: Request, res: Response) {
    try {
      const ativo = await assetService.criar(req.body);
      return res.status(201).json(ativo);
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  async listar(req: Request, res: Response) {
    try {
      const { usuario_id, status, categoria, busca } = req.query;
      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }

      const ativos = await assetService.listar(usuario_id as string, {
        status: status as string,
        categoria: categoria as string,
        busca: busca as string,
      });

      return res.json(ativos);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async obterMetricas(req: Request, res: Response) {
    try {
      const { usuario_id } = req.query;
      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }

      const metricas = await assetService.obterMetricas(usuario_id as string);
      return res.json(metricas);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async buscarPorId(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { usuario_id } = req.query;
      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }

      const ativo = await assetService.buscarPorId(id, usuario_id as string);
      if (!ativo) {
        return res.status(404).json({ error: 'Ativo não encontrado' });
      }

      return res.json(ativo);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async editar(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { usuario_id } = req.body;
      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }

      const ativo = await assetService.editar(id, usuario_id, req.body);
      if (!ativo) {
        return res.status(404).json({ error: 'Ativo não encontrado' });
      }

      return res.json(ativo);
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  async excluir(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { usuario_id } = req.query;
      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }

      const resultado = await assetService.excluir(id, usuario_id as string);
      if (!resultado) {
        return res.status(404).json({ error: 'Ativo não encontrado' });
      }

      return res.json(resultado);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async alocar(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { usuario_id, responsavel_nome, responsavel_contato_id, departamento, localizacao, data_devolucao_prevista, observacao } = req.body;

      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }
      if (!responsavel_nome && !responsavel_contato_id) {
        return res.status(400).json({ error: 'Responsável é obrigatório para alocar o ativo' });
      }

      const ativo = await assetService.alocar(id, usuario_id, {
        responsavel_nome: responsavel_nome || '',
        responsavel_contato_id,
        departamento,
        localizacao,
        data_devolucao_prevista,
        observacao,
      });

      return res.json(ativo);
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  async devolver(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { usuario_id, localizacao, observacao } = req.body;

      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }

      const ativo = await assetService.devolver(id, usuario_id, localizacao, observacao);
      return res.json(ativo);
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  async enviarManutencao(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { usuario_id, motivo, prestador } = req.body;

      if (!usuario_id) {
        return res.status(400).json({ error: 'usuario_id é obrigatório' });
      }

      const ativo = await assetService.enviarManutencao(id, usuario_id, motivo, prestador);
      return res.json(ativo);
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }
}

export const assetController = new AssetController();
