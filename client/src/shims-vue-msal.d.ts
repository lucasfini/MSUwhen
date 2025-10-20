declare module 'vue-msal' {
    import { Plugin } from 'vue'
    import { Configuration } from '@azure/msal-browser'
    
    export const msalPlugin: Plugin
    export function useMsal(): any
  }