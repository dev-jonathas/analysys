import { useMemo, useState } from 'react';
import { formatDecimal, formatInt } from '../utils/formatters';

const BAR_COLORS = [
  'var(--ds-color-action)',
  'var(--ds-color-dialog-success)',
  'var(--ds-color-dialog-accent)',
  'var(--ds-color-ui-01)',
  'var(--ds-color-dialog-warning)'
];

const TOP_LIMIT = 5;

export function BinBarChart({ distribuicao }: { distribuicao?: Record<string, number> | null }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  const sortedEntries = useMemo(
    () =>
      Object.entries(distribuicao ?? {})
        .filter(([, val]) => Number(val) > 0)
        .sort((a, b) => b[1] - a[1]),
    [distribuicao]
  );

  const topEntries = useMemo(() => sortedEntries.slice(0, TOP_LIMIT), [sortedEntries]);
  const total = useMemo(() => sortedEntries.reduce((acc, [, v]) => acc + v, 0), [sortedEntries]);
  const topTotal = useMemo(() => topEntries.reduce((acc, [, v]) => acc + v, 0), [topEntries]);
  const maxVal = Math.max(1, sortedEntries[0]?.[1] ?? 1);
  const hasMore = sortedEntries.length > TOP_LIMIT;

  const filteredModalEntries = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return sortedEntries;
    return sortedEntries.filter(([label]) => label.toLowerCase().includes(term));
  }, [sortedEntries, search]);

  const openModal = () => {
    if (sortedEntries.length === 0) return;
    setSearch('');
    setModalOpen(true);
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={openModal}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openModal();
          }
        }}
        className="ds-subcard p-3.5 cursor-pointer transition-colors hover:border-[var(--ds-color-action)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-color-action-focus)]"
        title="Clique para visualizar todos os tipos de BIN"
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span
            className="ds-font-caption font-bold uppercase tracking-wider"
            style={{ color: 'var(--ds-color-text-normal)' }}
          >
            Distribuição BIN 90 Dias
          </span>
          <span
            className="ds-font-caption tabular-nums"
            style={{ color: 'var(--ds-color-text-subnormal)' }}
          >
            Total: {formatInt(total)} transações
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className="ds-font-caption"
            style={{ color: 'var(--ds-color-text-subnormal)' }}
          >
            {hasMore
              ? `Exibindo os ${TOP_LIMIT} mais usados de ${sortedEntries.length} tipos`
              : `${sortedEntries.length} ${sortedEntries.length === 1 ? 'tipo registrado' : 'tipos registrados'}`}
          </span>
          {sortedEntries.length > 0 && (
            <span
              className="ds-font-caption font-semibold inline-flex items-center gap-1"
              style={{ color: 'var(--ds-color-action)' }}
            >
              {hasMore ? `Ver todos (${sortedEntries.length})` : 'Expandir'}
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </span>
          )}
        </div>

        <div
          className="h-36 flex items-end justify-around pt-5 pb-1 px-2"
          style={{
            gap: 'var(--ds-spacing-03)',
            borderBottom: 'var(--ds-border-01) var(--ds-color-ui-border-01)'
          }}
        >
          {topEntries.map(([label, val], idx) => {
            const pct = Math.max(8, Math.round((val / maxVal) * 100));
            const color = BAR_COLORS[idx % BAR_COLORS.length];
            return (
              <div key={label} className="flex-1 min-w-0 flex flex-col items-center justify-end h-full">
                <span
                  className="ds-font-caption font-bold tabular-nums mb-1"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatInt(val)}
                </span>
                <div
                  className="bar-fill w-full max-w-[44px]"
                  style={{
                    height: `${pct}%`,
                    backgroundColor: color,
                    borderRadius: 'var(--ds-radius-03) var(--ds-radius-03) 0 0'
                  }}
                  title={`${label}: ${formatInt(val)}`}
                />
              </div>
            );
          })}
        </div>

        <div
          className="flex items-start justify-around pt-2 px-2 text-center"
          style={{ gap: 'var(--ds-spacing-03)' }}
        >
          {topEntries.map(([label]) => (
            <div
              key={label}
              className="flex-1 min-w-0 ds-font-caption leading-tight line-clamp-2"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
              title={label}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Modal Dedicado: Todos os BINs (Gráfico de Barras Horizontais Ordenadas) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(38, 40, 51, 0.56)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Distribuição Completa de BINs — Últimos 90 Dias"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="ds-card max-w-3xl w-full overflow-hidden flex flex-col max-h-[85vh]"
            style={{ boxShadow: 'var(--ds-shadow-04)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabeçalho do Modal */}
            <div
              className="px-5 py-3.5 flex items-center justify-between shrink-0"
              style={{
                backgroundColor: 'var(--ds-color-ui-01)',
                color: 'var(--ds-color-text-light)'
              }}
            >
              <div>
                <span
                  className="ds-font-caption uppercase tracking-wider block"
                  style={{ color: 'var(--ds-color-text-sub-light)' }}
                >
                  Estatísticas — Últimos 90 Dias
                </span>
                <h3 className="ds-font-label-medium">
                  Distribuição Completa de BINs ({sortedEntries.length}{' '}
                  {sortedEntries.length === 1 ? 'tipo' : 'tipos'})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-white/80 hover:text-white text-lg font-bold px-2 cursor-pointer"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            {/* Resumo + Busca */}
            <div
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0"
              style={{
                backgroundColor: 'var(--ds-color-ui-background-01)',
                borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)'
              }}
            >
              <div className="flex flex-wrap items-center gap-3 ds-font-caption tabular-nums">
                <span style={{ color: 'var(--ds-color-text-subnormal)' }}>
                  Total:{' '}
                  <strong style={{ color: 'var(--ds-color-text-normal)' }}>
                    {formatInt(total)} transações
                  </strong>
                </span>
                {hasMore && total > 0 && (
                  <span style={{ color: 'var(--ds-color-text-subnormal)' }}>
                    • Top 5 representam{' '}
                    <strong style={{ color: 'var(--ds-color-action)' }}>
                      {formatDecimal((topTotal / total) * 100, 1)}%
                    </strong>
                  </span>
                )}
              </div>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar bandeira ou modalidade..."
                className="ds-input w-full sm:w-64"
              />
            </div>

            {/* Lista com Barras Horizontais Proporcionais */}
            <div className="p-5 overflow-y-auto socios-scroll space-y-2.5 flex-1">
              {filteredModalEntries.length === 0 ? (
                <p
                  className="py-8 text-center ds-font-text-small"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  Nenhum tipo de BIN encontrado para o filtro aplicado.
                </p>
              ) : (
                filteredModalEntries.map(([label, val]) => {
                  const rank = sortedEntries.findIndex(([k]) => k === label);
                  const widthPct = Math.max(2, (val / maxVal) * 100);
                  const sharePct = total > 0 ? (val / total) * 100 : 0;
                  const barColor =
                    rank < TOP_LIMIT
                      ? BAR_COLORS[rank % BAR_COLORS.length]
                      : 'var(--ds-color-ui-border-01)';

                  return (
                    <div key={label} className="space-y-1">
                      <div className="flex items-center justify-between gap-3 ds-font-caption">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-6 text-right font-bold tabular-nums shrink-0"
                            style={{ color: 'var(--ds-color-text-subnormal)' }}
                          >
                            #{rank + 1}
                          </span>
                          <span
                            className="font-semibold truncate"
                            style={{ color: 'var(--ds-color-text-normal)' }}
                            title={label}
                          >
                            {label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span
                            className="font-bold"
                            style={{ color: 'var(--ds-color-text-normal)' }}
                          >
                            {formatInt(val)}
                          </span>
                          <span
                            className="w-12 text-right"
                            style={{ color: 'var(--ds-color-text-subnormal)' }}
                          >
                            ({formatDecimal(sharePct, 1)}%)
                          </span>
                        </div>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden"
                        style={{
                          backgroundColor: 'var(--ds-color-ui-background-01)',
                          borderRadius: 'var(--ds-radius-04)'
                        }}
                      >
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: barColor,
                            borderRadius: 'var(--ds-radius-04)'
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Rodapé do Modal */}
            <div
              className="px-5 py-3 flex items-center justify-between shrink-0"
              style={{
                backgroundColor: 'var(--ds-color-ui-background-01)',
                borderTop: 'var(--ds-border-01) var(--ds-color-ui-divider)'
              }}
            >
              <span
                className="ds-font-caption tabular-nums"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Exibindo {filteredModalEntries.length} de {sortedEntries.length} tipos
              </span>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="ds-btn-primary"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
