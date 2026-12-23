import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const { login, isLoading, error } = useAuth();

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--ds-color-ui-background-01)' }}
    >
      {/* Faixa superior de identidade visual Banrisul / Vero */}
      <div style={{ height: '4px', background: 'var(--ds-color-ui-02-horizontal)' }} />

      <main className="flex-1 flex items-center justify-center p-4">
        <section
          className="ds-card max-w-md w-full overflow-hidden"
          style={{ boxShadow: 'var(--ds-shadow-03)' }}
          aria-label="Autenticação corporativa"
        >
          {/* Cabeçalho do card */}
          <div
            className="px-8 pt-8 pb-6 flex flex-col items-center text-center"
            style={{ borderBottom: 'var(--ds-border-01) var(--ds-color-ui-divider)' }}
          >
            <img src="/logo-vero.svg" alt="Logo Vero Banrisul" className="h-10 w-auto mb-5" />
            <h1 className="ds-font-subtitle" style={{ color: 'var(--ds-color-text-normal)' }}>
              Prevenção e Análise de Fraude
            </h1>
            <p
              className="ds-font-text-small mt-1.5"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Acesso restrito a analistas autorizados via Azure Entra ID.
            </p>
          </div>

          {/* Corpo e ação de login */}
          <div className="px-8 py-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="px-3.5 py-3 ds-font-caption"
                style={{
                  borderRadius: 'var(--ds-radius-03)',
                  backgroundColor: 'var(--ds-color-dialog-error-highlight)',
                  border: 'var(--ds-border-01) var(--ds-color-dialog-error)',
                  color: 'var(--ds-color-dialog-error)'
                }}
              >
                <p className="font-bold">Falha na autenticação</p>
                <p className="mt-0.5 leading-relaxed">{error}</p>
              </div>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void login()}
              className="ds-btn-primary w-full py-3 inline-flex items-center justify-center gap-2.5"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
                <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
              </svg>
              <span>{isLoading ? 'Autenticando...' : 'Entrar com conta corporativa'}</span>
            </button>

            <p
              className="text-center ds-font-caption"
              style={{ color: 'var(--ds-color-text-subnormal)' }}
            >
              Você será redirecionado para a página segura da Microsoft.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
