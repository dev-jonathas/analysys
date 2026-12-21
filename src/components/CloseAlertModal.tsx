import { useEffect, useRef, useState } from 'react';

interface Props {
  isOpen: boolean;
  targetRowKeys: string[];
  targetStatus: 'GOOD' | 'FRAUDE';
  initialObservacao?: string;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: (observacao: string) => void;
}

export function CloseAlertModal({
  isOpen,
  targetRowKeys,
  targetStatus,
  initialObservacao = '',
  submitting,
  onCancel,
  onConfirm
}: Props) {
  const [observacao, setObservacao] = useState('');
  const [showError, setShowError] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      setObservacao(initialObservacao);
      setShowError(false);
      window.setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [isOpen, initialObservacao]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const trimmed = observacao.trim();
    if (!trimmed) {
      setShowError(true);
      return;
    }
    setShowError(false);
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(38, 40, 51, 0.56)' }}
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
    >
      <div
        className="ds-card max-w-2xl w-full"
        style={{ padding: 'var(--ds-padding-large)', boxShadow: 'var(--ds-shadow-04)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="ds-font-label-big" style={{ color: 'var(--ds-color-text-normal)' }}>
            {targetRowKeys.length === 1
              ? `Encerrar Alerta #${targetRowKeys[0]}`
              : `Encerrar ${targetRowKeys.length} Alertas em Lote`}
          </h3>
          {targetStatus === 'GOOD' ? (
            <span
              className="ds-font-caption font-bold uppercase px-2.5 py-0.5"
              style={{
                borderRadius: 'var(--ds-radius-04)',
                backgroundColor: 'var(--ds-color-dialog-success-highlight)',
                color: 'var(--ds-color-text-normal)'
              }}
            >
              GOOD
            </span>
          ) : (
            <span
              className="ds-font-caption font-bold uppercase px-2.5 py-0.5"
              style={{
                borderRadius: 'var(--ds-radius-04)',
                backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                color: 'var(--ds-color-dialog-error)'
              }}
            >
              FRAUDE
            </span>
          )}
        </div>

        <p
          className="ds-font-text-small mb-3"
          style={{ color: 'var(--ds-color-text-subnormal)' }}
        >
          Informe a observação que ficará vinculada aos alertas encerrados.
        </p>

        <label
          htmlFor="closeModalObs"
          className="block ds-font-caption font-bold uppercase tracking-wider mb-1"
          style={{ color: 'var(--ds-color-text-subnormal)' }}
        >
          Observação obrigatória
        </label>
        <textarea
          id="closeModalObs"
          ref={textareaRef}
          rows={initialObservacao ? 6 : 4}
          value={observacao}
          onChange={(e) => {
            setObservacao(e.target.value);
            if (showError && e.target.value.trim()) setShowError(false);
          }}
          placeholder="Ex.: Contato confirmado com o titular / Transação fora do padrão histórico do estabelecimento..."
          className="ds-input w-full leading-relaxed resize-y"
        />

        {showError && (
          <p
            className="ds-font-caption font-semibold mt-1"
            style={{ color: 'var(--ds-color-dialog-error)' }}
          >
            Por favor, preencha uma observação antes de confirmar.
          </p>
        )}

        <div className="flex justify-end mt-5" style={{ gap: 'var(--ds-spacing-03)' }}>
          <button type="button" onClick={onCancel} disabled={submitting} className="ds-btn-neutral">
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="ds-btn-primary"
          >
            {submitting ? 'Salvando...' : 'Confirmar encerramento'}
          </button>
        </div>
      </div>
    </div>
  );
}
