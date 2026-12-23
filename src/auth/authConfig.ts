import type { Configuration, RedirectRequest } from '@azure/msal-browser';

export const msalConfig: Configuration = {
  auth: {
    clientId: '<SEU_CLIENT_ID_ENTRA_ID>',
    authority: 'https://login.microsoftonline.com/<SEU_TENANT_ID>',
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin
  },
  cache: {
    cacheLocation: 'sessionStorage'
  },
  system: {
    allowPlatformBroker: false
  }
};

export const loginRequest: RedirectRequest = {
  scopes: ['User.Read']
};

/**
 * Scope da API backend exposta no Azure Entra ID ("Expose an API").
 * Ex.: ['api://<CLIENT_ID_DO_BACKEND>/access_as_user'] ou ['api://<CLIENT_ID>/user_impersonation']
 */
export const apiRequest: RedirectRequest = {
  scopes: ['api://<SEU_CLIENT_ID_API>/access_as_user']
};
