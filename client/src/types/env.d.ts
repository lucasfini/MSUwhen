/// <reference types="vite/client" />

  interface ImportMetaEnv {
    readonly VITE_AZURE_CLIENT_ID: string
    readonly VITE_AZURE_TENANT_ID: string
    readonly VITE_REDIRECT_URI: string
    readonly MODE: string
    readonly BASE_URL: string
    readonly DEV: boolean
    readonly PROD: boolean
  }
  
  interface ImportMeta {
    readonly env: ImportMetaEnv
  }
  
