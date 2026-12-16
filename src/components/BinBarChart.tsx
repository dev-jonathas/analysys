import { formatInt } from '../utils/formatters';

const BAR_COLORS = [
  'var(--ds-color-action)',
  'var(--ds-color-dialog-success)',
  'var(--ds-color-dialog-accent)',
  'var(--ds-color-ui-01)'
];

export function BinBarChart({ distribuicao }: { distribuicao?: Record<string, number> | null }) {
  const entries = Object.entries(distribuicao ?? {});
  const total = entries.reduce((acc, [, v]) => acc + v, 0);
  const maxVal = Math.max(1, ...entries.map(([, v]) => v));

  return (
    <div className="ds-subcard p-3.5">
      <div className="flex items-center justify-between mb-3">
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

      <div
        className="h-36 flex items-end justify-around pt-5 pb-1 px-2"
        style={{
          gap: 'var(--ds-spacing-04)',
          borderBottom: 'var(--ds-border-01) var(--ds-color-ui-border-01)'
        }}
      >
        {entries.map(([label, val], idx) => {
          const pct = Math.max(8, Math.round((val / maxVal) * 100));
          const color = BAR_COLORS[idx % BAR_COLORS.length];
          return (
            <div key={label} className="flex-1 flex flex-col items-center justify-end h-full">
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
        style={{ gap: 'var(--ds-spacing-04)' }}
      >
        {entries.map(([label]) => (
          <div
            key={label}
            className="flex-1 ds-font-caption leading-tight"
            style={{ color: 'var(--ds-color-text-subnormal)' }}
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
