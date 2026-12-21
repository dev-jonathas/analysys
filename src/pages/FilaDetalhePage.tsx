import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertDetailModal } from '../components/AlertDetailModal';
import { BinBarChart } from '../components/BinBarChart';
import { CloseAlertModal } from '../components/CloseAlertModal';
import { SocioDetailModal } from '../components/SocioDetailModal';
import { useAppContext } from '../context/AppContext';
import type { AlertaEntity, ClienteEntity, SocioEntity } from '../types/fraude';
import {
  formatBrl,
  formatDateBr,
  formatDecimal,
  formatDoc,
  formatHora,
  formatPhone
} from '../utils/formatters';

export function FilaDetalhePage() {
  const { merchantId = '' } = useParams<{ merchantId: string }>();
  const navigate = useNavigate();
  const { dataService, syncVersion, showToast } = useAppContext();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientes, setClientes] = useState<ClienteEntity[]>([]);
  const [selectedClienteRowKey, setSelectedClienteRowKey] = useState<string>('');
  const [socios, setSocios] = useState<SocioEntity[]>([]);
  const [alertas, setAlertas] = useState<AlertaEntity[]>([]);

  const [socioSearch, setSocioSearch] = useState('');
  const [socioRiskOnly, setSocioRiskOnly] = useState(false);
  const [cnaesSecundariosOpen, setCnaesSecundariosOpen] = useState(false);
  const [impedimentosEmpresaOpen, setImpedimentosEmpresaOpen] = useState(false);

  const [alertSearch, setAlertSearch] = useState('');
  const [alertStatusFilter, setAlertStatusFilter] = useState('all');
  const [selectedAlertRowKeys, setSelectedAlertRowKeys] = useState<Set<string>>(new Set());

  const [selectedSocioModal, setSelectedSocioModal] = useState<SocioEntity | null>(null);
  const [selectedAlertModal, setSelectedAlertModal] = useState<AlertaEntity | null>(null);

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [pendingCloseRowKeys, setPendingCloseRowKeys] = useState<string[]>([]);
  const [pendingCloseStatus, setPendingCloseStatus] = useState<'GOOD' | 'FRAUDE'>('GOOD');
  const [submittingClose, setSubmittingClose] = useState(false);

  const selectAllRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setSelectedAlertRowKeys(new Set());
    setSocioSearch('');
    setSocioRiskOnly(false);
    setAlertSearch('');
    setAlertStatusFilter('all');
    setSelectedSocioModal(null);
    setSelectedAlertModal(null);
    setCloseModalOpen(false);

    Promise.all([
      dataService.getClientes(merchantId),
      dataService.getAlertasPorMerchant(merchantId)
    ])
      .then(([clis, alts]) => {
        if (!active) return;
        setClientes(clis);
        const alertaRef =
          alts.find((a) => a.status_tratamento === 'AGUARDANDO_TRATAMENTO') ?? alts[0];
        const matchingCliente = alertaRef
          ? clis.find((c) => c.RowKey === alertaRef.documento_cliente)
          : undefined;
        setSelectedClienteRowKey(matchingCliente?.RowKey ?? clis[0]?.RowKey ?? '');
        setAlertas(alts);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar detalhamento da fila.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dataService, merchantId, syncVersion]);

  useEffect(() => {
    if (!selectedClienteRowKey) {
      setSocios([]);
      return;
    }

    let active = true;
    setSocioSearch('');
    setSocioRiskOnly(false);
    setSelectedSocioModal(null);
    setCnaesSecundariosOpen(false);
    setImpedimentosEmpresaOpen(false);

    dataService
      .getQuadroSocietario(selectedClienteRowKey)
      .then((soc) => {
        if (!active) return;
        setSocios(soc);
      })
      .catch(() => {
        if (!active) return;
        setSocios([]);
      });

    return () => {
      active = false;
    };
  }, [dataService, selectedClienteRowKey, syncVersion]);

  const cliente = useMemo(
    () => clientes.find((c) => c.RowKey === selectedClienteRowKey) ?? clientes[0] ?? null,
    [clientes, selectedClienteRowKey]
  );

  const pendentesCount = useMemo(
    () => alertas.filter((a) => a.status_tratamento === 'AGUARDANDO_TRATAMENTO').length,
    [alertas]
  );

  const empresaComImpedimentoRef = useMemo(
    () => socios.find((s) => s.FLAG_EMPRESA_COM_IMPEDIMENTO === 1) ?? null,
    [socios]
  );

  const sociosComImpedimentoCount = useMemo(
    () => socios.filter((s) => s.FLAG_SOCIO_COM_IMPEDIMENTO === 1).length,
    [socios]
  );

  const ultimaDataHoraFila = useMemo(() => {
    const ref =
      alertas.find((a) => a.status_tratamento === 'AGUARDANDO_TRATAMENTO') ?? alertas[0];
    if (!ref) return '';
    const hora = formatHora(ref.hora_formatada).slice(0, 5);
    return `${formatDateBr(ref.data_formatada)} às ${hora}`;
  }, [alertas]);

  const filteredSocios = useMemo(() => {
    const term = socioSearch.trim().toLowerCase();
    return socios
      .filter((s) => {
        const matchText =
          !term ||
          s.NOME_SOCIO.toLowerCase().includes(term) ||
          s.RowKey.toLowerCase().includes(term);
        const matchRisk =
          !socioRiskOnly || s.FLAG_SOCIO_COM_IMPEDIMENTO === 1 || s.FLAG_SOCIO_PEP === 1;
        return matchText && matchRisk;
      })
      .sort((a, b) => {
        const scoreA =
          a.FLAG_SOCIO_COM_IMPEDIMENTO * 10 + a.FLAG_SOCIO_PEP * 5 + a.FLAG_ADMINISTRADOR * 2;
        const scoreB =
          b.FLAG_SOCIO_COM_IMPEDIMENTO * 10 + b.FLAG_SOCIO_PEP * 5 + b.FLAG_ADMINISTRADOR * 2;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return b.PERCENTUAL_PARTICIPACAO - a.PERCENTUAL_PARTICIPACAO;
      });
  }, [socios, socioSearch, socioRiskOnly]);

  const filteredAlertas = useMemo(() => {
    const term = alertSearch.trim().toLowerCase();
    return alertas.filter((a) => {
      const matchText =
        !term ||
        a.bandeira_cartao.toLowerCase().includes(term) ||
        a.BIN.toLowerCase().includes(term) ||
        a.final_cartao.toLowerCase().includes(term) ||
        a.ID_Terminal.toLowerCase().includes(term) ||
        a.regra_fast.toLowerCase().includes(term) ||
        a.RowKey.toLowerCase().includes(term);
      const matchStatus = alertStatusFilter === 'all' || a.status_tratamento === alertStatusFilter;
      return matchText && matchStatus;
    });
  }, [alertas, alertSearch, alertStatusFilter]);

  const visibleSelectedCount = useMemo(
    () => filteredAlertas.filter((a) => selectedAlertRowKeys.has(a.RowKey)).length,
    [filteredAlertas, selectedAlertRowKeys]
  );

  const allVisibleSelected =
    filteredAlertas.length > 0 && visibleSelectedCount === filteredAlertas.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate =
        visibleSelectedCount > 0 && visibleSelectedCount < filteredAlertas.length;
    }
  }, [visibleSelectedCount, filteredAlertas.length]);

  const toggleAlertSelection = (rowKey: string, checked: boolean) => {
    setSelectedAlertRowKeys((prev) => {
      const next = new Set(prev);
      if (checked) next.add(rowKey);
      else next.delete(rowKey);
      return next;
    });
  };

  const toggleSelectAll = (checked: boolean) => {
    setSelectedAlertRowKeys((prev) => {
      const next = new Set(prev);
      for (const a of filteredAlertas) {
        if (checked) next.add(a.RowKey);
        else next.delete(a.RowKey);
      }
      return next;
    });
  };

  const openCloseModal = (rowKeys: string[], status: 'GOOD' | 'FRAUDE') => {
    if (rowKeys.length === 0) return;
    setPendingCloseRowKeys(rowKeys);
    setPendingCloseStatus(status);
    setCloseModalOpen(true);
  };

  const handleConfirmClose = async (observacao: string) => {
    setSubmittingClose(true);
    try {
      await dataService.encerrarAlertas(
        merchantId,
        pendingCloseRowKeys,
        pendingCloseStatus,
        observacao
      );

      const updatedAlertas = await dataService.getAlertasPorMerchant(merchantId);
      setAlertas(updatedAlertas);

      setSelectedAlertRowKeys((prev) => {
        const next = new Set(prev);
        for (const rk of pendingCloseRowKeys) next.delete(rk);
        return next;
      });

      const count = pendingCloseRowKeys.length;
      setCloseModalOpen(false);
      setSelectedAlertModal(null);

      showToast(
        'Classificação registrada',
        `${count} ${count === 1 ? 'alerta encerrado' : 'alertas encerrados'} como ${pendingCloseStatus}.`
      );
    } catch (err: unknown) {
      showToast(
        'Erro ao encerrar alertas',
        err instanceof Error ? err.message : 'Tente novamente.'
      );
    } finally {
      setSubmittingClose(false);
    }
  };

  if (loading) {
    return (
      <div
        className="ds-card py-12 px-4 text-center ds-font-text-small"
        style={{ color: 'var(--ds-color-text-subnormal)' }}
      >
        Carregando detalhamento da fila...
      </div>
    );
  }

  if (error) {
    return (
      <div className="ds-card py-12 px-4 text-center">
        <p className="ds-font-label-medium" style={{ color: 'var(--ds-color-dialog-error)' }}>
          Erro ao carregar a fila
        </p>
        <p
          className="ds-font-text-small mt-1"
          style={{ color: 'var(--ds-color-text-subnormal)' }}
        >
          {error}
        </p>
        <button type="button" onClick={() => navigate('/')} className="ds-btn-primary mt-4">
          Voltar às filas
        </button>
      </div>
    );
  }

  if (!cliente) {
    return (
      <div className="ds-card py-12 px-4 text-center">
        <p className="ds-font-label-medium" style={{ color: 'var(--ds-color-text-normal)' }}>
          Estabelecimento não encontrado
        </p>
        <p
          className="ds-font-text-small mt-1"
          style={{ color: 'var(--ds-color-text-subnormal)' }}
        >
          Não foi possível localizar o Merchant ID {merchantId}.
        </p>
        <button type="button" onClick={() => navigate('/')} className="ds-btn-primary mt-4">
          Voltar às filas
        </button>
      </div>
    );
  }

  const fundacaoIdadeTexto =
    cliente.idade_cnpj === -1
      ? `${cliente.data_nascimento_fundacao} (PF)`
      : `${cliente.data_nascimento_fundacao} (${cliente.idade_cnpj} dias / ~${formatDecimal(cliente.idade_cnpj / 365, 1)} anos)`;

  const comp = cliente.endereco_complemento ? `, ${cliente.endereco_complemento}` : '';
  const enderecoCompleto = `${cliente.endereco_logradouro}, ${cliente.endereco_numero}${comp} — ${cliente.endereco_bairro}, ${cliente.endereco_cidade}/${cliente.endereco_estado} • CEP ${cliente.endereco_CEP}`;

  const cnaesSecundariosList = (cliente.cnaes_secundarios ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const impedimentosEmpresaList = (empresaComImpedimentoRef?.IMPEDIMENTOS_EMPRESA ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ds-spacing-04)' }}>
      {/* Barra superior de retorno + alertas críticos da empresa */}
      <div
        className="flex flex-wrap items-center justify-between"
        style={{ gap: 'var(--ds-spacing-03)' }}
      >
        <div className="flex items-center flex-wrap" style={{ gap: 'var(--ds-spacing-03)' }}>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="ds-btn-secondary inline-flex items-center gap-2"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Voltar às filas
          </button>
          <div>
            <h1 className="ds-font-subtitle" style={{ color: 'var(--ds-color-text-normal)' }}>
              {cliente.nome_comercio_merchant_id}
            </h1>
            <p className="ds-font-caption" style={{ color: 'var(--ds-color-text-subnormal)' }}>
              PartitionKey: {cliente.PartitionKey} • RowKey: {formatDoc(cliente.RowKey)}
              {ultimaDataHoraFila ? ` • Fila: ${ultimaDataHoraFila}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap" style={{ gap: 'var(--ds-spacing-03)' }}>
          <span
            className="ds-font-caption font-bold px-3 py-1.5 tabular-nums"
            style={{
              borderRadius: 'var(--ds-radius-04)',
              backgroundColor: 'var(--ds-color-dialog-warning-highlight)',
              color: 'var(--ds-color-text-normal)',
              border: 'var(--ds-border-01) var(--ds-color-dialog-warning)'
            }}
          >
            {pendentesCount} {pendentesCount === 1 ? 'alerta pendente' : 'alertas pendentes'}
          </span>
        </div>
      </div>

      {/* ABAS DISCRETAS DE CADASTROS (EXIBIDAS APENAS QUANDO HÁ MÚLTIPLOS CPF/CNPJ NO MESMO MERCHANT ID) */}
      {clientes.length > 1 && (
        <div
          className="ds-browser-tabs"
          role="tablist"
          aria-label="Cadastros vinculados ao estabelecimento"
        >
          {clientes.map((c) => {
            const isActive = c.RowKey === cliente.RowKey;
            const docFormatado = formatDoc(c.RowKey);
            return (
              <button
                key={c.RowKey}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={`${docFormatado} — ${c.nome_cliente}`}
                onClick={() => setSelectedClienteRowKey(c.RowKey)}
                className={`ds-browser-tab ds-font-caption tabular-nums ${
                  isActive ? 'ds-browser-tab--active' : ''
                }`}
              >
                <span className={isActive ? 'font-bold' : 'font-semibold'}>{docFormatado}</span>
                <span
                  className="max-w-[160px] truncate"
                  style={{
                    color: isActive
                      ? 'var(--ds-color-text-subnormal)'
                      : 'var(--ds-color-text-placeholder)'
                  }}
                >
                  {c.nome_cliente}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* BLOCO SUPERIOR: INFORMAÇÕES DO CLIENTE / ESTABELECIMENTO (2 COLUNAS) */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 items-stretch"
        style={{ gap: 'var(--ds-spacing-04)' }}
      >
        {/* LADO ESQUERDO: DADOS CADASTRAIS, CONTATO, ENDEREÇO E SALDOS 3 MESES */}
        <section
          className="lg:col-span-6 ds-card flex flex-col justify-between"
          style={{ padding: 'var(--ds-padding-medium)' }}
        >
          <div>
            <div
              className="flex items-center justify-between pb-3 mb-4"
              style={{ borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
            >
              <h2
                className="ds-font-label-small uppercase tracking-wider"
                style={{ color: 'var(--ds-color-text-normal)' }}
              >
                Dados do Estabelecimento & Cliente
              </h2>
              <div className="flex items-center gap-2">
                <span
                  className="ds-font-caption font-bold px-2.5 py-0.5"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-ui-background-01)',
                    border: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                    color: 'var(--ds-color-text-normal)'
                  }}
                >
                  {cliente.tipo_cliente === 'F' ? 'Pessoa Física (F)' : 'Pessoa Jurídica (J)'}
                </span>
                <span
                  className="ds-font-caption font-semibold tabular-nums"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Merchant #{cliente.PartitionKey}
                </span>
              </div>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 ds-font-text-small"
              style={{ gap: 'var(--ds-spacing-03)' }}
            >
              <div className="sm:col-span-2">
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Nome Comercial (Merchant)
                </span>
                <span
                  className="ds-font-label-medium"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {cliente.nome_comercio_merchant_id}
                </span>
              </div>

              <div>
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Cliente Responsável
                </span>
                <span className="font-semibold" style={{ color: 'var(--ds-color-text-normal)' }}>
                  {cliente.nome_cliente}
                </span>
              </div>

              <div>
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  CPF / CNPJ (RowKey)
                </span>
                <span
                  className="font-semibold tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatDoc(cliente.RowKey)}
                </span>
              </div>

              <div>
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  MCC
                </span>
                <span
                  className="font-semibold tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {cliente.MCC}
                </span>
              </div>

              <div>
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Cadastramento Banrisul
                </span>
                <span
                  className="font-semibold tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {cliente.data_cadastramento}
                </span>
              </div>

              <div>
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Fundação / Nascimento & Idade
                </span>
                <span
                  className="font-semibold tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {fundacaoIdadeTexto}
                </span>
              </div>

              <div>
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Faturamento Médio / Mês
                </span>
                <span
                  className="font-bold tabular-nums"
                  style={{ color: 'var(--ds-color-action)' }}
                >
                  {formatBrl(cliente.faturamento_medio_mes)}
                </span>
              </div>

              <div>
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Contatos (Celular / Fixo)
                </span>
                <span
                  className="font-semibold tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatPhone(cliente.telefone_celular)} / {formatPhone(cliente.telefone_fixo)}
                </span>
              </div>

              <div className="sm:col-span-2">
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Endereço Completo
                </span>
                <span className="font-semibold" style={{ color: 'var(--ds-color-text-normal)' }}>
                  {enderecoCompleto}
                </span>
              </div>

              <div className="sm:col-span-2">
                <span
                  className="block ds-font-caption uppercase font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  CNAE Principal
                </span>
                <span className="font-semibold" style={{ color: 'var(--ds-color-text-normal)' }}>
                  {cliente.cnae_principal || '—'}
                </span>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="button"
                  aria-expanded={cnaesSecundariosOpen}
                  onClick={() => setCnaesSecundariosOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 ds-font-caption uppercase font-semibold cursor-pointer"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  <span>CNAEs Secundários ({cnaesSecundariosList.length})</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      cnaesSecundariosOpen ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {cnaesSecundariosOpen && (
                  <div
                    className="mt-1.5 pl-3 space-y-1"
                    style={{ borderLeft: 'var(--ds-border-02) var(--ds-color-ui-divider)' }}
                  >
                    {cnaesSecundariosList.length > 0 ? (
                      cnaesSecundariosList.map((cnae, idx) => (
                        <div
                          key={`${idx}-${cnae}`}
                          className="ds-font-caption font-semibold"
                          style={{ color: 'var(--ds-color-text-normal)' }}
                        >
                          {cnae}
                        </div>
                      ))
                    ) : (
                      <span
                        className="ds-font-caption"
                        style={{ color: 'var(--ds-color-text-placeholder)' }}
                      >
                        Nenhum CNAE secundário cadastrado.
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div
                className="sm:col-span-2 px-3 py-2 flex items-center justify-between"
                style={{
                  borderRadius: 'var(--ds-radius-03)',
                  border: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                  backgroundColor: 'var(--ds-color-ui-background-01)'
                }}
              >
                <span
                  className="ds-font-caption font-semibold"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Bloqueio de Antecipação de Recebíveis:
                </span>
                {cliente.ind_bloqueio_antecipacao === 'S' ? (
                  <span
                    className="ds-font-caption font-bold tabular-nums"
                    style={{ color: 'var(--ds-color-dialog-error)' }}
                  >
                    BLOQUEADO desde {cliente.data_referencia_bloq_antecipacao || '—'}
                  </span>
                ) : (
                  <span
                    className="ds-font-caption font-bold tabular-nums"
                    style={{ color: 'var(--ds-color-text-normal)' }}
                  >
                    Sem bloqueio ativo (N)
                  </span>
                )}
              </div>

              <div
                className="sm:col-span-2 overflow-hidden"
                style={{
                  borderRadius: 'var(--ds-radius-03)',
                  border: empresaComImpedimentoRef
                    ? 'var(--ds-border-01) var(--ds-color-dialog-error)'
                    : 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                  backgroundColor: empresaComImpedimentoRef
                    ? 'var(--ds-color-dialog-error-highlight)'
                    : 'var(--ds-color-ui-background-01)'
                }}
              >
                {empresaComImpedimentoRef ? (
                  <>
                    <button
                      type="button"
                      aria-expanded={impedimentosEmpresaOpen}
                      onClick={() => setImpedimentosEmpresaOpen((prev) => !prev)}
                      className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                      style={{ color: 'var(--ds-color-dialog-error)' }}
                    >
                      <span className="ds-font-caption font-bold">Empresa com Impedimento:</span>
                      <span className="inline-flex items-center gap-1.5 ds-font-caption font-bold tabular-nums">
                        <span>
                          SIM ({empresaComImpedimentoRef.QTDE_IMPEDIMENTOS_EMPRESA}{' '}
                          {empresaComImpedimentoRef.QTDE_IMPEDIMENTOS_EMPRESA === 1
                            ? 'ocorrência'
                            : 'ocorrências'}
                          )
                        </span>
                        <svg
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            impedimentosEmpresaOpen ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    </button>

                    {impedimentosEmpresaOpen && (
                      <div
                        className="px-3 py-2 space-y-1"
                        style={{
                          borderTop: 'var(--ds-border-01) rgba(199, 54, 36, 0.28)',
                          backgroundColor: 'var(--ds-color-ui-surface)'
                        }}
                      >
                        {impedimentosEmpresaList.length > 0 ? (
                          impedimentosEmpresaList.map((imp, idx) => (
                            <div
                              key={`${idx}-${imp}`}
                              className="flex items-start gap-2 ds-font-caption font-bold"
                              style={{ color: 'var(--ds-color-dialog-error)' }}
                            >
                              <span>•</span>
                              <span>{imp}</span>
                            </div>
                          ))
                        ) : (
                          <span
                            className="ds-font-caption font-bold"
                            style={{ color: 'var(--ds-color-dialog-error)' }}
                          >
                            Impedimento registrado
                          </span>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span
                      className="ds-font-caption font-semibold"
                      style={{ color: 'var(--ds-color-text-subnormal)' }}
                    >
                      Empresa com Impedimento:
                    </span>
                    <span
                      className="ds-font-caption font-bold"
                      style={{ color: 'var(--ds-color-text-normal)' }}
                    >
                      Sem impedimentos ativos
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Médias de 3 meses */}
          <div
            className="mt-4 pt-3"
            style={{ borderTop: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
          >
            <span
              className="block ds-font-caption uppercase font-bold tracking-wider mb-2.5"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Média de Saldos — Últimos 3 Meses
            </span>
            <div className="grid grid-cols-3" style={{ gap: 'var(--ds-spacing-03)' }}>
              <div className="ds-subcard p-2.5">
                <span
                  className="block ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Credor
                </span>
                <span
                  className="ds-font-label-small tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatBrl(cliente.media_3_meses_credor)}
                </span>
              </div>
              <div className="ds-subcard p-2.5">
                <span
                  className="block ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Devedor
                </span>
                <span
                  className="ds-font-label-small tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatBrl(cliente.media_3_meses_devedor)}
                </span>
              </div>
              <div className="ds-subcard p-2.5">
                <span
                  className="block ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Vencido
                </span>
                <span
                  className="ds-font-label-small tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatBrl(cliente.media_vencido_3_meses)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* LADO DIREITO: ESTATÍSTICAS DOS ÚLTIMOS 90 DIAS + GRÁFICO BIN */}
        <section
          className="lg:col-span-6 ds-card flex flex-col justify-between"
          style={{ padding: 'var(--ds-padding-medium)' }}
        >
          <div>
            <div
              className="flex items-center justify-between pb-3 mb-4"
              style={{ borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
            >
              <div>
                <h2
                  className="ds-font-label-small uppercase tracking-wider"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  Estatísticas — Últimos 90 Dias
                </h2>
                <span
                  className="ds-font-caption tabular-nums"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  ETL: {cliente.timestamp_ingestao_utc}
                </span>
              </div>
              <span
                className="ds-font-caption font-bold px-2.5 py-0.5 tabular-nums"
                style={{
                  borderRadius: 'var(--ds-radius-04)',
                  backgroundColor: 'var(--ds-color-dialog-accent-highlight)',
                  color: 'var(--ds-color-dialog-accent)'
                }}
              >
                Percentil: {formatDecimal(cliente.percentil)}%
              </span>
            </div>

            {/* Indicadores Estatísticos 90d (6 cards, sem p95/p99) */}
            <div
              className="grid grid-cols-2 sm:grid-cols-4 mb-4"
              style={{ gap: 'var(--ds-spacing-03)' }}
            >
              <div className="ds-subcard p-2.5">
                <span
                  className="block ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Média
                </span>
                <span
                  className="ds-font-label-small tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatBrl(cliente.media)}
                </span>
              </div>
              <div className="ds-subcard p-2.5">
                <span
                  className="block ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Mediana
                </span>
                <span
                  className="ds-font-label-small tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatBrl(cliente.mediana)}
                </span>
              </div>
              <div className="ds-subcard p-2.5">
                <span
                  className="block ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Desvio Padrão
                </span>
                <span
                  className="ds-font-label-small tabular-nums"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatBrl(cliente.desvio_padrao)}
                </span>
              </div>
              <div className="ds-subcard p-2.5">
                <span
                  className="block ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Percentil
                </span>
                <span
                  className="ds-font-label-small tabular-nums"
                  style={{ color: 'var(--ds-color-action)' }}
                >
                  {formatDecimal(cliente.percentil)}%
                </span>
              </div>
              <div className="sm:col-span-2 ds-subcard p-2.5 flex items-center justify-between">
                <div>
                  <span
                    className="block ds-font-caption"
                    style={{ color: 'var(--ds-color-text-subnormal)' }}
                  >
                    Valor Mínimo
                  </span>
                  <span
                    className="ds-font-label-small tabular-nums"
                    style={{ color: 'var(--ds-color-text-normal)' }}
                  >
                    {formatBrl(cliente.valor_minimo)}
                  </span>
                </div>
                <span
                  className="ds-font-caption font-semibold px-2 py-0.5 tabular-nums"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-ui-surface)',
                    border: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                    color: 'var(--ds-color-text-subnormal)'
                  }}
                >
                  {cliente.data_valor_minimo}
                </span>
              </div>
              <div className="sm:col-span-2 ds-subcard p-2.5 flex items-center justify-between">
                <div>
                  <span
                    className="block ds-font-caption"
                    style={{ color: 'var(--ds-color-text-subnormal)' }}
                  >
                    Valor Máximo
                  </span>
                  <span
                    className="ds-font-label-small tabular-nums"
                    style={{ color: 'var(--ds-color-text-normal)' }}
                  >
                    {formatBrl(cliente.valor_maximo)}
                  </span>
                </div>
                <span
                  className="ds-font-caption font-semibold px-2 py-0.5 tabular-nums"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-ui-surface)',
                    border: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                    color: 'var(--ds-color-text-subnormal)'
                  }}
                >
                  {cliente.data_valor_maximo}
                </span>
              </div>
            </div>
          </div>

          <BinBarChart distribuicao={cliente.resumo_contas_bib} />
        </section>
      </div>

      {/* =================================================================== */}
      {/* BLOCO INTERMEDIÁRIO: QUADRO SOCIETÁRIO & IMPEDIMENTOS               */}
      {/* =================================================================== */}
      <section className="ds-card overflow-hidden">
        <div
          style={{
            padding: 'var(--ds-padding-medium)',
            borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)'
          }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center flex-wrap" style={{ gap: 'var(--ds-spacing-03)' }}>
            <h2
              className="ds-font-label-small uppercase tracking-wider"
              style={{ color: 'var(--ds-color-text-normal)' }}
            >
              Quadro Societário & Impedimentos
            </h2>
            <span
              className="ds-font-caption font-bold px-2.5 py-0.5 tabular-nums"
              style={{
                borderRadius: 'var(--ds-radius-04)',
                backgroundColor: 'var(--ds-color-ui-background-01)',
                border: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                color: 'var(--ds-color-text-subnormal)'
              }}
            >
              {socios.length} {socios.length === 1 ? 'sócio' : 'sócios'}
            </span>
            {sociosComImpedimentoCount > 0 && (
              <span
                className="ds-font-caption font-bold px-2.5 py-0.5"
                style={{
                  borderRadius: 'var(--ds-radius-04)',
                  backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                  color: 'var(--ds-color-dialog-error)'
                }}
              >
                {sociosComImpedimentoCount}{' '}
                {sociosComImpedimentoCount === 1
                  ? 'sócio com impedimento'
                  : 'sócios com impedimento'}
              </span>
            )}
          </div>

          {socios.length >= 4 && (
            <div className="flex flex-wrap items-center" style={{ gap: 'var(--ds-spacing-03)' }}>
              <label
                className="inline-flex items-center gap-1.5 ds-font-caption font-semibold cursor-pointer select-none"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                <input
                  type="checkbox"
                  checked={socioRiskOnly}
                  onChange={(e) => setSocioRiskOnly(e.target.checked)}
                  className="ds-checkbox"
                />
                <span>Mostrar apenas com impedimentos ou PEP</span>
              </label>
              <input
                type="text"
                value={socioSearch}
                onChange={(e) => setSocioSearch(e.target.value)}
                placeholder="Buscar sócio ou CPF/CNPJ..."
                className="ds-input w-full sm:w-60"
              />
            </div>
          )}
        </div>

        {/* Tabela Compacta Rolável (max-height: 288px / max-h-72) */}
        <div className="overflow-x-auto max-h-72 overflow-y-auto socios-scroll">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10">
              <tr
                style={{
                  backgroundColor: 'var(--ds-color-ui-background-01)',
                  borderBottom: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                  color: 'var(--ds-color-text-subnormal)'
                }}
                className="ds-font-caption font-bold uppercase tracking-wider"
              >
                <th className="py-2.5 px-4">Sócio (Nome)</th>
                <th className="py-2.5 px-4 w-40">CPF / CNPJ</th>
                <th className="py-2.5 px-4 w-28 text-right">Participação</th>
                <th className="py-2.5 px-4 w-44">Observações</th>
                <th className="py-2.5 px-4 w-36 text-center">Impedimentos</th>
              </tr>
            </thead>
            <tbody className="ds-font-text-small">
              {filteredSocios.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 px-4 text-center ds-font-text-small"
                    style={{ color: 'var(--ds-color-text-subnormal)' }}
                  >
                    Nenhum sócio encontrado para o filtro aplicado.
                  </td>
                </tr>
              ) : (
                filteredSocios.map((s) => {
                  const hasImp = s.QTDE_IMPEDIMENTOS_SOCIO > 0;
                  return (
                    <tr
                      key={s.RowKey}
                      className="queue-row cursor-pointer"
                      style={{ borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
                      onClick={() => setSelectedSocioModal(s)}
                    >
                      <td
                        className="py-2.5 px-4 font-semibold"
                        style={{ color: 'var(--ds-color-text-normal)' }}
                      >
                        {s.NOME_SOCIO}
                      </td>
                      <td
                        className="py-2.5 px-4 tabular-nums"
                        style={{ color: 'var(--ds-color-text-subnormal)' }}
                      >
                        {formatDoc(s.RowKey)}
                      </td>
                      <td
                        className="py-2.5 px-4 text-right font-bold tabular-nums"
                        style={{ color: 'var(--ds-color-text-normal)' }}
                      >
                        {s.PERCENTUAL_PARTICIPACAO}%
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {s.FLAG_ADMINISTRADOR === 1 && (
                            <span
                              className="ds-font-caption font-bold px-2 py-0.5"
                              style={{
                                borderRadius: 'var(--ds-radius-04)',
                                backgroundColor: 'var(--ds-color-action)',
                                color: 'var(--ds-color-action-light)'
                              }}
                            >
                              Adm
                            </span>
                          )}
                          {s.FLAG_SOCIO_PEP === 1 && (
                            <span
                              className="ds-font-caption font-bold px-2 py-0.5"
                              style={{
                                borderRadius: 'var(--ds-radius-04)',
                                backgroundColor: 'var(--ds-color-dialog-accent-highlight)',
                                color: 'var(--ds-color-dialog-accent)'
                              }}
                            >
                              PEP
                            </span>
                          )}
                          {s.FLAG_ADMINISTRADOR !== 1 && s.FLAG_SOCIO_PEP !== 1 && (
                            <span
                              className="ds-font-caption"
                              style={{ color: 'var(--ds-color-text-subnormal)' }}
                            >
                              Sócio
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span
                          className="inline-flex items-center justify-center min-w-[28px] px-2.5 py-0.5 ds-font-caption font-bold tabular-nums"
                          style={{
                            borderRadius: 'var(--ds-radius-04)',
                            backgroundColor: hasImp
                              ? 'var(--ds-color-dialog-error-highlight)'
                              : 'var(--ds-color-ui-background-01)',
                            color: hasImp
                              ? 'var(--ds-color-dialog-error)'
                              : 'var(--ds-color-text-subnormal)',
                            border: hasImp
                              ? 'var(--ds-border-01) var(--ds-color-dialog-error)'
                              : 'var(--ds-border-01) var(--ds-color-ui-border-01)'
                          }}
                        >
                          {s.QTDE_IMPEDIMENTOS_SOCIO}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOCO INFERIOR: LISTA DE ALERTAS DA FILA (alertas_tratados)         */}
      {/* =================================================================== */}
      <section className="ds-card overflow-hidden">
        <div
          style={{
            padding: 'var(--ds-padding-medium)',
            borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)'
          }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-center flex-wrap" style={{ gap: 'var(--ds-spacing-03)' }}>
            <h2
              className="ds-font-label-small uppercase tracking-wider"
              style={{ color: 'var(--ds-color-text-normal)' }}
            >
              Alertas da Fila
            </h2>
            <span
              className="ds-font-caption font-bold px-2.5 py-0.5 tabular-nums"
              style={{
                borderRadius: 'var(--ds-radius-04)',
                backgroundColor: 'var(--ds-color-ui-background-01)',
                border: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                color: 'var(--ds-color-text-subnormal)'
              }}
            >
              {filteredAlertas.length} {filteredAlertas.length === 1 ? 'alerta' : 'alertas'}
            </span>
            <span
              className="ds-font-caption hidden sm:inline"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              • Clique na linha para ver detalhes completos
            </span>

            {selectedAlertRowKeys.size > 0 && (
              <div
                className="flex items-center pl-3"
                style={{
                  gap: 'var(--ds-spacing-03)',
                  borderLeft: 'var(--ds-border-01) var(--ds-color-ui-border-01)'
                }}
              >
                <span
                  className="ds-font-caption font-bold px-2.5 py-1 tabular-nums"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-action)',
                    color: 'var(--ds-color-action-light)'
                  }}
                >
                  {selectedAlertRowKeys.size}{' '}
                  {selectedAlertRowKeys.size === 1 ? 'selecionado' : 'selecionados'}
                </span>
                <button
                  type="button"
                  onClick={() => openCloseModal(Array.from(selectedAlertRowKeys), 'GOOD')}
                  className="ds-font-caption font-bold px-3 py-1.5 transition-colors cursor-pointer"
                  style={{
                    borderRadius: 'var(--ds-radius-03)',
                    backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                    color: 'var(--ds-color-text-normal)',
                    border: 'var(--ds-border-01) var(--ds-color-dialog-success)'
                  }}
                >
                  Encerrar como Good
                </button>
                <button
                  type="button"
                  onClick={() => openCloseModal(Array.from(selectedAlertRowKeys), 'FRAUDE')}
                  className="ds-font-caption font-bold px-3 py-1.5 transition-colors cursor-pointer"
                  style={{
                    borderRadius: 'var(--ds-radius-03)',
                    backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                    color: 'var(--ds-color-dialog-error)',
                    border: 'var(--ds-border-01) var(--ds-color-dialog-error)'
                  }}
                >
                  Encerrar como Fraude
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center" style={{ gap: 'var(--ds-spacing-03)' }}>
            <input
              type="text"
              value={alertSearch}
              onChange={(e) => setAlertSearch(e.target.value)}
              placeholder="Buscar bandeira, BIN, final, terminal..."
              className="ds-input w-full sm:w-56"
            />
            <select
              value={alertStatusFilter}
              onChange={(e) => setAlertStatusFilter(e.target.value)}
              className="ds-input"
            >
              <option value="all">Todos os status</option>
              <option value="AGUARDANDO_TRATAMENTO">Aguardando Tratamento</option>
              <option value="GOOD">Good</option>
              <option value="FRAUDE">Fraude</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--ds-color-ui-background-01)',
                  borderBottom: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                  color: 'var(--ds-color-text-subnormal)'
                }}
                className="ds-font-caption font-bold uppercase tracking-wider"
              >
                <th className="py-3 px-4 w-10 text-center">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    title="Selecionar alertas desta fila"
                    className="ds-checkbox"
                  />
                </th>
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-4">Cartão & Bandeira</th>
                <th className="py-3 px-4">Autorização</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Observações</th>
                <th className="py-3 px-4 text-right">Classificação</th>
              </tr>
            </thead>
            <tbody className="ds-font-text-small">
              {filteredAlertas.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 px-4 text-center ds-font-text-small"
                    style={{ color: 'var(--ds-color-text-subnormal)' }}
                  >
                    Nenhum alerta encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredAlertas.map((a) => {
                  const isChecked = selectedAlertRowKeys.has(a.RowKey);
                  return (
                    <tr
                      key={a.RowKey}
                      className="queue-row cursor-pointer"
                      style={{ borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
                      onClick={() => setSelectedAlertModal(a)}
                    >
                      <td
                        className="py-3 px-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => toggleAlertSelection(a.RowKey, e.target.checked)}
                          className="ds-checkbox"
                        />
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        <div
                          className="font-semibold"
                          style={{ color: 'var(--ds-color-text-normal)' }}
                        >
                          {formatDateBr(a.data_formatada)}
                        </div>
                        <div
                          className="ds-font-caption"
                          style={{ color: 'var(--ds-color-text-subnormal)' }}
                        >
                          {formatHora(a.hora_formatada)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div
                          className="font-semibold"
                          style={{ color: 'var(--ds-color-text-normal)' }}
                        >
                          {a.bandeira_cartao}
                        </div>
                        <div
                          className="ds-font-caption tabular-nums"
                          style={{ color: 'var(--ds-color-text-subnormal)' }}
                        >
                          BIN {a.BIN} • Final {a.final_cartao}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {a.transac_aprovada ? (
                          <span
                            className="ds-font-caption font-bold px-2 py-0.5"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                              color: 'var(--ds-color-text-normal)'
                            }}
                          >
                            Aprovada
                          </span>
                        ) : (
                          <span
                            className="ds-font-caption font-bold px-2 py-0.5"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: 'var(--ds-color-dialog-default-highlight)',
                              color: 'var(--ds-color-dialog-default)'
                            }}
                          >
                            Negada
                          </span>
                        )}
                      </td>
                      <td
                        className="py-3 px-4 text-right font-bold tabular-nums"
                        style={{ color: 'var(--ds-color-text-normal)' }}
                      >
                        {formatBrl(a.valor_transac)}
                      </td>
                      <td className="py-3 px-4">
                        {a.status_tratamento === 'AGUARDANDO_TRATAMENTO' ? (
                          <span
                            className="inline-flex px-2.5 py-0.5 ds-font-caption font-bold"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: 'var(--ds-color-dialog-warning-highlight)',
                              color: 'var(--ds-color-text-normal)',
                              border: 'var(--ds-border-01) var(--ds-color-dialog-warning)'
                            }}
                          >
                            Pendente
                          </span>
                        ) : a.status_tratamento === 'GOOD' ? (
                          <span
                            className="inline-flex px-2.5 py-0.5 ds-font-caption font-bold"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                              color: 'var(--ds-color-text-normal)',
                              border: 'var(--ds-border-01) var(--ds-color-dialog-success)'
                            }}
                          >
                            Good
                          </span>
                        ) : (
                          <span
                            className="inline-flex px-2.5 py-0.5 ds-font-caption font-bold"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                              color: 'var(--ds-color-dialog-error)',
                              border: 'var(--ds-border-01) var(--ds-color-dialog-error)'
                            }}
                          >
                            Fraude
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {a.observacoes?.trim() ? (
                          <span
                            className="ds-font-caption line-clamp-1 max-w-[220px]"
                            title={a.observacoes}
                            style={{ color: 'var(--ds-color-text-normal)' }}
                          >
                            {a.observacoes}
                          </span>
                        ) : (
                          <span
                            className="ds-font-caption"
                            style={{ color: 'var(--ds-color-text-placeholder)' }}
                          >
                            —
                          </span>
                        )}
                      </td>
                      <td
                        className="py-3 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openCloseModal([a.RowKey], 'GOOD')}
                            className="ds-font-caption font-bold px-2.5 py-1 cursor-pointer"
                            style={{
                              borderRadius: 'var(--ds-radius-03)',
                              backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                              color: 'var(--ds-color-text-normal)',
                              border: 'var(--ds-border-01) var(--ds-color-dialog-success)'
                            }}
                          >
                            Good
                          </button>
                          <button
                            type="button"
                            onClick={() => openCloseModal([a.RowKey], 'FRAUDE')}
                            className="ds-font-caption font-bold px-2.5 py-1 cursor-pointer"
                            style={{
                              borderRadius: 'var(--ds-radius-03)',
                              backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                              color: 'var(--ds-color-dialog-error)',
                              border: 'var(--ds-border-01) var(--ds-color-dialog-error)'
                            }}
                          >
                            Fraude
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modais */}
      <SocioDetailModal
        socio={selectedSocioModal}
        onClose={() => setSelectedSocioModal(null)}
      />

      <AlertDetailModal
        alerta={selectedAlertModal}
        onClose={() => setSelectedAlertModal(null)}
        onClassify={(rowKey, status) => openCloseModal([rowKey], status)}
      />

      <CloseAlertModal
        isOpen={closeModalOpen}
        targetRowKeys={pendingCloseRowKeys}
        targetStatus={pendingCloseStatus}
        submitting={submittingClose}
        onCancel={() => setCloseModalOpen(false)}
        onConfirm={(obs) => void handleConfirmClose(obs)}
      />
    </div>
  );
}
