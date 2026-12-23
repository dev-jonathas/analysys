import { InteractionStatus } from '@azure/msal-browser';
import { useIsAuthenticated, useMsal } from '@azure/msal-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import { loginRequest } from './authConfig';

export interface AuthUser {
  name: string;
  username: string;
  initials: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getInitials(displayName: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MsalAuthProvider({
  initialError,
  children
}: {
  initialError: string | null;
  children: ReactNode;
}) {
  const { instance, accounts, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const [authError, setAuthError] = useState<string | null>(initialError);

  const activeAccount = instance.getActiveAccount() ?? accounts[0] ?? null;

  useEffect(() => {
    if (activeAccount && !instance.getActiveAccount()) {
      instance.setActiveAccount(activeAccount);
    }
  }, [activeAccount, instance]);

  const user = useMemo<AuthUser | null>(() => {
    if (!isAuthenticated || !activeAccount) return null;
    const name = activeAccount.name?.trim() || activeAccount.username || 'Analista';
    return {
      name,
      username: activeAccount.username ?? '',
      initials: getInitials(name)
    };
  }, [isAuthenticated, activeAccount]);

  const isLoading = inProgress !== InteractionStatus.None;

  const login = useCallback(async () => {
    setAuthError(null);
    try {
      await instance.loginRedirect(loginRequest);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Não foi possível iniciar o login com o Azure Entra ID.'
      );
    }
  }, [instance]);

  const logout = useCallback(async () => {
    try {
      await instance.logoutRedirect({
        account: activeAccount ?? undefined,
        postLogoutRedirectUri: window.location.origin
      });
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'Erro ao encerrar a sessão no Azure Entra ID.'
      );
    }
  }, [instance, activeAccount]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: isAuthenticated && Boolean(activeAccount),
        isLoading,
        error: authError,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de MsalAuthProvider');
  return ctx;
}
