import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import type { FilaResumoDto } from '../types/fraude';

type SortCol = 'posicao' | 'data' | 'hora' | 'comercio' | 'preClassificacao' | 'alertas';
type SortDir = 'asc' | 'desc';

interface RankedFila extends FilaResumoDto {
  posicao: number;
  resolvedScore: number;
  resolvedPreClass: 'FRAUDE' | 'GOOD';
}

export function FilasPage() {
  const { dataService, syncVersion } = useAppContext();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allQueues, setAllQueues] = useState<FilaResumoDto[]>([]);

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [volumeFilter, setVolumeFilter] = useState('all');
  const [sortCol, setSortCol] = useState<SortCol>('posicao');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    dataService
      .getFilasPendentes()
      .then((data) => {
        if (!active) return;
        setAllQueues(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar filas pendentes.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dataService, syncVersion]);

  const uniqueDates = useMemo(() => {
    const set = new Set(allQueues.map((q) => q.dataFormatada).filter((d) => d && d !== '—'));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allQueues]);

  useEffect(() => {
    if (dateFilter !== 'all' && !uniqueDates.includes(dateFilter)) {
      setDateFilter('all');
    }
  }, [dateFilter, uniqueDates]);

  // Calcula posição relativa dinamicamente dentre todas as filas em aberto, com base no score (0-100)
  const rankedQueues = useMemo<RankedFila[]>(() => {
    const orderedByScore = [...allQueues].sort((a, b) => {
      const scoreA = a.scoreFraude ?? a.score_fraude ?? 0;
      const scoreB = b.scoreFraude ?? b.score_fraude ?? 0;
      if (scoreB !== scoreA) return scoreB - scoreA;
      if (b.alertasPendentes !== a.alertasPendentes) return b.alertasPendentes - a.alertasPendentes;
      return a.merchantId.localeCompare(b.merchantId);
    });

    return orderedByScore.map((q, idx) => {
      const resolvedScore = q.scoreFraude ?? q.score_fraude ?? 0;
      const resolvedPreClass =
        q.preClassificacao ?? q.pre_classificacao ?? (resolvedScore >= 50 ? 'FRAUDE' : 'GOOD');
      return {
        ...q,
        posicao: idx + 1,
        resolvedScore,
        resolvedPreClass
      };
    });
  }, [allQueues]);

  const processedQueues = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = rankedQueues.filter((q) => {
      const matchText =
        !term ||
        q.comercio.toLowerCase().includes(term) ||
        q.merchantId.toLowerCase().includes(term);

      const matchDate = dateFilter === 'all' || q.dataFormatada === dateFilter;

      let matchVol = true;
      if (volumeFilter === 'high') matchVol = q.alertasPendentes >= 6;
      else if (volumeFilter === 'medium')
        matchVol = q.alertasPendentes >= 4 && q.alertasPendentes <= 5;
      else if (volumeFilter === 'low')
        matchVol = q.alertasPendentes >= 1 && q.alertasPendentes <= 3;

      return matchText && matchDate && matchVol;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortCol === 'posicao') {
        cmp = a.posicao - b.posicao;
      } else if (sortCol === 'data') {
        cmp = `${a.dataIso} ${a.horaFormatada}`.localeCompare(`${b.dataIso} ${b.horaFormatada}`);
      } else if (sortCol === 'hora') {
        cmp = a.horaFormatada.localeCompare(b.horaFormatada);
      } else if (sortCol === 'comercio') {
        cmp = a.comercio.localeCompare(b.comercio, 'pt-BR');
      } else if (sortCol === 'preClassificacao') {
        cmp = a.resolvedPreClass.localeCompare(b.resolvedPreClass);
        if (cmp === 0) cmp = a.posicao - b.posicao;
      } else {
        cmp = a.alertasPendentes - b.alertasPendentes;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rankedQueues, search, dateFilter, volumeFilter, sortCol, sortDir]);

  const totalAlertasFiltrados = useMemo(
    () => processedQueues.reduce((sum, q) => sum + q.alertasPendentes, 0),
    [processedQueues]
  );

  const totalPages = Math.max(1, Math.ceil(processedQueues.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const displayFrom = processedQueues.length === 0 ? 0 : startIdx + 1;
  const displayTo = Math.min(startIdx + pageSize, processedQueues.length);
  const pageItems = processedQueues.slice(startIdx, startIdx + pageSize);

  const handleToggleSort = (col: SortCol) => {
    if (sortCol === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir(col === 'alertas' ? 'desc' : 'asc');
    }
  };

  const getSortIndicator = (col: SortCol) => {
    if (sortCol !== col) return '↕';
    return sortDir === 'asc' ? '↑' : '↓';
  };

  const getSortColor = (col: SortCol) =>
    sortCol === col ? 'var(--ds-color-action)' : 'var(--ds-color-text-subnormal)';

  const resetFilters = () => {
    setSearch('');
    setDateFilter('all');
    setVolumeFilter('all');
    setCurrentPage(1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ds-spacing-04)' }}>
      <section className="ds-card overflow-hidden">
        {/* Barra de Filtros */}
        <div
          style={{
            padding: 'var(--ds-padding-medium)',
            borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)',
            backgroundColor: 'var(--ds-color-ui-surface)'
          }}
        >
          <div
            className="grid grid-cols-1 md:grid-cols-12 items-end"
            style={{ gap: 'var(--ds-spacing-03)' }}
          >
            <div className="md:col-span-5">
              <label
                htmlFor="filterComercio"
                className="block ds-font-caption font-semibold uppercase tracking-wider mb-1"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Comércio / Merchant ID
              </label>
              <div className="relative">
                <input
                  id="filterComercio"
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Buscar por nome do comércio ou Merchant ID..."
                  className="ds-input w-full pl-9 pr-8"
                />
                <svg
                  className="w-4 h-4 absolute left-3 top-2.5"
                  style={{ color: 'var(--ds-color-text-placeholder)' }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
                  />
                </svg>
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCurrentPage(1);
                    }}
                    className="absolute right-2.5 top-2 text-xs cursor-pointer"
                    style={{ color: 'var(--ds-color-text-subnormal)' }}
                    title="Limpar busca"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="filterData"
                className="block ds-font-caption font-semibold uppercase tracking-wider mb-1"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Data
              </label>
              <select
                id="filterData"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="ds-input w-full"
              >
                <option value="all">Todas as datas</option>
                {uniqueDates.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="filterVolume"
                className="block ds-font-caption font-semibold uppercase tracking-wider mb-1"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Alertas Pendentes
              </label>
              <select
                id="filterVolume"
                value={volumeFilter}
                onChange={(e) => {
                  setVolumeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="ds-input w-full"
              >
                <option value="all">Todos</option>
                <option value="high">Crítico (6+)</option>
                <option value="medium">Moderado (4–5)</option>
                <option value="low">Baixo (1–3)</option>
              </select>
            </div>

            <div
              className="md:col-span-2 flex flex-col items-end"
              style={{ gap: 'var(--ds-spacing-02)' }}
            >
              <span
                className="ds-font-caption font-semibold tabular-nums"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                {processedQueues.length} {processedQueues.length === 1 ? 'fila' : 'filas'} •{' '}
                {totalAlertasFiltrados} {totalAlertasFiltrados === 1 ? 'alerta' : 'alertas'}
              </span>
              <button type="button" onClick={resetFilters} className="ds-btn-neutral w-full">
                Limpar filtros
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div
            className="py-12 px-4 text-center ds-font-text-small"
            style={{ color: 'var(--ds-color-text-subnormal)' }}
          >
            Carregando filas pendentes...
          </div>
        ) : error ? (
          <div className="py-12 px-4 text-center">
            <p
              className="ds-font-label-medium"
              style={{ color: 'var(--ds-color-dialog-error)' }}
            >
              Não foi possível carregar as filas
            </p>
            <p
              className="ds-font-text-small mt-1"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              {error}
            </p>
          </div>
        ) : (
          <>
            {/* Tabela Principal de Filas */}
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
                    <th className="py-3 px-4 w-24">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('posicao')}
                        className="sort-btn inline-flex items-center gap-1.5 font-bold uppercase tracking-wider cursor-pointer"
                        title="Posição relativa de prioridade dentre as filas em aberto"
                      >
                        Posição{' '}
                        <span style={{ color: getSortColor('posicao') }}>
                          {getSortIndicator('posicao')}
                        </span>
                      </button>
                    </th>
                    <th className="py-3 px-5 w-32">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('data')}
                        className="sort-btn inline-flex items-center gap-1.5 font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Data <span style={{ color: getSortColor('data') }}>{getSortIndicator('data')}</span>
                      </button>
                    </th>
                    <th className="py-3 px-5 w-24">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('hora')}
                        className="sort-btn inline-flex items-center gap-1.5 font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Hora <span style={{ color: getSortColor('hora') }}>{getSortIndicator('hora')}</span>
                      </button>
                    </th>
                    <th className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('comercio')}
                        className="sort-btn inline-flex items-center gap-1.5 font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Comércio{' '}
                        <span style={{ color: getSortColor('comercio') }}>
                          {getSortIndicator('comercio')}
                        </span>
                      </button>
                    </th>
                    <th className="py-3 px-5 w-44">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('preClassificacao')}
                        className="sort-btn inline-flex items-center gap-1.5 font-bold uppercase tracking-wider cursor-pointer"
                        title="Pré-classificação sugerida por IA"
                      >
                        <svg
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: 'var(--ds-color-dialog-accent)' }}
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                        </svg>
                        Pré-classificação{' '}
                        <span style={{ color: getSortColor('preClassificacao') }}>
                          {getSortIndicator('preClassificacao')}
                        </span>
                      </button>
                    </th>
                    <th className="py-3 px-5 w-44 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('alertas')}
                        className="sort-btn inline-flex items-center justify-end gap-1.5 font-bold uppercase tracking-wider ml-auto cursor-pointer"
                      >
                        Alertas Pendentes{' '}
                        <span style={{ color: getSortColor('alertas') }}>
                          {getSortIndicator('alertas')}
                        </span>
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="ds-font-text-small">
                  {pageItems.map((q) => {
                    const isCritical = q.alertasPendentes >= 6;
                    const isFraudPre = q.resolvedPreClass === 'FRAUDE';
                    return (
                      <tr
                        key={q.merchantId}
                        className="queue-row cursor-pointer"
                        style={{ borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
                        onClick={() => navigate(`/fila/${q.merchantId}`)}
                      >
                        <td className="py-3.5 px-4 tabular-nums">
                          <span
                            className="inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 ds-font-caption font-bold"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: 'var(--ds-color-ui-background-01)',
                              border: 'var(--ds-border-01) var(--ds-color-ui-divider)',
                              color:
                                q.posicao <= 3
                                  ? 'var(--ds-color-text-normal)'
                                  : 'var(--ds-color-text-subnormal)'
                            }}
                            title={`#${q.posicao} de ${rankedQueues.length} filas em aberto`}
                          >
                            #{q.posicao}
                          </span>
                        </td>
                        <td
                          className="py-3.5 px-5 tabular-nums font-semibold"
                          style={{ color: 'var(--ds-color-text-normal)' }}
                        >
                          {q.dataFormatada}
                        </td>
                        <td
                          className="py-3.5 px-5 tabular-nums"
                          style={{ color: 'var(--ds-color-text-subnormal)' }}
                        >
                          {q.horaFormatada}
                        </td>
                        <td className="py-3.5 px-5">
                          <div
                            className="font-semibold"
                            style={{ color: 'var(--ds-color-text-normal)' }}
                          >
                            {q.comercio}
                          </div>
                          <div
                            className="ds-font-caption tabular-nums"
                            style={{ color: 'var(--ds-color-text-subnormal)' }}
                          >
                            Merchant ID: {q.merchantId}
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 ds-font-caption font-semibold"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: isFraudPre
                                ? 'var(--ds-color-dialog-error-highlight)'
                                : 'var(--ds-color-dialog-success-highlight)',
                              color: isFraudPre
                                ? 'var(--ds-color-dialog-error)'
                                : 'var(--ds-color-text-normal)',
                              border: isFraudPre
                                ? 'var(--ds-border-01) rgba(199, 54, 36, 0.35)'
                                : 'var(--ds-border-01) rgba(0, 201, 179, 0.45)'
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{
                                backgroundColor: isFraudPre
                                  ? 'var(--ds-color-dialog-error)'
                                  : 'var(--ds-color-dialog-success)'
                              }}
                              aria-hidden="true"
                            />
                            {isFraudPre ? 'Fraude' : 'Good'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <span
                            className="inline-flex items-center px-3 py-1 ds-font-caption font-bold tabular-nums"
                            style={{
                              borderRadius: 'var(--ds-radius-04)',
                              backgroundColor: isCritical
                                ? 'var(--ds-color-dialog-accent-highlight)'
                                : 'var(--ds-color-dialog-warning-highlight)',
                              color: isCritical
                                ? 'var(--ds-color-dialog-accent)'
                                : 'var(--ds-color-text-normal)',
                              border: isCritical
                                ? 'var(--ds-border-01) var(--ds-color-dialog-accent)'
                                : 'var(--ds-border-01) var(--ds-color-dialog-warning)'
                            }}
                          >
                            {q.alertasPendentes} {q.alertasPendentes === 1 ? 'alerta' : 'alertas'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Estado Vazio */}
            {processedQueues.length === 0 && (
              <div className="py-12 px-4 text-center">
                <p
                  className="ds-font-label-medium"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  Nenhuma fila pendente encontrada
                </p>
                <p
                  className="ds-font-text-small mt-1"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Ajuste os filtros ou limpe a busca para visualizar todas as filas.
                </p>
                <button type="button" onClick={resetFilters} className="ds-btn-primary mt-4">
                  Restaurar filtros
                </button>
              </div>
            )}

            {/* Paginação */}
            <div
              style={{
                padding: 'var(--ds-padding-small) var(--ds-padding-medium)',
                backgroundColor: 'var(--ds-color-ui-background-01)',
                borderTop: 'var(--ds-border-01) var(--ds-color-ui-border-01)'
              }}
              className="flex flex-col sm:flex-row items-center justify-between gap-3"
            >
              <div
                className="flex items-center ds-font-caption"
                style={{ gap: 'var(--ds-spacing-03)', color: 'var(--ds-color-text-subnormal)' }}
              >
                <span>
                  Exibindo {displayFrom}–{displayTo} de {processedQueues.length}{' '}
                  {processedQueues.length === 1 ? 'fila' : 'filas'}
                </span>
                <span style={{ color: 'var(--ds-color-ui-border-01)' }}>|</span>
                <label htmlFor="pageSizeSelect" className="inline-flex items-center gap-1.5">
                  <span>Linhas:</span>
                  <select
                    id="pageSizeSelect"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="ds-input py-1 px-2 text-xs font-semibold"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </label>
              </div>

              <nav
                className="inline-flex items-center"
                style={{ gap: 'var(--ds-spacing-02)' }}
                aria-label="Paginação"
              >
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={safePage <= 1}
                  className="ds-btn-neutral px-2.5 py-1.5 text-xs"
                  title="Primeira página"
                >
                  «
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                  disabled={safePage <= 1}
                  className="ds-btn-neutral px-3 py-1.5 text-xs"
                >
                  Anterior
                </button>

                <div className="inline-flex items-center" style={{ gap: 'var(--ds-spacing-02)' }}>
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setCurrentPage(p)}
                      className={`${p === safePage ? 'ds-btn-primary' : 'ds-btn-neutral'} px-3 py-1.5 text-xs tabular-nums`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                  disabled={safePage >= totalPages}
                  className="ds-btn-neutral px-3 py-1.5 text-xs"
                >
                  Próxima
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={safePage >= totalPages}
                  className="ds-btn-neutral px-2.5 py-1.5 text-xs"
                  title="Última página"
                >
                  »
                </button>
              </nav>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
