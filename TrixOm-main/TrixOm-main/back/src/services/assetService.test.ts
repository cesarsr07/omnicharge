import { AssetService } from './assetService';
import { Asset } from '../models/Asset';
import { Contact } from '../models/Contact';

jest.mock('../models/Asset');
jest.mock('../models/Contact');
jest.mock('../logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

describe('AssetService (Módulo de Ativos & Patrimônio)', () => {
  let service: AssetService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AssetService();
  });

  describe('criar', () => {
    it('deve cadastrar um ativo com histórico inicial de aquisição', async () => {
      (Asset.findOne as jest.Mock).mockResolvedValue(null);
      const mockSave = jest.fn().mockResolvedValue(true);
      (Asset as unknown as jest.Mock).mockImplementation((data) => ({
        ...data,
        _id: 'asset_1',
        save: mockSave,
      }));

      const res = await service.criar({
        usuario_id: '507f1f77bcf86cd799439011',
        codigo_patrimonio: 'POS-001',
        nome: 'Terminal Smart POS A930',
        categoria: 'Terminais POS',
        valor_aquisicao: 1190.0,
      });

      expect(res).toBeDefined();
      expect(mockSave).toHaveBeenCalled();
      expect(Asset).toHaveBeenCalledWith(
        expect.objectContaining({
          codigo_patrimonio: 'POS-001',
          status: 'disponivel',
          historico: expect.arrayContaining([
            expect.objectContaining({ tipo: 'aquisicao' }),
          ]),
        })
      );
    });

    it('deve rejeitar cadastro com código de patrimônio duplicado', async () => {
      (Asset.findOne as jest.Mock).mockResolvedValue({
        _id: 'asset_existente',
        codigo_patrimonio: 'POS-001',
      });

      await expect(
        service.criar({
          usuario_id: '507f1f77bcf86cd799439011',
          codigo_patrimonio: 'POS-001',
          nome: 'Outro POS',
          categoria: 'Terminais POS',
          valor_aquisicao: 500,
        })
      ).rejects.toThrow('Já existe um ativo cadastrado com o código POS-001');
    });
  });

  describe('alocar e devolver', () => {
    it('deve alocar um ativo a um responsável e registrar histórico', async () => {
      const mockAtivo = {
        _id: 'asset_1',
        codigo_patrimonio: 'POS-001',
        status: 'disponivel',
        responsavel_nome: '',
        historico: [],
        save: jest.fn().mockResolvedValue(true),
      };

      (Asset.findOne as jest.Mock).mockResolvedValue(mockAtivo);
      (Contact.findById as jest.Mock).mockResolvedValue({
        _id: 'contact_1',
        nome: 'Auto Center Paulista',
      });

      const res = await service.alocar('asset_1', 'user_1', {
        responsavel_nome: 'Auto Center',
        responsavel_contato_id: 'contact_1',
        departamento: 'Comercial',
        localizacao: 'Loja Centro',
      });

      expect(res.status).toBe('em_uso');
      expect(res.responsavel_nome).toBe('Auto Center Paulista');
      expect(res.historico).toHaveLength(1);
      expect(res.historico[0].tipo).toBe('alocacao');
      expect(mockAtivo.save).toHaveBeenCalled();
    });

    it('deve devolver um ativo ao estoque central', async () => {
      const mockAtivo = {
        _id: 'asset_1',
        codigo_patrimonio: 'POS-001',
        status: 'em_uso',
        responsavel_nome: 'Auto Center Paulista',
        historico: [],
        save: jest.fn().mockResolvedValue(true),
      };

      (Asset.findOne as jest.Mock).mockResolvedValue(mockAtivo);

      const res = await service.devolver('asset_1', 'user_1', 'Estoque Central');

      expect(res.status).toBe('disponivel');
      expect(res.responsavel_nome).toBe('');
      expect(res.historico).toHaveLength(1);
      expect(res.historico[0].tipo).toBe('devolucao');
      expect(mockAtivo.save).toHaveBeenCalled();
    });
  });

  describe('obterMetricas', () => {
    it('deve calcular corretamente as métricas patrimoniais agregadas', async () => {
      (Asset.find as jest.Mock).mockResolvedValue([
        { status: 'disponivel', valor_aquisicao: 1000 },
        { status: 'em_uso', valor_aquisicao: 1500 },
        { status: 'emprestado', valor_aquisicao: 500 },
        { status: 'manutencao', valor_aquisicao: 800 },
        { status: 'baixado', valor_aquisicao: 200 },
      ]);

      const metricas = await service.obterMetricas('user_1');

      expect(metricas.total_ativos).toBe(5);
      expect(metricas.valor_patrimonial_total).toBe(4000);
      expect(metricas.disponiveis).toBe(1);
      expect(metricas.alocados).toBe(2); // em_uso (1) + emprestado (1)
      expect(metricas.manutencao).toBe(1);
      expect(metricas.baixados).toBe(1);
    });
  });
});
