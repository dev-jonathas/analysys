import type { AlertaEntity } from '../types/fraude';
import { formatBrl, formatDateBr, formatDoc, formatHora } from '../utils/formatters';

interface Props {
  alerta: AlertaEntity | null;
  onClose: () => void;
  onClassify: (rowKey: string, status: 'GOOD' | 'FRAUDE') => void;
}

export function AlertDetailModal({ alerta, onClose, onClassify }: Props) {
  if (!alerta) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(38, 40, 51, 0.56)' }}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="ds-card max-w-2xl w-full overflow-hidden"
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
              Detalhamento do Alerta (Azure Data Tables)
            </span>
            <h3 className="ds-font-label-medium tabular-nums">
              Alerta #{alerta.RowKey} — {alerta.comercio_desc}
            </h3>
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
            className="flex flex-wrap items-center justify-between gap-2 pb-3"
            style={{ borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
          >
            <div className="flex items-center gap-2">
              {alerta.status_tratamento === 'AGUARDANDO_TRATAMENTO' ? (
                <span
                  className="ds-font-caption font-bold px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-warning-highlight)',
                    color: 'var(--ds-color-text-normal)'
                  }}
                >
                  AGUARDANDO TRATAMENTO
                </span>
              ) : alerta.status_tratamento === 'GOOD' ? (
                <span
                  className="ds-font-caption font-bold px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                    color: 'var(--ds-color-text-normal)'
                  }}
                >
                  GOOD (LEGÍTIMA)
                </span>
              ) : (
                <span
                  className="ds-font-caption font-bold px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                    color: 'var(--ds-color-dialog-error)'
                  }}
                >
                  FRAUDE CONFIRMADA
                </span>
              )}

              {alerta.transac_aprovada ? (
                <span
                  className="ds-font-caption font-bold px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                    color: 'var(--ds-color-text-normal)'
                  }}
                >
                  Transação Aprovada
                </span>
              ) : (
                <span
                  className="ds-font-caption font-bold px-2.5 py-1"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-default-highlight)',
                    color: 'var(--ds-color-dialog-default)'
                  }}
                >
                  Transação Negada
                </span>
              )}
            </div>
            <div className="text-right">
              <span
                className="ds-font-caption block"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Valor da Transação
              </span>
              <span
                className="ds-font-subtitle tabular-nums"
                style={{ color: 'var(--ds-color-text-normal)' }}
              >
                {formatBrl(alerta.valor_transac)}
              </span>
            </div>
          </div>

          <div
            className="grid grid-cols-2 sm:grid-cols-3 ds-font-text-small"
            style={{ gap: 'var(--ds-spacing-03)' }}
          >
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                RowKey (ID Alerta)
              </span>
              <span className="font-bold tabular-nums">{alerta.RowKey}</span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                PartitionKey (Merchant)
              </span>
              <span className="font-bold tabular-nums">{alerta.PartitionKey}</span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Documento Cliente
              </span>
              <span className="font-bold tabular-nums">{formatDoc(alerta.documento_cliente)}</span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Data / Hora Ocorrência
              </span>
              <span className="font-bold tabular-nums">
                {formatDateBr(alerta.data_formatada)} às {formatHora(alerta.hora_formatada)}
              </span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                ID Terminal (Maquininha)
              </span>
              <span className="font-bold tabular-nums">{alerta.ID_Terminal}</span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Regra FAST / Entry Mode
              </span>
              <span className="font-bold tabular-nums">
                Regra {alerta.regra_fast} • Entry {alerta.entry_mode}
              </span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Bandeira do Cartão
              </span>
              <span className="font-bold">{alerta.bandeira_cartao}</span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                BIN / Final Cartão
              </span>
              <span className="font-bold tabular-nums">
                {alerta.BIN} •••• {alerta.final_cartao}
              </span>
            </div>
            <div className="ds-subcard p-2.5">
              <span
                className="block ds-font-caption"
                style={{ color: 'var(--ds-color-text-subnormal)' }}
              >
                Ingestão ETL (UTC)
              </span>
              <span className="ds-font-caption font-semibold tabular-nums">
                {alerta.timestamp_ingestao_utc}
              </span>
            </div>
          </div>

          <div className="ds-subcard p-3">
            <span
              className="block ds-font-caption font-bold uppercase tracking-wider mb-1"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Observações Registradas
            </span>
            <p className="ds-font-text-small" style={{ color: 'var(--ds-color-text-normal)' }}>
              {alerta.observacoes?.trim() || 'Nenhuma observação registrada até o momento.'}
            </p>
          </div>
        </div>

        <div
          className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--ds-color-ui-background-01)',
            borderTop: 'var(--ds-border-01) var(--ds-color-ui-divider)'
          }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onClassify(alerta.RowKey, 'GOOD')}
              className="ds-font-caption font-bold px-3 py-2 cursor-pointer"
              style={{
                borderRadius: 'var(--ds-radius-03)',
                backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                color: 'var(--ds-color-text-normal)',
                border: 'var(--ds-border-01) var(--ds-color-dialog-success)'
              }}
            >
              Classificar como Good
            </button>
            <button
              type="button"
              onClick={() => onClassify(alerta.RowKey, 'FRAUDE')}
              className="ds-font-caption font-bold px-3 py-2 cursor-pointer"
              style={{
                borderRadius: 'var(--ds-radius-03)',
                backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                color: 'var(--ds-color-dialog-error)',
                border: 'var(--ds-border-01) var(--ds-color-dialog-error)'
              }}
            >
              Classificar como Fraude
            </button>
          </div>
          <button type="button" onClick={onClose} className="ds-btn-neutral">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
