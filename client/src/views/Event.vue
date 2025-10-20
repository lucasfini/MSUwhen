<template>
  <SignIn v-if="!usernameExist" />
  <div class="event-container" v-else>
    <div class="event-header">
      <div class="event-title-section">
        <h1 class="event-title">{{ eventName }}</h1>
        <div class="date-navigation">
          <button 
            class="nav-btn" 
            @click="goToPrevPage" 
            :class="{ 'disabled': isFirstPage }"
            :disabled="isFirstPage"
          >
            <i class="fas fa-angle-left"></i>
          </button>
          <p class="date-range">{{ dateRange }}</p>
          <button 
            class="nav-btn" 
            @click="goToNextPage" 
            :class="{ 'disabled': isLastPage }"
            :disabled="isLastPage"
          >
            <i class="fas fa-angle-right"></i>
          </button>
        </div>
      </div>
      
      <div class="action-buttons">
        <button @click="clearAll" class="action-btn clear-btn">
          <i class="fas fa-eraser"></i>
          <span>Clear All</span>
        </button>
        <button @click="refreshPage" class="action-btn save-btn">
          <i class="fas fa-save"></i>
          <span>Save</span>
        </button>
        <button @click="logout" class="action-btn logout-btn">
          <i class="fas fa-sign-out-alt"></i>
          <span>Start Over</span>
        </button>
      </div>
    </div>

    <div class="event-content">
      <div class="calendar-section">
        <Calendar 
          :userName="userName" 
          :page="page" 
          @update:datesPerPage="updateDatesPerPage"
        />
      </div>
      
      <div class="event-sidebar">
        <div class="share-card">
          <h3 class="card-title">
            <i class="fas fa-share-alt"></i>
            Share This Event
          </h3>
          <div class="url-container">
            <div class="url-wrapper">
              <span class="url-display">{{ truncatedUrl }}</span>
              <button class="copy-button" @click="copyUrl" aria-label="Copy URL">
                <i class="fa-regular fa-copy"></i>
              </button>
            </div>
          </div>
          <div v-if="showToast" class="toast">URL copied to clipboard!</div>
        </div>
        
        <Participants />
        <EventDetails />
      </div>
    </div>
  </div>
</template>

<script>
import Calendar from "../components/Calendar.vue";
import Participants from "../components/Participants";
import EventDetails from "../components/EventDetails";
import SignIn from "../components/SignIn.vue";
import { useStore } from "vuex";
import { computed, ref, watch, onMounted } from "vue";
import { MutationType } from "@/store/mutations";
import { useRouter, useRoute } from 'vue-router';
import { ActionTypes } from "@/store/actions";
import { msalCacheUtils } from "../auth/msalConfig"; // Import MSAL utilities
import MSALInstance from "../auth/msal-instance"; // Import MSAL instance

export default {
  emits: ["signIn"],
  components: {
    Calendar,
    Participants,
    EventDetails,
    SignIn,
  },
  // In Event.vue - update the setup() function
setup() {
  const store = useStore();
  const router = useRouter();
  const route = useRoute();
  const page = computed({
    get: () => store.state.currentPage,
    set: (value) => store.commit(MutationType.SetCurrentPage, value)
  });
  const showToast = ref(false);
  const currentDatesPerPage = ref(5); // Default value
  
  // Calculate dynamic page numbers based on current dates per page
  const dynamicPageNumbers = computed(() => {
    const selectedDates = store.getters.getEventData?.selected_dates || [];
    if (!selectedDates.length) return 0;
    return Math.ceil(selectedDates.length / currentDatesPerPage.value) - 1;
  });
  
  // Date range to display between navigation arrows
  const dateRange = computed(() => {
    const eventData = store.getters.getEventData;
    if (!eventData || !eventData.selected_dates || !eventData.selected_dates.length) return "";
    
    const startIndex = page.value * currentDatesPerPage.value;
    const endIndex = Math.min(startIndex + currentDatesPerPage.value - 1, eventData.selected_dates.length - 1);
    
    // Check if indices are valid
    if (startIndex >= eventData.selected_dates.length || startIndex < 0) {
      return "No dates available";
    }
    
    // Get the dates for the range - ensure we add a T00:00:00 to force local timezone interpretation
    const startDate = new Date(`${eventData.selected_dates[startIndex]}T00:00:00`);
    const endDate = new Date(`${eventData.selected_dates[endIndex]}T00:00:00`);
    
    // Format the dates
    const startFormatted = startDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC' // Force UTC interpretation to match calendar display
    });
    
    const endFormatted = endDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC' // Force UTC interpretation to match calendar display
    });
    
    // Return the formatted range
    return `${startFormatted} - ${endFormatted}`;
  });
  
  // Add these computed properties to check if current page is first or last
  const isFirstPage = computed(() => page.value <= 0);
  const isLastPage = computed(() => page.value >= dynamicPageNumbers.value);
  
  // Navigation methods
  const goToPrevPage = () => {
    if (!isFirstPage.value) {
      page.value--;
    }
  };
  
  const goToNextPage = () => {
    if (!isLastPage.value) {
      page.value++;
    }
  };
  
  // Method to update dates per page from Calendar component
  const updateDatesPerPage = (value) => {
    currentDatesPerPage.value = value;
    
    // Check if current page is now out of range with new dates per page
    if (page.value > dynamicPageNumbers.value) {
      page.value = dynamicPageNumbers.value;
    }
  };

  const clearAll = () => {
    store.dispatch(ActionTypes.removeSelfAvailability);
  };

  const logout = async () => {
    // First try to logout from MSAL if it's available
    try {
      const msalInstance = await MSALInstance.getInstance();
      const accounts = msalInstance.getAllAccounts();
      
      if (accounts.length > 0) {
        await msalInstance.logoutPopup({
          account: accounts[0],
          postLogoutRedirectUri: window.location.origin
        });
      }
    } catch (error) {
      console.warn('MSAL logout failed (non-critical):', error);
    }
    
    // Then clear auth data from store and localStorage
    await store.dispatch(ActionTypes.logoutFromMicrosoft);
    
    // Reset the view
    await router.push('/');
    window.location.reload();
  };
  
  const copyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast.value = true;
    setTimeout(() => {
      showToast.value = false;
    }, 2000);
  };

  watch(page, (newPage) => {
    if (newPage < 0) {
      page.value = 0;
    } else if (newPage > dynamicPageNumbers.value) {
      page.value = dynamicPageNumbers.value;
    }
  });

  const refreshPage = () => {
    window.location.reload();
  };
  
  // Try to restore auth from localStorage if needed
  onMounted(async () => {
    // Only attempt to restore auth if not already authenticated
    if (!store.state.currentUser?.id) {
      try {
        const savedAuth = localStorage.getItem('auth_data');
        if (savedAuth) {
          const authData = JSON.parse(savedAuth);
          if (authData && authData.id) {
            console.log('Restoring auth from localStorage in Event component');
            
            await store.dispatch(ActionTypes.restoreUserSession, {
              userId: authData.id,
              userName: authData.name || authData.username,
              userEmail: authData.email,
              eventID: route.params.id
            });
          }
        }
      } catch (err) {
        console.error('Error restoring auth in Event component:', err);
      }
    }
  });

  return {
    clearAll,
    showToast,
    logout,
    refreshPage,
    copyUrl,
    page,
    updateDatesPerPage,
    dynamicPageNumbers,
    dateRange,
    isFirstPage,
    isLastPage,
    goToPrevPage,
    goToNextPage,
    userName: computed(() => store.state.userName),
    eventName: computed(() => store.getters.getEventName),
    usernameExist: computed(() => store.getters.usernameExist),
    truncatedUrl: computed(() => {
      const url = window.location.href;
      return url.length > 40 ? url.substring(0, 40) + '...' : url;
    }),
  };
}
};
</script>

<style lang="scss" scoped>
$primary: #7a003c;
$secondary: #fdbf57;
$background: #fff;
$text: #000;
$light-gray: #f5f5f5;
$medium-gray: #e0e0e0;
$dark-gray: #666;

// General Styles
.event-container {
  max-width: 1400px;
  padding: 20px;
  margin: 5px;
  background-color: $background;
  border-radius: 12px;
  border: 2px solid #7a003c;
  font-family: "Poppins", sans-serif;
  
  @media (max-width: 768px) {
    padding: 15px;
  }
  
  @media (max-width: 480px) {
    padding: 10px;
  }
}

// Header Section
.event-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
  padding: 16px;
  background-color: $background;
  border-radius: 12px;
 
  @media (max-width: 1295px) {
    flex-direction: column;
    gap: 16px;
  }
  
  @media (max-width: 768px) {
    padding: 12px;
  }
}

.event-title-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  
  @media (max-width: 768px) {
    width: 100%;
  }
}

.event-title {
  font-size: 2rem;
  font-weight: 700;
  color: $text;
  margin: 0;
  
  @media (max-width: 768px) {
    font-size: 1.5rem;
  }
}

.date-navigation {
  display: flex;
  align-items: center;
  gap: 16px;
  
  @media (max-width: 768px) {
    width: 100%;
    justify-content: space-between;
  }
}

.date-range {
  font-size: 1.2rem;
  font-weight: 500;
  color: $dark-gray;
  margin: 0;
  
  @media (max-width: 768px) {
    font-size: 1rem;
  }
}

.nav-btn {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background-color: $secondary;
  color: $text;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover:not(.disabled) {
    background-color: darken($secondary, 10%);
  }
  
  &.disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  
  i {
    font-size: 1rem;
  }
  
  @media (max-width: 768px) {
    width: 32px;
    height: 32px;
  }
}

.action-buttons {
  display: flex;
  gap: 12px;
  
  @media (max-width: 1024px) {
    width: 100%;
    justify-content: space-between;
  }
  
  @media (max-width: 480px) {
    flex-wrap: wrap;
    gap: 8px;
  }
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  i {
    font-size: 1rem;
  }
  
  @media (max-width: 768px) {
    padding: 8px 12px;
    font-size: 0.9rem;
  }
  
  @media (max-width: 480px) {
    flex: 1;
    min-width: calc(33% - 8px);
    padding: 8px;
    
    span {
      display: none;
    }
    
    i {
      font-size: 1.1rem;
      margin: 0;
    }
  }
}

.clear-btn {
  background-color: $light-gray;
  color: $text;
  
  &:hover {
    background-color: darken($light-gray, 5%);
  }
}

.save-btn {
  background-color: $secondary;
  color: $text;
  
  &:hover {
    background-color: darken($secondary, 10%);
  }
}

.logout-btn {
  background-color: $primary;
  color: $background;
  
  &:hover {
    background-color: darken($primary, 10%);
  }
}

// Content Section
.event-content {
  display: flex;
  gap: 24px;
  
  @media (max-width: 1295px) {
    flex-direction: column;
  }
}

.calendar-section {
  flex: 1;
  min-width: 0; // Prevents flex child from expanding beyond parent
}

.event-sidebar {
  width: 500px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  
  @media (max-width: 1024px) {
    width: 100%;
  }
}

.share-card {
  background-color: $background;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  
  @media (max-width: 768px) {
    padding: 12px;
  }
}

.card-title {
  font-size: 1.2rem;
  font-weight: 600;
  margin: 0 0 16px 0;
  color: $text;
  display: flex;
  align-items: center;
  gap: 8px;
  
  i {
    color: $primary;
  }
  
  @media (max-width: 768px) {
    font-size: 1.1rem;
    margin-bottom: 12px;
  }
}

.url-container {
  padding: 4px;
  border-radius: 8px;
  background-color: $light-gray;
}

.url-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background-color: $background;
  border-radius: 6px;
  border: 1px solid $medium-gray;
}

.url-display {
  font-size: 0.9rem;
  color: $dark-gray;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.copy-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  background-color: transparent;
  color: $dark-gray;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background-color: $light-gray;
    color: $primary;
  }
  
  i {
    font-size: 1.1rem;
  }
}

// Toast notification
.toast {
  position: fixed;
  top: 20px;
  right: 20px;
  background-color: $primary;
  color: $background;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  animation: fadeInOut 2s ease;
  
  @media (max-width: 480px) {
    top: 10px;
    right: 10px;
    left: 10px;
    text-align: center;
  }
}

@keyframes fadeInOut {
  0% {
    opacity: 0;
    transform: translateY(-20px);
  }
  15% {
    opacity: 1;
    transform: translateY(0);
  }
  85% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateY(-20px);
  }
}

// Transitions
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>