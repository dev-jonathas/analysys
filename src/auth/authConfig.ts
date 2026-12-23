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
