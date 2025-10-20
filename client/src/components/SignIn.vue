<template>
  <transition name="fade" appear>
    <div class="backdrop">
      <transition name="modal">
        <div class="signin-form" v-if="show">
          <h1>Sign In</h1>

          <div v-if="sessionExpiredMessage" class="session-expired">
            <i class="fas fa-info-circle"></i>
            <p>{{ sessionExpiredMessage }}</p>
          </div>

          <div v-if="isProcessingAuth" class="processing-auth">
            <div class="spinner"></div>
            <p>Signing you in...</p>
          </div>
          <div v-else class="signin-options">
            <button @click="signInWithMicrosoft" class="ms-signin-btn" :disabled="isAuthenticating">
              <img src="../assets/MSU.png" alt="Microsoft" class="ms-logo" />
              {{ isAuthenticating ? 'Signing in...' : 'Sign in with MSU Microsoft Account' }}
            </button>

            <div class="divider">
              <span class="or">or</span>
            </div>

            <form @submit.prevent="signInAsGuest" class="guest-form">
              <input type="text" v-model="guestName" placeholder="Full Name (Required)" required class="email-input" />
              <input type="email" v-model="guestEmail" placeholder="Enter your email (Required)" required
                class="email-input" />
              <button type="submit" class="guest-btn" :disabled="!isGuestFormValid">
                Continue as Guest
              </button>
            </form>
          </div>
          <div v-if="error" class="error">{{ error }}</div>
       
            <p class="login-help-text">If logging in fails, please try again.</p>
       
        </div>
      </transition>
    </div>
  </transition>
</template>
<script lang="ts">
import { defineComponent, ref, onMounted, watch, computed } from "vue";
import { useStore } from "vuex";
import { useRoute, useRouter } from "vue-router";
import { ActionTypes } from "../store/actions";
import { AuthenticationResult } from "@azure/msal-browser";
import { loginRequest } from "../auth/msalConfig";
import MSALInstance from "../auth/msal-instance";
import type { Store } from 'vuex';
import type { State } from '../store/state';
import { msalCacheUtils } from "../auth/msalConfig";

export default defineComponent({
  name: "SignIn",
  setup() {
    const store = useStore<State>();
    const route = useRoute();
    const router = useRouter();
    const show = ref(false);
    const error = ref("");
    const guestEmail = ref("");
    const guestName = ref("");
    const isAuthenticating = ref(false);
    const isProcessingAuth = ref(false);
    const sessionExpiredMessage = ref<string | null>(null);

    // Get session expired message from URL if present
    const checkSessionExpired = () => {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('session_expired') === 'true') {
        return 'Your session was signed in on another device. Please sign in again.';
      }
      return null;
    };

    // Watch for changes to currentUser and redirect if set
    watch(() => store.state.currentUser, (newUser) => {
      if (newUser && route.params.id) {
        console.log('User is authenticated, redirecting to event page');

        // Short delay to ensure store is updated
        setTimeout(() => {
          router.push(`/event/${route.params.id}`);
        }, 100);
      }
    }, { immediate: true });

    const signInAsGuest = async () => {
      if (isAuthenticating.value) {
        console.log('Authentication already in progress, ignoring duplicate attempt');
        return;
      }

      try {
        isAuthenticating.value = true;
        isProcessingAuth.value = true;

        const result = await store.dispatch(ActionTypes.loginAsGuest, {
          guestName: guestName.value,
          email: guestEmail.value,
          eventID: route.params.id
        });
      } catch (err) {
        error.value = "Failed to sign in as guest. Please try again.";
        isProcessingAuth.value = false;
      } finally {
        isAuthenticating.value = false;
      }
    };

    const checkExistingAuth = async () => {
      try {
        isAuthenticating.value = true;
        isProcessingAuth.value = true;

        console.log('Checking for existing auth');

        const msalInstance = await MSALInstance.getInstance();
        const accounts = msalInstance.getAllAccounts();

        if (accounts.length > 0) {
          // Get active account
          const activeAccount = accounts[0];

          console.log('Found existing account, attempting silent token acquisition');

          try {
            // Try silent token acquisition
            const silentRequest = {
              ...loginRequest,
              account: activeAccount,
              forceRefresh: false
            };

            const response = await msalInstance.acquireTokenSilent(silentRequest);

            if (response) {
              console.log('Silent authentication successful');
              await handleLoginSuccess({
                account: activeAccount,
                accessToken: response.accessToken
              } as AuthenticationResult);
            }
          } catch (error) {
            console.error('Silent token acquisition failed:', error);
            isProcessingAuth.value = false;
          }
        } else {
          console.log('No existing accounts found');
          isProcessingAuth.value = false;
        }
      } catch (err) {
        console.error("Error during auto-login:", err);
        // Clear any stale data
        msalCacheUtils.clearCache();
        isProcessingAuth.value = false;
      } finally {
        isAuthenticating.value = false;
      }
    };

    const handleLoginSuccess = async (loginResponse: AuthenticationResult) => {
      try {
        console.log('Handling login success');

        const result = await store.dispatch(ActionTypes.loginWithMicrosoft, {
          microsoftUser: loginResponse,
          eventID: route.params.id
        });
      } catch (err) {
        console.error("Error handling login:", err);
        error.value = "Failed to complete sign in. Please try again.";
        isProcessingAuth.value = false;
      }
    };

    const signInWithMicrosoft = async () => {
      if (isAuthenticating.value) {
        console.log('Authentication already in progress, ignoring duplicate attempt');
        return;
      }

      try {
        isAuthenticating.value = true;
        isProcessingAuth.value = true;

        console.log('Initiating Microsoft login popup');
        const msalInstance = await MSALInstance.getInstance();

        try {
          const loginResult = await msalInstance.loginPopup(loginRequest);

          if (loginResult) {
            await handleLoginSuccess(loginResult);
          } else {
            isProcessingAuth.value = false;
            error.value = "Login was cancelled or failed. Please try again.";
          }
        } catch (err) {
          console.error('Login popup failed:', err);
          isProcessingAuth.value = false;
          error.value = "Login was cancelled or failed. Please try again.";
        }
      } catch (err) {
        console.error("Error during sign in:", err);
        error.value = "Failed to sign in. Please try again.";
        isProcessingAuth.value = false;
      } finally {
        isAuthenticating.value = false;
      }
    };

    // Try to restore auth from localStorage
    const restoreAuthFromStorage = async () => {
      try {
        const savedAuth = localStorage.getItem('auth_data');
        if (savedAuth) {
          try {
            const authData = JSON.parse(savedAuth);
            if (authData && authData.id) {
              console.log('Restoring auth from localStorage');
              isProcessingAuth.value = true;

              await store.dispatch(ActionTypes.restoreUserSession, {
                userId: authData.id,
                userName: authData.name || authData.username,
                userEmail: authData.email,
                eventID: route.params.id
              });

              return true;
            }
          } catch (err) {
            console.error('Error parsing saved auth data:', err);
            localStorage.removeItem('auth_data');
          }
        }
        return false;
      } finally {
        isProcessingAuth.value = false;
      }
    };

    onMounted(async () => {
      show.value = true;
      sessionExpiredMessage.value = checkSessionExpired();

      // Check if already authenticated in store
      if (store.state.currentUser && route.params.id) {
        console.log('User already authenticated, redirecting...');
        router.push(`/event/${route.params.id}`);
        return;
      }

      // Try to restore from localStorage first
      const restored = await restoreAuthFromStorage();

      // If that fails, try MSAL authentication
      if (!restored) {
        await checkExistingAuth();
      }
    });

    return {
      guestName,
      guestEmail,
      show,
      signInAsGuest,
      error,
      signInWithMicrosoft,
      isAuthenticating,
      isProcessingAuth,
      sessionExpiredMessage,
      isGuestFormValid: computed(() => guestName.value.trim() !== '' && guestEmail.value.trim() !== '')
    };
  },
});
</script>

<style lang="scss">
:root {
  --color-primary: #7a003c;
  --color-secondary: #fdbf57;
  --color-background: #fff;
  --color-text: #000;
  --color-light-gray: #f5f5f5;
  --color-medium-gray: #e0e0e0;
  --color-dark-gray: #666;
  --color-error: #d32f2f;
  --color-info: #856404;
  --color-info-bg: #fff3cd;
  --border-radius-sm: 4px;
  --border-radius-md: 8px;
  --border-radius-lg: 10px;
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 10px;
  --spacing-lg: 15px;
  --spacing-xl: 20px;
  --spacing-xxl: 25px;
  --breakpoint-sm: 480px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
}
</style>

<style lang="scss" scoped>
.backdrop {
  height: 100vh;
  width: 100%;
  background-color: rgba(0, 0, 0, 0.2);
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
}

h1 {
  font-size: 20px;
  text-align: center;
  width: auto;
  font-weight: bold;
  margin-bottom: var(--spacing-lg);

  @media (max-width: var(--breakpoint-sm)) {
    font-size: 18px;
    margin-bottom: var(--spacing-md);
  }
}

.session-expired {
  background-color: var(--color-info-bg);
  color: var(--color-info);
  padding: var(--spacing-md);
  border-radius: var(--border-radius-sm);
  margin-bottom: var(--spacing-lg);
  display: flex;
  align-items: center;
  gap: var(--spacing-md);

  i {
    font-size: 1.2rem;
  }

  p {
    margin: 0;
    font-size: 0.9rem;
  }
}

.ms-signin-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md) var(--spacing-xl);
  background-color: var(--color-background);
  border: 1px solid var(--color-medium-gray);
  border-radius: var(--border-radius-sm);
  cursor: pointer;
  width: 100%;
  justify-content: center;

  @media (max-width: var(--breakpoint-md)) {
    padding: var(--spacing-md) var(--spacing-lg);
    font-size: 14px;
  }

  @media (max-width: var(--breakpoint-sm)) {
    padding: var(--spacing-md);
    font-size: 13px;
    gap: var(--spacing-sm);
  }

  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  &:not(:disabled):hover {
    background-color: var(--color-light-gray);
  }
}

.ms-logo {
  width: 20px;
  height: 20px;

  @media (max-width: var(--breakpoint-sm)) {
    width: 18px;
    height: 18px;
  }
}

.error {
  color: var(--color-error);
  margin-top: var(--spacing-md);
  text-align: center;

  @media (max-width: var(--breakpoint-sm)) {
    font-size: 14px;
    margin-top: var(--spacing-sm);
  }
}

.processing-auth {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: var(--spacing-xl);

  .spinner {
    width: 40px;
    height: 40px;
    border: 4px solid rgba(122, 0, 60, 0.1);
    border-left-color: var(--color-primary);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: var(--spacing-lg);
  }

  p {
    font-size: 16px;
    color: var(--color-dark-gray);
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
}

.login-help-text {
  margin-top: 20px;
  font-size: 14px;
  color: #666;
  text-align: center;
  font-style: italic;
}

/* Add a subtle animation to draw attention when the page loads */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.login-help-text {
  animation: fadeIn 1s ease-in-out;
}

/* Add a slight emphasis when users might be looking for help */
.login-help-text:hover {
  color: #333;
  text-decoration: underline;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: all 0.4s ease-in;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.modal-enter-active,
.modal-leave-active {
  transition: all 0.4s ease-in;
}

.signin-form {
  width: 400px;
  background-color: var(--color-background);
  border: 2px solid var(--color-primary);
  padding: var(--spacing-xxl);
  border-radius: var(--border-radius-lg);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

  @media (max-width: var(--breakpoint-md)) {
    width: 85%;
    max-width: 400px;
    padding: var(--spacing-xl);
  }

  @media (max-width: var(--breakpoint-sm)) {
    width: 90%;
    padding: var(--spacing-lg);
    border-radius: var(--border-radius-md);
  }
}

.signin-options {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);

  @media (max-width: var(--breakpoint-sm)) {
    gap: var(--spacing-md);
  }
}

.divider {
  text-align: center;
  position: relative;
  margin: var(--spacing-lg) 0;

  @media (max-width: var(--breakpoint-sm)) {
    margin: var(--spacing-md) 0;
  }

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    width: 45%;
    height: 1px;
    background-color: var(--color-medium-gray);
  }

  &::before {
    left: 0;
  }

  &::after {
    right: 0;
  }

  span {
    background-color: var(--color-background);
    padding: 0 var(--spacing-md);
    color: var(--color-dark-gray);
    font-size: larger;
    font-weight: bold;

    @media (max-width: var(--breakpoint-sm)) {
      font-size: 14px;
      padding: 0 var(--spacing-sm);
    }
  }
}

.guest-form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);

  @media (max-width: var(--breakpoint-sm)) {
    gap: var(--spacing-sm);
  }
}

.email-input {
  padding: var(--spacing-md);
  border: 1px solid var(--color-medium-gray);
  border-radius: var(--border-radius-sm);

  @media (max-width: var(--breakpoint-md)) {
    padding: var(--spacing-sm) var(--spacing-md);
  }

  @media (max-width: var(--breakpoint-sm)) {
    padding: var(--spacing-sm);
    font-size: 14px;
  }
}

.guest-btn {
  padding: var(--spacing-md);
  background-color: var(--color-primary);
  color: var(--color-background);
  border: none;
  border-radius: var(--border-radius-sm);
  cursor: pointer;

  @media (max-width: var(--breakpoint-md)) {
    padding: var(--spacing-md);
  }

  @media (max-width: var(--breakpoint-sm)) {
    padding: var(--spacing-sm);
    font-size: 14px;
  }

  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  &:not(:disabled):hover {
    background-color: darken(#7a003c, 10%);
  }
}
</style>