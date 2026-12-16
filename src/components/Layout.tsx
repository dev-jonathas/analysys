import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { formatLocalIngestion } from '../utils/formatters';

export function Layout({ children }: { children: ReactNode }) {
  const { lastIngestionUtc, toast, showToast, triggerSync } = useAppContext();
  const [isRotating, setIsRotating] = useState(false);
  const [showLogoffModal, setShowLogoffModal] = useState(false);

  const handleSync = async () => {
    setIsRotating(true);
    await triggerSync();
    showToast('Ingestão sincronizada', 'Dados atualizados a partir do Azure Data Tables.');
    window.setTimeout(() => setIsRotating(false), 350);
  };

  const handleConfirmLogoff = () => {
    setShowLogoffModal(false);
    showToast('Sessão encerrada', 'Logoff realizado com sucesso (simulação).');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ===================================================================== */}
      {/* TOPO INSTITUCIONAL BANRISUL                                           */}
      {/* ===================================================================== */}
      <header
        style={{
          backgroundColor: 'var(--ds-color-ui-01)',
          color: 'var(--ds-color-text-light)',
          borderBottom: 'var(--ds-border-01) rgba(255,255,255,0.16)'
        }}
      >
        <div style={{ height: '4px', background: 'var(--ds-color-ui-02)' }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center" style={{ gap: 'var(--ds-spacing-04)' }}>
            <Link
              to="/"
              className="inline-flex items-center focus:outline-none"
              aria-label="Banrisul - Página Inicial"
              title="Voltar para Filas Pendentes"
            >
              <svg
                width="154"
                height="36"
                viewBox="0 0 270 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Logo Banrisul"
              >
                <polygon
                  points="34,6 47,13.5 47,28.5 34,36 21,28.5 21,13.5"
                  stroke="#0094FF"
                  strokeWidth="4.4"
                  strokeLinejoin="round"
                  fill="none"
                />
                <polygon
                  points="20,28 33,35.5 33,50.5 20,58 7,50.5 7,35.5"
                  stroke="#936FFA"
                  strokeWidth="4.4"
                  strokeLinejoin="round"
                  fill="none"
                />
                <polygon
                  points="48,28 61,35.5 61,50.5 48,58 35,50.5 35,35.5"
                  stroke="#1CD8CA"
                  strokeWidth="4.4"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M21 28.5 L34 36"
                  stroke="#0094FF"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <path
                  d="M48 28 L35 35.5"
                  stroke="#1CD8CA"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <text
                  x="76"
                  y="45"
                  fill="#FEFEFE"
                  fontFamily="'Exo 2', sans-serif"
                  fontWeight="700"
                  fontSize="37"
                  letterSpacing="-0.8"
                >
                  banrisul
                </text>
              </svg>
            </Link>
            <span
              style={{
                height: '24px',
                width: '1px',
                backgroundColor: 'rgba(254, 254, 254, 0.28)'
              }}
            />
            <span
              className="ds-font-label-small uppercase tracking-wider"
              style={{ color: 'var(--ds-color-text-sub-light)' }}
            >
              Prevenção e Análise de Fraude
            </span>
          </div>

          <span
            className="ds-font-caption px-3 py-1"
            style={{
              backgroundColor: 'rgba(254,254,254,0.12)',
              color: 'var(--ds-color-text-light)',
              borderRadius: 'var(--ds-radius-04)'
            }}
          >
            Azure Data Tables • Prevenção
          </span>
        </div>

        {/* Sub-barra de Sessão e Última Ingestão (timestamp_ingestao_utc) */}
        <div
          style={{
            backgroundColor: 'var(--ds-color-ui-surface)',
            color: 'var(--ds-color-text-normal)',
            borderBottom: 'var(--ds-border-01) var(--ds-color-ui-border-01)'
          }}
        >
          <div
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between"
            style={{ gap: 'var(--ds-spacing-03)' }}
          >
            {/* Usuário conectado + Logoff */}
            <div className="flex items-center" style={{ gap: 'var(--ds-spacing-03)' }}>
              <div
                className="w-8 h-8 flex items-center justify-center ds-font-label-small"
                style={{
                  borderRadius: 'var(--ds-radius-04)',
                  backgroundColor: 'var(--ds-color-action)',
                  color: 'var(--ds-color-action-light)'
                }}
              >
                JR
              </div>
              <div className="ds-font-text-small">
                <span style={{ color: 'var(--ds-color-text-subnormal)' }}>Analista:</span>
                <strong
                  className="font-semibold ml-1"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  Jonathas Rafael
                </strong>
                <span
                  className="ml-1.5 ds-font-caption"
                  style={{ color: 'var(--ds-color-text-subnormal)' }}
                >
                  (Matrícula: U92841 • Nível Pleno)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoffModal(true)}
                className="ds-btn-secondary ml-1 inline-flex items-center gap-1.5 text-xs"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                Logoff
              </button>
            </div>

            {/* Última Ingestão ETL */}
            <div
              className="flex items-center ds-font-text-small"
              style={{ gap: 'var(--ds-spacing-03)' }}
            >
              <div
                className="inline-flex items-center gap-2 px-3 py-1"
                style={{
                  backgroundColor: 'var(--ds-color-ui-background-01)',
                  border: 'var(--ds-border-01) var(--ds-color-ui-border-01)',
                  borderRadius: 'var(--ds-radius-04)'
                }}
              >
                <span
                  className="w-2 h-2"
                  style={{
                    borderRadius: 'var(--ds-radius-04)',
                    backgroundColor: 'var(--ds-color-dialog-success)'
                  }}
                />
                <span style={{ color: 'var(--ds-color-text-subnormal)' }}>
                  Última ingestão (ETL):
                </span>
                <strong
                  className="tabular-nums font-semibold"
                  style={{ color: 'var(--ds-color-text-normal)' }}
                >
                  {formatLocalIngestion(lastIngestionUtc)}
                </strong>
              </div>
              <button
                type="button"
                onClick={() => void handleSync()}
                title="Sincronizar ingestão"
                className="ds-btn-neutral inline-flex items-center justify-center p-1.5"
              >
                <svg
                  className={`w-4 h-4 transition-transform duration-300 ${isRotating ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* CONTEÚDO PRINCIPAL                                                    */}
      {/* ===================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      {/* ===================================================================== */}
      {/* MODAL DE CONFIRMAÇÃO DE LOGOFF                                        */}
      {/* ===================================================================== */}
      {showLogoffModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(38, 40, 51, 0.56)' }}
          role="dialog"
          aria-modal="true"
          onClick={() => setShowLogoffModal(false)}
        >
          <div
            className="ds-card max-w-sm w-full"
            style={{ padding: 'var(--ds-padding-large)', boxShadow: 'var(--ds-shadow-04)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="ds-font-label-big" style={{ color: 'var(--ds-color-text-normal)' }}>
              Encerrar sessão?
            </h3>
            <p
              className="ds-font-text-small mt-1.5"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Você será desconectado do painel de prevenção a fraudes do Banrisul.
            </p>
            <div className="flex justify-end mt-5" style={{ gap: 'var(--ds-spacing-03)' }}>
              <button
                type="button"
                onClick={() => setShowLogoffModal(false)}
                className="ds-btn-neutral"
              >
                Cancelar
              </button>
              <button type="button" onClick={handleConfirmLogoff} className="ds-btn-primary">
                Sair agora
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TOAST DE FEEDBACK (--ds-color-ui-background-02)                       */}
      {/* ===================================================================== */}
      {toast.visible && (
        <div
          className="fixed bottom-5 right-5 z-50 ds-toast px-4 py-3 max-w-sm"
          role="status"
          aria-live="polite"
        >
          <p className="ds-font-label-small" style={{ color: 'var(--ds-color-text-light)' }}>
            {toast.title}
          </p>
          <p
            className="ds-font-caption mt-0.5"
            style={{ color: 'var(--ds-color-text-sub-light)' }}
          >
            {toast.message}
          </p>
        </div>
      )}
    </div>
  );
}
