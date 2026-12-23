import type { ReactNode } from 'react';
import { LoginPage } from '../pages/LoginPage';
import { useAuth } from './AuthContext';

export function ProtectedRoutes({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="banri-app-loader">
        <div className="banri-spinner" />
        <span className="ds-font-label-small" style={{ color: 'var(--ds-color-text-normal)' }}>
          Verificando autenticação...
        </span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <>{children}</>;
}
