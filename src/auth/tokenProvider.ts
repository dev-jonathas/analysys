import {
  InteractionRequiredAuthError,
  type PublicClientApplication
} from '@azure/msal-browser';
import { apiRequest } from './authConfig';

export type AccessTokenProvider = () => Promise<string>;

export function createMsalTokenProvider(
  msalInstance: PublicClientApplication
): AccessTokenProvider {
  return async () => {
    const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0];
    if (!account) {
      throw new Error('Sessão não autenticada. Faça login novamente.');
    }

    try {
      const response = await msalInstance.acquireTokenSilent({
        ...apiRequest,
        account
      });

      if (!response.accessToken) {
        throw new Error('Token de acesso não retornado pelo Azure Entra ID.');
      }

      return response.accessToken;
    } catch (err: unknown) {
      if (err instanceof InteractionRequiredAuthError) {
        await msalInstance.acquireTokenRedirect({
          ...apiRequest,
          account
        });
        throw new Error('Sessão expirada. Redirecionando para renovação de autenticação...');
      }
      throw err;
    }
  };
}
