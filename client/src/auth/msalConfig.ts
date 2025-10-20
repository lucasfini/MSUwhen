import { Configuration } from "@azure/msal-browser";
import config from './config';

// Validate environment variables
const clientId = config.AZURE_CLIENT_ID;
const tenantId = config.AZURE_TENANT_ID;

if (!clientId || !tenantId) {
  throw new Error(
    `Missing required configuration: 
     ${!clientId ? 'AZURE_CLIENT_ID' : ''} 
     ${!tenantId ? 'AZURE_TENANT_ID' : ''}`
  );
}

// Enhanced cache options for better persistence
const cacheOptions = {
  cacheLocation: "localStorage", // Changed from sessionStorage to localStorage
  storeAuthStateInCookie: true   // This helps with cross-browser persistence
};

export const msalConfig: Configuration = {
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri: config.REDIRECT_URI,
    postLogoutRedirectUri: config.REDIRECT_URI,
    navigateToLoginRequestUrl: true
  },
  cache: cacheOptions
};

// Enhanced login request with additional scopes
export const loginRequest = {
  scopes: [
    "User.Read",
    "profile",
    "email",
    "offline_access", // Add offline_access for refresh tokens
    "openid"
  ],
  prompt: "select_account" // Forces account selection
};

// Simple utility functions for cache management
export const msalCacheUtils = {
  clearCache: () => {
    // Remove auth_data
    localStorage.removeItem('auth_data');
    
    // Clear MSAL-specific items from localStorage
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('msal.') || key.includes('login.windows')) {
        localStorage.removeItem(key);
      }
    });
  }
};