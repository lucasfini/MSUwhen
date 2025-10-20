<!-- AvailabilityHeatmap.vue -->
<template>
  <div class="availability-heatmap">
    <div class="heatmap-header">
      <h3>Group Availability</h3>
      <div class="view-toggle">
        <button 
          @click="$emit('view-change', 'heatmap')" 
          :class="{ active: true }"
          class="toggle-btn"
        >
          <i class="fas fa-th"></i>
          <span>Heatmap</span>
        </button>
        <button 
          @click="$emit('view-change', 'list')" 
          class="toggle-btn"
        >
          <i class="fas fa-list"></i>
          <span>List</span>
        </button>
      </div>
    </div>
    
    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="!hasAvailabilityData" class="no-data">No availability data yet</div>
    <div v-else class="heatmap-grid-container">
      <!-- Day indicators row -->
      <div class="days-row">
        <div class="time-column-header"></div>
        <div 
          v-for="date in visibleDates" 
          :key="date" 
          class="day-column-header"
        >
          {{ formatDayHeader(date) }}
        </div>
      </div>
      
      <!-- Better synchronized scrolling with JS -->
      <div class="scrollable-container" ref="scrollContainer">
        <div ref="timeLabels" class="time-labels-column">
          <div 
            v-for="time in timeSlots" 
            :key="time" 
            class="time-label"
          >
            {{ formatTimeLabel(time) }}
          </div>
        </div>
        
        <!-- Grid content in separate scrollable container -->
        <div ref="gridContent" class="grid-content" @scroll="syncScroll">
          <div class="grid-rows">
            <div 
              v-for="time in timeSlots" 
              :key="time" 
              class="time-row"
            >
              <div 
                v-for="date in visibleDates" 
                :key="`${date}-${time}`"
                class="heatmap-cell"
                :class="{ 'selected': isSelected(date, time) }"
                :style="{ backgroundColor: getCellColor(date, time) }"
                @click="selectCell(date, time)"
              >
                <span class="count-indicator">{{ getAvailableCount(date, time) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Selected time details -->
      <div v-if="selectedDateTime" class="time-details">
        <div class="time-details-header">
          <h4>{{ formatSelectedDateTime }}</h4>
          <button @click="clearSelection" class="clear-selection">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="available-users">
          <template v-if="selectedUsers.length">
            <div class="users-count">
              <strong>{{ selectedUsers.length }}</strong> 
              <span>{{ selectedUsers.length === 1 ? ' person' : ' people' }} available:</span>
            </div>
            <div class="users-list">{{ selectedUsersNames }}</div>
          </template>
          <div v-else class="no-users">No one is available at this time</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch, onUnmounted, inject, markRaw } from 'vue';
import { useStore } from 'vuex';
import { useRoute } from 'vue-router';
import { format, parse, fromUnixTime } from 'date-fns';
import { ActionTypes } from '../store/actions';

// Create a global tracker to prevent duplicate loading
if (typeof window !== 'undefined' && !window.__availabilityHeatmapTracker) {
  window.__availabilityHeatmapTracker = {
    initialized: {},
    loading: {}
  };
}

export default {
  emits: ['view-change'],
  setup() {
    console.log('AvailabilityHeatmap: Component setup called');
    const store = useStore();
    const route = useRoute();
    const loading = ref(true);
    const error = ref(null);
    const selectedDateTime = ref(null);
    const dataLoaded = ref(false);
    
    // Generate a unique ID for this component instance
    const instanceId = ref(Math.random().toString(36).substring(2, 9));
    console.log(`AvailabilityHeatmap instance ${instanceId.value} created`);

    const eventData = computed(() => store.state.eventData);
    const currentPage = computed(() => store.state.currentPage);
    
    // Refs for scroll syncing
    const timeLabels = ref(null);
    const gridContent = ref(null);
    
    // Window width for responsive design
    const windowWidth = ref(window.innerWidth);
    
    // Update window width on resize
    const updateWindowWidth = () => {
      windowWidth.value = window.innerWidth;
    };
    
    // Handle scroll synchronization
    const syncScroll = (e) => {
      if (timeLabels.value) {
        timeLabels.value.scrollTop = e.target.scrollTop;
      }
    };
    
    onMounted(async () => {
      try {
        // Ensure the tracker exists
        if (typeof window !== 'undefined' && !window.__availabilityHeatmapTracker) {
          window.__availabilityHeatmapTracker = {
            initialized: {},
            loading: {}
          };
        }
        
        // Check if this specific instance for this event ID has already been initialized
        const eventId = route.params.id;
        const instanceKey = `${eventId}_${instanceId.value}`;
        
        if (window.__availabilityHeatmapTracker.initialized[instanceKey]) {
          console.log(`AvailabilityHeatmap instance ${instanceId.value}: Already initialized for event ${eventId}`);
          loading.value = false;
          return;
        }

        // Check if data for this event is currently being loaded by another instance
        if (window.__availabilityHeatmapTracker.loading[eventId]) {
          console.log(`AvailabilityHeatmap instance ${instanceId.value}: Another instance is loading event ${eventId}`);
          // Wait for loading to complete
          const checkInterval = setInterval(() => {
            if (!window.__availabilityHeatmapTracker.loading[eventId]) {
              clearInterval(checkInterval);
              loading.value = false;
              dataLoaded.value = true;
              window.__availabilityHeatmapTracker.initialized[instanceKey] = true;
            }
          }, 100);
          return;
        }
        
        // Check if event data is already loaded to avoid unnecessary API calls
        if (eventData.value?.id === eventId && Object.keys(eventData.value).length > 0) {
          console.log(`AvailabilityHeatmap instance ${instanceId.value}: Data already loaded for event ${eventId}, skipping API call`);
          dataLoaded.value = true;
          loading.value = false;
          window.__availabilityHeatmapTracker.initialized[instanceKey] = true;
        } 
        // Only load data if it hasn't been loaded already
        else if (!dataLoaded.value) {
          loading.value = true;
          console.log(`AvailabilityHeatmap instance ${instanceId.value}: Loading data once for event ${eventId}`);
          
          // Mark as loading
          window.__availabilityHeatmapTracker.loading[eventId] = true;
          
          try {
            // Use the ActionTypes enum value directly
            await store.dispatch(ActionTypes.loadAvailabilities, eventId);
            dataLoaded.value = true;
          } finally {
            // Always mark as done loading, even if there was an error
            window.__availabilityHeatmapTracker.loading[eventId] = false;
            loading.value = false;
          }
        }
        
        // Mark this instance as initialized
        window.__availabilityHeatmapTracker.initialized[instanceKey] = true;
        
        // Add resize listener
        window.addEventListener('resize', updateWindowWidth);
      } catch (err) {
        console.error(`AvailabilityHeatmap instance ${instanceId.value} load error:`, err);
        error.value = err.message;
        loading.value = false;
      }
    });
    
    onUnmounted(() => {
      // Clean up event listener
      window.removeEventListener('resize', updateWindowWidth);
      console.log(`AvailabilityHeatmap instance ${instanceId.value} unmounted`);
      
      // Clean up the initialization flag for this instance
      const eventId = route.params.id;
      const instanceKey = `${eventId}_${instanceId.value}`;
      if (typeof window !== 'undefined' && window.__availabilityHeatmapTracker) {
        delete window.__availabilityHeatmapTracker.initialized[instanceKey];
      }
    });
    
    // Compute dates per page based on window width (same logic as Calendar component)
    const datesPerPage = computed(() => {
      return windowWidth.value <= 768 ? 3 : 5;
    });
    
    // Get visible dates based on current page
    const visibleDates = computed(() => {
      if (!eventData.value?.selected_dates || !eventData.value.selected_dates.length) {
        return [];
      }
      
      const startIdx = currentPage.value * datesPerPage.value;
      const endIdx = startIdx + datesPerPage.value;
      
      return eventData.value.selected_dates.slice(startIdx, endIdx);
    });
    
    // Extract time slots from event data - fixed to match exactly with the calendar
    const timeSlots = computed(() => {
      if (!eventData.value?.start_time || !eventData.value?.end_time) return [];
      
      // Parse start and end hours
      const [startHour, startMinute] = eventData.value.start_time.split(':').map(Number);
      const [endHour, endMinute] = eventData.value.end_time.split(':').map(Number);
      
      // Create array of time slots in 30 minute increments
      const slots = [];
      
      // Start from first hour
      for (let hour = startHour; hour <= endHour; hour++) {
        // For the first hour, check if we should include the :00 slot
        if (hour === startHour && startMinute === 30) {
          // Start from :30 if the start time is HH:30
          slots.push(`${hour.toString().padStart(2, '0')}:30`);
        } else {
          // Otherwise include both :00 and :30
          slots.push(`${hour.toString().padStart(2, '0')}:00`);
          
          // Only add the :30 slot if we're not at the end hour with 00 minutes
          if (!(hour === endHour && endMinute === 0)) {
            slots.push(`${hour.toString().padStart(2, '0')}:30`);
          }
        }
      }
      
      return slots;
    });
    
    // Format a date for display in the header
    const formatDayHeader = (dateStr) => {
      try {
        const date = new Date(`${dateStr}T00:00:00`);
        return format(date, 'E, MMM d');
      } catch (err) {
        console.error('Error formatting day header:', err);
        return dateStr;
      }
    };
    
    // Format a time slot for display
    const formatTimeLabel = (timeStr) => {
      try {
        // Parse the time string (assuming HH:mm format)
        const [hours, minutes] = timeStr.split(':').map(Number);
        
        // Create a date object for today with the specified time
        const date = new Date();
        date.setHours(hours, minutes, 0, 0);
        
        // Format for display (e.g., "9:00 AM")
        return format(date, 'h:mm a');
      } catch (err) {
        console.error('Error formatting time label:', err);
        return timeStr;
      }
    };
    
    // Get the timestamp for a specific date and time combination
    const getTimestamp = (dateStr, timeStr) => {
      try {
        // Create date in local timezone
        const localDate = new Date(`${dateStr}T00:00:00`);
        
        // Get Unix timestamp for start of day in local timezone
        const unixStart = Math.floor(new Date(
          localDate.getFullYear(),
          localDate.getMonth(),
          localDate.getDate(),
          0, 0, 0, 0
        ).getTime() / 1000);
        
        // Add hours and minutes
        const [hours, minutes] = timeStr.split(':').map(Number);
        const timestamp = (unixStart + (hours * 3600) + (minutes * 60)).toString();
        
        return timestamp;
      } catch (err) {
        console.error('Error getting timestamp:', err);
        return null;
      }
    };
    
    // Get count of available users for a specific date and time
    const getAvailableCount = (dateStr, timeStr) => {
      if (!eventData.value?.availability) return 0;
      
      const timestamp = getTimestamp(dateStr, timeStr);
      if (!timestamp) return 0;
      
      const users = eventData.value.availability[timestamp] || [];
      return users.length;
    };
    
    // Get maximum possible user count for color scaling
    const maxUserCount = computed(() => {
      if (!eventData.value?.users) return 0;
      return eventData.value.users.length;
    });
    
    // Generate a color based on the number of available users
    const getCellColor = (dateStr, timeStr) => {
      const count = getAvailableCount(dateStr, timeStr);
      if (count === 0) return '#f0f0f0';
      
      // Determine the opacity based on the ratio of available users
      const ratio = count / maxUserCount.value;
      
      // For green color scheme with increasing intensity
      return `rgba(76, 175, 80, ${ratio * 0.9 + 0.1})`;
    };
    
    // Track the selected cell
    const isSelected = (dateStr, timeStr) => {
      if (!selectedDateTime.value) return false;
      return selectedDateTime.value === `${dateStr}T${timeStr}`;
    };
    
    // Handle cell selection
    const selectCell = (dateStr, timeStr) => {
      // Toggle selection
      if (selectedDateTime.value === `${dateStr}T${timeStr}`) {
        selectedDateTime.value = null;
      } else {
        selectedDateTime.value = `${dateStr}T${timeStr}`;
      }
    };
    
    // Clear the current selection
    const clearSelection = () => {
      selectedDateTime.value = null;
    };
    
    // Format the selected date and time for display
    const formatSelectedDateTime = computed(() => {
      if (!selectedDateTime.value) return '';
      
      try {
        const [dateStr, timeStr] = selectedDateTime.value.split('T');
        const dateTime = new Date(`${dateStr}T${timeStr}:00`);
        
        return format(dateTime, 'EEEE, MMMM d, yyyy \'at\' h:mm a');
      } catch (err) {
        console.error('Error formatting selected date time:', err);
        return selectedDateTime.value;
      }
    });
    
    // Get users available at the selected time
    const selectedUsers = computed(() => {
      if (!selectedDateTime.value || !eventData.value?.availability) return [];
      
      const [dateStr, timeStr] = selectedDateTime.value.split('T');
      const timestamp = getTimestamp(dateStr, timeStr);
      if (!timestamp) return [];
      
      const userIds = eventData.value.availability[timestamp] || [];
      
      // Map user IDs to user objects
      return userIds
        .map(id => {
          const user = eventData.value.users.find(u => u.id === id);
          return user || { id, name: id }; // Fallback if user not found
        });
    });
    
    // Get comma-separated list of available user names
    const selectedUsersNames = computed(() => {
      return selectedUsers.value.map(user => user.name).join(', ');
    });
    
    // Check if there's any availability data
    const hasAvailabilityData = computed(() => {
      if (!eventData.value?.availability) return false;
      
      // Check if there's at least one time slot with users
      return Object.values(eventData.value.availability).some(users => users && users.length > 0);
    });
    
    // Reset selection when page changes
    watch(currentPage, () => {
      selectedDateTime.value = null;
    });
    
    // Update dataLoaded when eventData changes to prevent unnecessary reloads
    watch(() => eventData.value?.id, (newId) => {
      const eventId = route.params.id;
      if (newId === eventId && Object.keys(eventData.value || {}).length > 0) {
        console.log(`AvailabilityHeatmap instance ${instanceId.value}: Data updated for event ${eventId}`);
        dataLoaded.value = true;
        loading.value = false;
      }
    }, { immediate: true });
    
    return {
      loading,
      error,
      dataLoaded,
      instanceId: instanceId.value,
      visibleDates,
      timeSlots,
      formatDayHeader,
      formatTimeLabel,
      getAvailableCount,
      getCellColor,
      selectCell,
      isSelected,
      selectedDateTime,
      clearSelection,
      formatSelectedDateTime,
      selectedUsers,
      selectedUsersNames,
      hasAvailabilityData,
      timeLabels,
      gridContent,
      syncScroll
    };
  }
};
</script>

<style scoped>
.availability-heatmap {
  background-color: #f7f7f7;
  border-radius: 20px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  max-height: calc(40vh);
  display: flex;
  flex-direction: column;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    padding: 15px;
    border-radius: 15px;
    max-height: calc(50vh);
  }
  
  @media (max-width: 480px) {
    padding: 12px;
    border-radius: 15px;
    max-height: calc(60vh);
  }
}

.heatmap-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  
  @media (max-width: 480px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
}

h3 {
  margin: 0;
  color: #2c3e50;
  font-size: 1.25rem;
  
  @media (max-width: 768px) {
    font-size: 1.2rem;
  }
  
  @media (max-width: 480px) {
    font-size: 1.1rem;
  }
}

.view-toggle {
  display: flex;
  gap: 10px;
  
  @media (max-width: 768px) {
    gap: 5px;
  }
}

.toggle-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 12px;
  background-color: #f0f0f0;
  border: none;
  border-radius: 4px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background-color: #e0e0e0;
  }
  
  &.active {
    background-color: #7a003c;
    color: white;
  }
  
  @media (max-width: 768px) {
    padding: 6px 10px;
    font-size: 0.85rem;
  }
  
  @media (max-width: 480px) {
    padding: 5px 8px;
    
    span {
      display: none;
    }
  }
}

.heatmap-grid-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0; /* Important for proper flex child sizing */
}

.days-row {
  display: flex;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 8px;
  padding-bottom: 8px;
}

.time-column-header {
  width: 80px;
  flex-shrink: 0;
  
  @media (max-width: 768px) {
    width: 70px;
  }
  
  @media (max-width: 480px) {
    width: 50px;
  }
}

.day-column-header {
  flex: 1;
  text-align: center;
  font-weight: 500;
  font-size: 0.9rem;
  color: #2c3e50;
  white-space: nowrap;
  padding: 0 5px;
  
  @media (max-width: 768px) {
    font-size: 0.85rem;
  }
  
  @media (max-width: 480px) {
    font-size: 0.75rem;
    padding: 0 2px;
  }
}

/* Improved scroll synchronization system */
.scrollable-container {
  display: flex;
  flex: 1;
  min-height: 0; /* Important for flex layout */
  position: relative;
  overflow: hidden;
}

.time-labels-column {
  width: 80px;
  flex-shrink: 0;
  overflow-y: hidden; /* Hide scrollbar but allow JS sync */
  background-color: #f7f7f7;
  position: relative;
  z-index: 2;
  
  @media (max-width: 768px) {
    width: 70px;
  }
  
  @media (max-width: 480px) {
    width: 50px;
  }
}

.time-label {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 10px;
  font-size: 0.85rem;
  color: #666;
  border-bottom: 1px solid #f0f0f0;
  
  @media (max-width: 768px) {
    height: 35px;
    font-size: 0.8rem;
    padding-right: 8px;
  }
  
  @media (max-width: 480px) {
    height: 30px;
    font-size: 0.7rem;
    padding-right: 5px;
  }
}

.grid-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  max-height: calc(40vh - 120px);
  
  @media (max-width: 768px) {
    max-height: calc(50vh - 120px);
  }
  
  @media (max-width: 480px) {
    max-height: calc(60vh - 120px);
  }
  
  /* Custom scrollbar for better visibility */
  &::-webkit-scrollbar {
    width: 8px;
  }
  
  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 4px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #ccc;
    border-radius: 4px;
  }
  
  &::-webkit-scrollbar-thumb:hover {
    background: #aaa;
  }
}

.grid-rows {
  display: flex;
  flex-direction: column;
}

.time-row {
  display: flex;
  height: 40px;
  min-height: 40px;
  border-bottom: 1px solid #f0f0f0;
  
  @media (max-width: 768px) {
    height: 35px;
    min-height: 35px;
  }
  
  @media (max-width: 480px) {
    height: 30px;
    min-height: 30px;
  }
}

.heatmap-cell {
  flex: 1;
  min-width: 60px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid #f0f0f0;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    opacity: 0.8;
    transform: scale(1.02);
  }
  
  &.selected {
    border: 2px solid #7a003c;
    z-index: 1;
  }
  
  @media (max-width: 768px) {
    min-width: 50px;
  }
  
  @media (max-width: 480px) {
    min-width: 40px;
  }
}

.count-indicator {
  background-color: rgba(255, 255, 255, 0.7);
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
  font-weight: 500;
  
  @media (max-width: 768px) {
    width: 22px;
    height: 22px;
    font-size: 0.8rem;
  }
  
  @media (max-width: 480px) {
    width: 20px;
    height: 20px;
    font-size: 0.75rem;
  }
}

.time-details {
  margin-top: 15px;
  padding: 12px;
  background-color: #fff;
  border-radius: 8px;
  border-left: 4px solid #7a003c;
}

.time-details-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

h4 {
  margin: 0;
  font-size: 1rem;
  color: #2c3e50;
  
  @media (max-width: 768px) {
    font-size: 0.95rem;
  }
  
  @media (max-width: 480px) {
    font-size: 0.9rem;
  }
}

.clear-selection {
  background: none;
  border: none;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
  
  &:hover {
    color: #7a003c;
  }
}

.available-users {
  color: #333;
  font-size: 0.9rem;
  
  @media (max-width: 480px) {
    font-size: 0.85rem;
  }
}

.users-count {
  margin-bottom: 5px;
}

.users-list {
  color: #555;
}

.no-users {
  color: #666;
  font-style: italic;
}

.loading, .error, .no-data {
  padding: 30px;
  text-align: center;
  color: #666;
  
  @media (max-width: 768px) {
    padding: 20px;
  }
  
  @media (max-width: 480px) {
    padding: 15px;
    font-size: 0.9rem;
  }
}

.error {
  color: #dc3545;
}
</style>