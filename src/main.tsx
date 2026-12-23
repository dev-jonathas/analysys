import { EventType, PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/banri-tokens.css';
import { App } from './App';
import { MsalAuthProvider } from './auth/AuthContext';
import { msalConfig } from './auth/authConfig';
import { ProtectedRoutes } from './auth/ProtectedRoutes';
import { createMsalTokenProvider } from './auth/tokenProvider';
import { createFraudeDataService, loadApiConfig } from './services/fraudeDataService';

async function bootstrap() {
  const config = await loadApiConfig();

  const msalInstance = new PublicClientApplication(msalConfig);
  await msalInstance.initialize();

  let initialError: string | null = null;
  try {
    const response = await msalInstance.handleRedirectPromise();
    if (response?.account) {
      msalInstance.setActiveAccount(response.account);
    } else {
      const existingAccounts = msalInstance.getAllAccounts();
      if (existingAccounts.length > 0) {
        msalInstance.setActiveAccount(existingAccounts[0]);
      }
    }
  } catch (err: unknown) {
    initialError =
      err instanceof Error
        ? err.message
        : 'Não foi possível concluir a autenticação com o Azure Entra ID.';
  }

  msalInstance.addEventCallback((event) => {
    if (event.eventType === EventType.LOGIN_SUCCESS && event.payload && 'account' in event.payload) {
      const account = event.payload.account;
      if (account) {
        msalInstance.setActiveAccount(account);
      }
    }
  });

  const getAccessToken = createMsalTokenProvider(msalInstance);
  const dataService = createFraudeDataService(config, getAccessToken);

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <MsalProvider instance={msalInstance}>
        <MsalAuthProvider initialError={initialError}>
          <ProtectedRoutes>
            <App dataService={dataService} />
          </ProtectedRoutes>
        </MsalAuthProvider>
      </MsalProvider>
    </StrictMode>
  );
}

void bootstrap();
