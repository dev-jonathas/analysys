import type { SocioEntity } from '../types/fraude';
import { formatDoc } from '../utils/formatters';

interface Props {
  socio: SocioEntity | null;
  onClose: () => void;
}

export function SocioDetailModal({ socio, onClose }: Props) {
  if (!socio) return null;

  const itens = (socio.IMPEDIMENTOS_SOCIO ?? '')
    .split(',')
    .map((i) => i.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(38, 40, 51, 0.56)' }}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="ds-card max-w-lg w-full overflow-hidden"
        style={{ boxShadow: 'var(--ds-shadow-04)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-3.5 flex items-center justify-between"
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
              Quadro Societário
            </span>
            <h3 className="ds-font-label-medium">{socio.NOME_SOCIO}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white text-lg font-bold px-2 cursor-pointer"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        <div style={{ padding: 'var(--ds-padding-large)' }} className="space-y-4">
          <div
            className="grid grid-cols-2 sm:grid-cols-3 ds-font-text-small"
            style={{ gap: 'var(--ds-spacing-03)' }}
          >
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                CPF / CNPJ
              </span>
              <span className="font-bold tabular-nums">{formatDoc(socio.RowKey)}</span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Participação
              </span>
              <span className="font-bold tabular-nums">{socio.PERCENTUAL_PARTICIPACAO}%</span>
            </div>
            <div className="ds-subcard p-2.5 col-span-2 sm:col-span-1">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Pessoa Fiscal
              </span>
              <span className="font-bold">
                {socio.IND_PESSOA_FISCAL_SOCIO === 'F' ? 'Pessoa Física (F)' : 'Pessoa Jurídica (J)'}
              </span>
            </div>
          </div>

          <div>
            <span
              className="block ds-font-caption font-bold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Observações / Qualificação
            </span>
            <div className="flex flex-wrap gap-2">
              {socio.FLAG_ADMINISTRADOR === 1 && (
                <span
                  className="ds-font-caption font-bold px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-action)',
                    color: 'var(--ds-color-action-light)'
                  }}
                >
                  Administrador
                </span>
              )}
              {socio.FLAG_SOCIO_PEP === 1 && (
                <span
                  className="ds-font-caption font-bold px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-accent-highlight)',
                    color: 'var(--ds-color-dialog-accent)'
                  }}
                >
                  Pessoa Politicamente Exposta (PEP)
                </span>
              )}
              {socio.FLAG_ADMINISTRADOR !== 1 && socio.FLAG_SOCIO_PEP !== 1 && (
                <span
                  className="ds-font-caption px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-ui-background-01)',
                    color: 'var(--ds-color-text-subnormal)'
                  }}
                >
                  Sócio Cotista / Acionista
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span
                className="ds-font-caption font-bold uppercase tracking-wider"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Impedimentos Registrados
              </span>
              {socio.QTDE_IMPEDIMENTOS_SOCIO > 0 ? (
                <span
                  className="ds-font-caption font-bold px-2 py-0.5 tabular-nums"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                    color: 'var(--ds-color-dialog-error)'
                  }}
                >
                  {socio.QTDE_IMPEDIMENTOS_SOCIO}{' '}
                  {socio.QTDE_IMPEDIMENTOS_SOCIO === 1 ? 'impedimento' : 'impedimentos'}
                </span>
              ) : (
                <span
                  className="ds-font-caption font-bold px-2 py-0.5 tabular-nums"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                    color: 'var(--ds-color-text-normal)'
                  }}
                >
                  0 impedimentos
                </span>
              )}
            </div>

            <div className="space-y-2">
              {socio.QTDE_IMPEDIMENTOS_SOCIO > 0 && itens.length > 0 ? (
                itens.map((item) => (
                  <div
                    key={item}
                    className="px-3 py-2 flex items-center gap-2 ds-font-text-small font-semibold"
                    style={{
                      borderRadius: 'var(--ds-radius-03)',
                      backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                      border: 'var(--ds-border-01) var(--ds-color-dialog-error)',
                      color: 'var(--ds-color-dialog-error)'
                    }}
                  >
                    <span>•</span>
                    <span>{item}</span>
                  </div>
                ))
              ) : (
                <div
                  className="px-3 py-2.5 ds-font-text-small"
                  style={{
                    borderRadius: 'var(--ds-radius-03)',
                    backgroundColor: 'var(--ds-color-ui-background-01)',
                    color: 'var(--ds-color-text-subnormal)'
                  }}
                >
                  Nenhum impedimento ativo registrado para este sócio.
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className="px-5 py-3 flex justify-end"
          style={{
            backgroundColor: 'var(--ds-color-ui-background-01)',
            borderTop: 'var(--ds-border-01) var(--ds-color-ui-divider)'
          }}
        >
          <button type="button" onClick={onClose} className="ds-btn-primary">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
