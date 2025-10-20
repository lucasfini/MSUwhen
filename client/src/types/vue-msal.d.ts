import { PublicClientApplication, AccountInfo, AuthenticationResult } from '@azure/msal-browser';
import { Ref } from 'vue';

declare module 'vue-msal' {
  export interface MsalContext {
    instance: PublicClientApplication;
    accounts: Ref<AccountInfo[]>;
    inProgress: Ref<string>;
    acquireTokenSilent: (request: any) => Promise<AuthenticationResult>;
  }

  export function useMsal(): MsalContext;

  export const msalPlugin: {
    install: (app: any, config: any) => void;
  };
}

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $msal: MsalContext;
  }
}