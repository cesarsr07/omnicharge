'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  Boxes,
  CircleDollarSign,
  UserCheck,
  Wrench,
  Plus,
  Search,
  RotateCcw,
  History,
  Layers,
  MapPin,
  Calendar,
  AlertTriangle,
  Building,
} from 'lucide-react';
import { MainLayout } from '../../components/layout/MainLayout';
import { Header } from '../../components/layout/Header';
import { MetricCard } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../contexts/auth-context';
import { assetApi } from '../../api/assetApi';
import { contactApi } from '../../api/contactApi';
import { Asset, IAssetMetrics, IAssetMovement } from '../../types/asset';
import { Contact } from '../../types/contact';

export default function AtivosPage() {
  const { user } = useAuth();
  const [ativos, setAtivos] = useState<Asset[]>([]);
  const [contatos, setContatos] = useState<Contact[]>([]);
  const [metricas, setMetricas] = useState<IAssetMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [busca, setBusca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [filtroStatus, setFiltroStatus] = useState('todos');

  // Modais
  const [modalCriarOpen, setModalCriarOpen] = useState(false);
  const [modalAlocarOpen, setModalAlocarOpen] = useState(false);
  const [modalHistoricoOpen, setModalHistoricoOpen] = useState(false);
  const [modalManutencaoOpen, setModalManutencaoOpen] = useState(false);

  // Ativo selecionado para ações
  const [ativoSelecionado, setAtivoSelecionado] = useState<Asset | null>(null);
  const [ativoEditando, setAtivoEditando] = useState<Asset | null>(null);

  // Form de Cadastro / Edição
  const [codigoPatrimonio, setCodigoPatrimonio] = useState('');
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('Terminais POS');
  const [numeroSerie, setNumeroSerie] = useState('');
  const [valorAquisicao, setValorAquisicao] = useState('');
  const [condicao, setCondicao] = useState<'Nova' | 'Excelente' | 'Boa' | 'Desgastada' | 'Danificada'>('Nova');
  const [localizacao, setLocalizacao] = useState('Estoque Central');
  const [departamento, setDepartamento] = useState('Operações');
  const [observacoes, setObservacoes] = useState('');

  // Form de Alocação
  const [alocarResponsavelNome, setAlocarResponsavelNome] = useState('');
  const [alocarContatoId, setAlocarContatoId] = useState('');
  const [alocarDepartamento, setAlocarDepartamento] = useState('');
  const [alocarLocalizacao, setAlocarLocalizacao] = useState('');
  const [alocarDevolucaoPrevista, setAlocarDevolucaoPrevista] = useState('');
  const [alocarObservacao, setAlocarObservacao] = useState('');

  // Form de Manutenção
  const [motivoManutencao, setMotivoManutencao] = useState('');
  const [prestadorManutencao, setPrestadorManutencao] = useState('Assistência Técnica Autorizada');

  // Máscara de Moeda
  const formatarMoeda = (valorString: string) => {
    const apenasNumeros = valorString.replace(/\D/g, '');
    if (!apenasNumeros) return '';
    const numero = Number(apenasNumeros) / 100;
    return numero.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const carregarDados = async () => {
    if (!user?._id) return;
    try {
      setLoading(true);
      const [listaAtivos, resMetricas, listaContatos] = await Promise.all([
        assetApi.listar(user._id),
        assetApi.obterMetricas(user._id),
        contactApi.listar(user._id).catch(() => []),
      ]);
      setAtivos(listaAtivos);
      setMetricas(resMetricas);
      setContatos(listaContatos);
    } catch (err) {
      console.error('Erro ao carregar dados de ativos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, [user]);

  // Filtragem local
  const ativosFiltrados = useMemo(() => {
    return ativos.filter((item) => {
      const matchBusca =
        !busca ||
        item.nome.toLowerCase().includes(busca.toLowerCase()) ||
        item.codigo_patrimonio.toLowerCase().includes(busca.toLowerCase()) ||
        (item.responsavel_nome && item.responsavel_nome.toLowerCase().includes(busca.toLowerCase())) ||
        (item.numero_serie && item.numero_serie.toLowerCase().includes(busca.toLowerCase()));

      const matchCat =
        filtroCategoria === 'todas' || item.categoria.toLowerCase() === filtroCategoria.toLowerCase();

      const matchStatus =
        filtroStatus === 'todos' ||
        (filtroStatus === 'alocado' && (item.status === 'em_uso' || item.status === 'emprestado')) ||
        item.status === filtroStatus;

      return matchBusca && matchCat && matchStatus;
    });
  }, [ativos, busca, filtroCategoria, filtroStatus]);

  // Abertura de Modais
  const abrirModalCriar = () => {
    setAtivoEditando(null);
    setCodigoPatrimonio(`ATV-${Math.floor(1000 + Math.random() * 9000)}`);
    setNome('');
    setCategoria('Terminais POS');
    setNumeroSerie('');
    setValorAquisicao('');
    setCondicao('Nova');
    setLocalizacao('Estoque Central');
    setDepartamento('Operações');
    setObservacoes('');
    setModalCriarOpen(true);
  };

  const abrirModalEditar = (ativo: Asset) => {
    setAtivoEditando(ativo);
    setCodigoPatrimonio(ativo.codigo_patrimonio);
    setNome(ativo.nome);
    setCategoria(ativo.categoria);
    setNumeroSerie(ativo.numero_serie || '');
    setValorAquisicao(
      ativo.valor_aquisicao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    );
    setCondicao(ativo.condicao);
    setLocalizacao(ativo.localizacao);
    setDepartamento(ativo.departamento || '');
    setObservacoes(ativo.observacoes || '');
    setModalCriarOpen(true);
  };

  const abrirModalAlocar = (ativo: Asset) => {
    setAtivoSelecionado(ativo);
    setAlocarResponsavelNome('');
    setAlocarContatoId('');
    setAlocarDepartamento(ativo.departamento || 'Comercial');
    setAlocarLocalizacao('');
    setAlocarDevolucaoPrevista('');
    setAlocarObservacao('');
    setModalAlocarOpen(true);
  };

  const abrirModalHistorico = (ativo: Asset) => {
    setAtivoSelecionado(ativo);
    setModalHistoricoOpen(true);
  };

  const abrirModalManutencao = (ativo: Asset) => {
    setAtivoSelecionado(ativo);
    setMotivoManutencao('');
    setPrestadorManutencao('Assistência Técnica Autorizada');
    setModalManutencaoOpen(true);
  };

  // Submissões
  const handleSalvarAtivo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;

    const valorNumerico = parseFloat(valorAquisicao.replace(/\./g, '').replace(',', '.')) || 0;

    try {
      if (ativoEditando) {
        await assetApi.editar(ativoEditando._id, {
          usuario_id: user._id,
          codigo_patrimonio: codigoPatrimonio,
          nome,
          categoria,
          numero_serie: numeroSerie,
          valor_aquisicao: valorNumerico,
          condicao,
          localizacao,
          departamento,
          observacoes,
        });
      } else {
        await assetApi.criar({
          usuario_id: user._id,
          codigo_patrimonio: codigoPatrimonio,
          nome,
          categoria,
          numero_serie: numeroSerie,
          valor_aquisicao: valorNumerico,
          condicao,
          localizacao,
          departamento,
          observacoes,
        });
      }

      setModalCriarOpen(false);
      carregarDados();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar ativo');
    }
  };

  const handleSubmeterAlocacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id || !ativoSelecionado) return;

    let responsavelFinal = alocarResponsavelNome;
    if (alocarContatoId) {
      const contatoObj = contatos.find((c) => c._id === alocarContatoId);
      if (contatoObj) responsavelFinal = contatoObj.nome;
    }

    if (!responsavelFinal) {
      alert('Informe o nome do responsável ou selecione um contato.');
      return;
    }

    try {
      await assetApi.alocar(ativoSelecionado._id, {
        usuario_id: user._id,
        responsavel_nome: responsavelFinal,
        responsavel_contato_id: alocarContatoId || null,
        departamento: alocarDepartamento,
        localizacao: alocarLocalizacao,
        data_devolucao_prevista: alocarDevolucaoPrevista || null,
        observacao: alocarObservacao,
      });

      setModalAlocarOpen(false);
      carregarDados();
    } catch (err: any) {
      alert(err.message || 'Erro ao alocar ativo');
    }
  };

  const handleDevolver = async (ativo: Asset) => {
    if (!user?._id) return;
    if (!confirm(`Confirmar devolução do ativo ${ativo.codigo_patrimonio} (${ativo.nome}) ao estoque central?`)) {
      return;
    }

    try {
      await assetApi.devolver(ativo._id, user._id, 'Estoque Central', 'Devolução confirmada via painel');
      carregarDados();
    } catch (err: any) {
      alert(err.message || 'Erro ao devolver ativo');
    }
  };

  const handleSubmeterManutencao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id || !ativoSelecionado) return;

    try {
      await assetApi.enviarManutencao(ativoSelecionado._id, user._id, motivoManutencao, prestadorManutencao);
      setModalManutencaoOpen(false);
      carregarDados();
    } catch (err: any) {
      alert(err.message || 'Erro ao registrar manutenção');
    }
  };

  const handleExcluir = async (id: string, codigo: string) => {
    if (!user?._id) return;
    if (!confirm(`Deseja realmente excluir o ativo patrimonial ${codigo}?`)) return;

    try {
      await assetApi.excluir(id, user._id);
      carregarDados();
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir ativo');
    }
  };

  return (
    <MainLayout>
      <Header
        title="Gestão de Ativos & Patrimônio"
        subtitle="Controle patrimonial de terminais POS, equipamentos em custódia e histórico de alocações"
        actionButton={
          <button
            onClick={abrirModalCriar}
            className="px-5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 font-bold text-white text-sm rounded-2xl shadow-lg shadow-blue-500/25 transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Ativo</span>
          </button>
        }
      />

      {/* Cards de Métricas Patrimoniais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <MetricCard
          icon={<CircleDollarSign className="w-6 h-6 text-white" />}
          title="Valor Patrimonial Total"
          value={formatCurrency(metricas?.valor_patrimonial_total || 0)}
          subtext={`${metricas?.total_ativos || 0} ativo(s) tombado(s)`}
          accentColor="emerald"
        />
        <MetricCard
          icon={<Boxes className="w-6 h-6 text-white" />}
          title="Ativos Disponíveis"
          value={String(metricas?.disponiveis || 0)}
          subtext="Prontos para alocação no estoque"
          accentColor="blue"
        />
        <MetricCard
          icon={<UserCheck className="w-6 h-6 text-white" />}
          title="Em Campo / Alocados"
          value={String(metricas?.alocados || 0)}
          subtext="Sob custódia de clientes ou filiais"
          accentColor="indigo"
        />
        <MetricCard
          icon={<Wrench className="w-6 h-6 text-white" />}
          title="Em Manutenção"
          value={String(metricas?.manutencao || 0)}
          subtext="Em reparo técnico ou preventivo"
          accentColor="rose"
        />
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-6 shadow-2xl mb-8">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-6">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              placeholder="Buscar por código, nome, responsável..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className="px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-300 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="todas">Todas as Categorias</option>
              <option value="Terminais POS">Terminais POS</option>
              <option value="Equipamentos">Equipamentos</option>
              <option value="Periféricos">Periféricos</option>
              <option value="TI & Informática">TI & Informática</option>
              <option value="Mobiliário">Mobiliário</option>
            </select>

            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-300 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="todos">Todos os Status</option>
              <option value="disponivel">Disponível</option>
              <option value="alocado">Em Uso / Alocado</option>
              <option value="manutencao">Em Manutenção</option>
              <option value="baixado">Baixado / Alienado</option>
            </select>
          </div>
        </div>

        {/* Tabela de Ativos */}
        {loading ? (
          <div className="text-center py-12 text-slate-400 font-semibold">Carregando patrimônio...</div>
        ) : ativosFiltrados.length === 0 ? (
          <div className="text-center py-12 text-slate-400 font-semibold">
            Nenhum ativo encontrado para os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/60 text-slate-400 uppercase text-[11px] font-bold tracking-wider">
                <tr>
                  <th className="p-4 rounded-l-2xl">Patrimônio</th>
                  <th className="p-4">Item & Categoria</th>
                  <th className="p-4">Condição</th>
                  <th className="p-4">Localização / Depto</th>
                  <th className="p-4">Custodiante / Responsável</th>
                  <th className="p-4">Valor Aquis.</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 rounded-r-2xl text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {ativosFiltrados.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-4 font-mono font-bold text-blue-400 text-xs">
                      {item.codigo_patrimonio}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-100">{item.nome}</div>
                      <div className="text-xs text-slate-400">{item.categoria}</div>
                    </td>
                    <td className="p-4">
                      <span className="text-xs px-2.5 py-1 rounded-xl bg-slate-800/60 border border-slate-700/60 text-slate-300">
                        {item.condicao}
                      </span>
                    </td>
                    <td className="p-4 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>{item.localizacao}</span>
                      </div>
                      {item.departamento && (
                        <div className="text-slate-500 text-[11px] ml-5">{item.departamento}</div>
                      )}
                    </td>
                    <td className="p-4 text-xs font-medium">
                      {item.responsavel_nome ? (
                        <div>
                          <div className="text-emerald-400 font-semibold">{item.responsavel_nome}</div>
                          {item.data_devolucao_prevista && (
                            <div className="text-[10px] text-amber-400 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3" />
                              <span>Devolução: {new Date(item.data_devolucao_prevista).toLocaleDateString('pt-BR')}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500 italic">Disponível em Estoque</span>
                      )}
                    </td>
                    <td className="p-4 font-extrabold text-emerald-400">
                      {formatCurrency(item.valor_aquisicao)}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status === 'disponivel' ? (
                          <button
                            onClick={() => abrirModalAlocar(item)}
                            className="px-3 py-1 bg-blue-500/10 hover:bg-blue-500 text-blue-400 hover:text-white rounded-xl text-xs font-bold border border-blue-500/30 transition-all shadow-sm"
                            title="Alocar ativo a um responsável ou filial"
                          >
                            Alocar
                          </button>
                        ) : item.status === 'em_uso' || item.status === 'emprestado' ? (
                          <button
                            onClick={() => handleDevolver(item)}
                            className="px-3 py-1 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white rounded-xl text-xs font-bold border border-emerald-500/30 transition-all shadow-sm flex items-center gap-1"
                            title="Devolver ao estoque"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Devolver</span>
                          </button>
                        ) : null}

                        <button
                          onClick={() => abrirModalHistorico(item)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition-all"
                          title="Ver histórico e auditoria"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => abrirModalManutencao(item)}
                          className="p-1.5 bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-white rounded-xl border border-amber-500/30 transition-all"
                          title="Registrar manutenção"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => abrirModalEditar(item)}
                          className="px-2.5 py-1 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-xl text-xs transition-all"
                        >
                          Editar
                        </button>

                        <button
                          onClick={() => handleExcluir(item._id, item.codigo_patrimonio)}
                          className="px-2.5 py-1 text-rose-400 hover:text-white hover:bg-rose-500/20 rounded-xl text-xs transition-all"
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal 1: Criar / Editar Ativo */}
      <Modal
        isOpen={modalCriarOpen}
        onClose={() => setModalCriarOpen(false)}
        title={ativoEditando ? 'Editar Ativo Patrimonial' : 'Tombamento de Novo Ativo'}
      >
        <form onSubmit={handleSalvarAtivo} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Código Patrimonial *</label>
              <input
                type="text"
                required
                value={codigoPatrimonio}
                onChange={(e) => setCodigoPatrimonio(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500 font-mono"
                placeholder="Ex: ATV-1001"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Categoria *</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="Terminais POS">Terminais POS</option>
                <option value="Equipamentos">Equipamentos</option>
                <option value="Periféricos">Periféricos</option>
                <option value="TI & Informática">TI & Informática</option>
                <option value="Mobiliário">Mobiliário</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Nome / Descrição do Ativo *</label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              placeholder="Ex: Terminal Smart POS A930 4G"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Valor de Aquisição (R$)</label>
              <input
                type="text"
                value={valorAquisicao}
                onChange={(e) => setValorAquisicao(formatarMoeda(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                placeholder="0,00"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Nº de Série</label>
              <input
                type="text"
                value={numeroSerie}
                onChange={(e) => setNumeroSerie(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                placeholder="SN-987654321"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Condição Física</label>
              <select
                value={condicao}
                onChange={(e) => setCondicao(e.target.value as any)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="Nova">Nova</option>
                <option value="Excelente">Excelente</option>
                <option value="Boa">Boa</option>
                <option value="Desgastada">Desgastada</option>
                <option value="Danificada">Danificada</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Localização Física</label>
              <input
                type="text"
                value={localizacao}
                onChange={(e) => setLocalizacao(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                placeholder="Ex: Estoque Central / Galpão 01"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Centro de Custo / Depto</label>
              <input
                type="text"
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                placeholder="Ex: Operações / Logística"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Observações / Nota Fiscal</label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              className="w-full px-4 py-2 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              placeholder="Informações adicionais, fornecedor ou garantia..."
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold text-sm rounded-2xl transition-all shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2"
          >
            <span>{ativoEditando ? 'Salvar Alterações' : 'Concluir Tombamento'}</span>
          </button>
        </form>
      </Modal>

      {/* Modal 2: Alocação de Ativo */}
      <Modal
        isOpen={modalAlocarOpen}
        onClose={() => setModalAlocarOpen(false)}
        title={`Alocar Ativo: ${ativoSelecionado?.codigo_patrimonio} - ${ativoSelecionado?.nome}`}
      >
        <form onSubmit={handleSubmeterAlocacao} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Vincular a Contato / Cliente Cadastrado</label>
            <select
              value={alocarContatoId}
              onChange={(e) => {
                setAlocarContatoId(e.target.value);
                const found = contatos.find((c) => c._id === e.target.value);
                if (found) setAlocarResponsavelNome(found.nome);
              }}
              className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="">Nenhum (Inserir nome avulso abaixo)</option>
              {contatos.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.nome} ({c.tipo}) {c.telefone ? `- ${c.telefone}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Nome do Custodiante / Responsável *</label>
            <input
              type="text"
              required
              value={alocarResponsavelNome}
              onChange={(e) => setAlocarResponsavelNome(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              placeholder="Ex: João da Silva / Loja Filial Sul"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Nova Localização Física</label>
              <input
                type="text"
                value={alocarLocalizacao}
                onChange={(e) => setAlocarLocalizacao(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                placeholder="Ex: Ponto de Venda Shopping"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Devolução Prevista (Opcional)</label>
              <input
                type="date"
                value={alocarDevolucaoPrevista}
                onChange={(e) => setAlocarDevolucaoPrevista(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Motivo / Termo de Alocação</label>
            <input
              type="text"
              value={alocarObservacao}
              onChange={(e) => setAlocarObservacao(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              placeholder="Ex: Comodato para eventos / Operação mensal"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-2xl transition-all shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2"
          >
            <UserCheck className="w-4 h-4" />
            <span>Confirmar Alocação de Custódia</span>
          </button>
        </form>
      </Modal>

      {/* Modal 3: Histórico e Auditoria */}
      <Modal
        isOpen={modalHistoricoOpen}
        onClose={() => setModalHistoricoOpen(false)}
        title={`Histórico Patrimonial: ${ativoSelecionado?.codigo_patrimonio}`}
      >
        <div className="space-y-4">
          <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-400">Ativo:</span>{' '}
              <strong className="text-slate-100">{ativoSelecionado?.nome}</strong>
            </div>
            <div>
              <StatusBadge status={ativoSelecionado?.status || 'disponivel'} />
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">
              Linha do Tempo de Movimentações
            </h4>
            {ativoSelecionado?.historico && ativoSelecionado.historico.length > 0 ? (
              <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                {ativoSelecionado.historico.map((mov: IAssetMovement, idx: number) => (
                  <div key={idx} className="relative">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-slate-900" />
                    <div className="text-xs font-bold text-slate-200 capitalize">
                      {mov.tipo} · {new Date(mov.data).toLocaleDateString('pt-BR')} às{' '}
                      {new Date(mov.data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Responsável: <span className="text-slate-300 font-medium">{mov.responsavel}</span>
                    </div>
                    {mov.observacao && (
                      <div className="text-xs text-slate-500 italic mt-0.5">{mov.observacao}</div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 text-center py-4">Nenhum evento registrado.</div>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal 4: Manutenção */}
      <Modal
        isOpen={modalManutencaoOpen}
        onClose={() => setModalManutencaoOpen(false)}
        title={`Enviar para Manutenção: ${ativoSelecionado?.codigo_patrimonio}`}
      >
        <form onSubmit={handleSubmeterManutencao} className="space-y-4">
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-2 text-xs text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>O status do ativo passará para &quot;Manutenção&quot; até que seja concluído o reparo.</span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Motivo do Reparo / Falha *</label>
            <textarea
              required
              rows={3}
              value={motivoManutencao}
              onChange={(e) => setMotivoManutencao(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              placeholder="Descreva a avaria técnica, tela danificada, erro de conexão, etc..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Oficina / Prestador de Serviço</label>
            <input
              type="text"
              value={prestadorManutencao}
              onChange={(e) => setPrestadorManutencao(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-100 text-sm focus:outline-none focus:border-blue-500"
              placeholder="Ex: Laboratório Matriz / Suporte Fabricante"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm rounded-2xl transition-all shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2"
          >
            <Wrench className="w-4 h-4" />
            <span>Registrar Entrada em Manutenção</span>
          </button>
        </form>
      </Modal>
    </MainLayout>
  );
}
