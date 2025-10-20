<!-- AvailabilityList.vue -->
<template>
  <div class="availability-list">
    <div class="list-header">
      <h3>Availability Summary</h3>
      <div class="view-toggle">
        <button 
          @click="$emit('view-change', 'heatmap')" 
          class="toggle-btn"
        >
          <i class="fas fa-th"></i>
          <span>Heatmap</span>
        </button>
        <button 
          @click="$emit('view-change', 'list')" 
          class="toggle-btn active"
        >
          <i class="fas fa-list"></i>
          <span>List</span>
        </button>
      </div>
    </div>
    
    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="groupedAvailability.length" class="availability-content">
      <div v-for="group in groupedAvailability" :key="group.day" class="day-group">
        <h4 class="day-header">{{ group.day }}</h4>
        <div v-for="slot in group.slots" :key="slot.timestamp" class="time-slot">
          <div class="participants">
            <span class="participant-count">{{ slot.users.length }}</span>
            <span class="time">{{ slot.time }}</span>
          </div>
          <div class="names">{{ slot.names }}</div>
        </div>
      </div>
    </div>
    <div v-else class="no-data">No availability data yet</div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { useStore } from 'vuex';
import { useRoute } from 'vue-router';
import { format, fromUnixTime } from 'date-fns';

export default {
  emits: ['view-change'], // Add emit for view switching
  setup() {
    const store = useStore();
    const route = useRoute();
    const loading = ref(true);
    const error = ref(null);

    const eventData = computed(() => store.state.eventData);

    onMounted(async () => {
      try {
        await store.dispatch('loadAvailabilities', route.params.id);
        loading.value = false;
      } catch (err) {
        error.value = err.message;
        loading.value = false;
      }
    });

    const formatTime = (timestamp) => {
      try {
        const date = fromUnixTime(parseInt(timestamp));
        return format(date, 'h:mm a');
      } catch (error) {
        console.error('Error formatting time:', error);
        return 'Invalid Time';
      }
    };

    const formatDate = (timestamp) => {
      try {
        const date = fromUnixTime(parseInt(timestamp));
        return format(date, 'EEEE, MMMM d, yyyy');
      } catch (error) {
        console.error('Error formatting date:', error);
        return 'Invalid Date';
      }
    };

    const getUserNames = (userIds) => {
      if (!eventData.value?.users || !userIds) return '';
      return userIds
        .map(id => eventData.value.users.find(u => u.id === id)?.name || id)
        .join(', ');
    };

    const groupedAvailability = computed(() => {
      if (!eventData.value?.availability) return [];

      const groups = {};
      
      // Filter and sort all timestamps with users
      const availableSlots = Object.entries(eventData.value.availability)
        .filter(([_, users]) => users && users.length > 0)
        .map(([timestamp, users]) => ({
          timestamp,
          users,
          date: formatDate(timestamp),
          time: formatTime(timestamp),
          names: getUserNames(users)
        }))
        .sort((a, b) => parseInt(a.timestamp) - parseInt(b.timestamp));

      // Group by date
      availableSlots.forEach(slot => {
        if (!groups[slot.date]) {
          groups[slot.date] = {
            day: slot.date,
            slots: []
          };
        }
        groups[slot.date].slots.push(slot);
      });

      // Sort groups by date
      return Object.values(groups)
        .sort((a, b) => new Date(a.day) - new Date(b.day));
    });

    return {
      loading,
      error,
      groupedAvailability
    };
  }
};
</script>

<style scoped>
.availability-list {
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  flex-direction: column;
  max-height: calc(40vh); /* Full viewport height minus margins */
  overflow-y: auto;
  display: flex;
  top: 20px;
  padding: 20px;
  background-color: #f7f7f7;
  border-radius: 20px;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    margin: 5px;
    padding: 15px;
    max-height: calc(50vh);
  }
  
  @media (max-width: 480px) {
    margin: 2px;
    padding: 12px;
    border-radius: 15px;
    max-height: calc(60vh);
  }
}

/* New header with view toggle */
.list-header {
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

/* View toggle styling to match heatmap component */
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

h3 {
  margin-top: 0;
  color: #2c3e50;
  margin-bottom: 0; /* Adjusted for the new header layout */
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    font-size: 1.3em;
  }
  
  @media (max-width: 480px) {
    font-size: 1.2em;
  }
}

.day-group {
  margin-bottom: 20px;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    margin-bottom: 15px;
  }
}

.day-header {
  color: #2c3e50;
  border-bottom: 2px solid #eee;
  padding-bottom: 8px;
  margin-bottom: 12px;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    font-size: 1.1em;
  }
  
  @media (max-width: 480px) {
    font-size: 1em;
    padding-bottom: 6px;
    margin-bottom: 10px;
  }
}

.time-slot {
  padding: 10px;
  margin-bottom: 8px;
  background-color: #f8f9fa;
  border-radius: 6px;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    padding: 8px;
    margin-bottom: 6px;
    border-radius: 5px;
  }
}

.participants {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
}

.participant-count {
  background-color: #4CAF50;
  color: white;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 10px;
  font-size: 0.9em;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    width: 22px;
    height: 22px;
    margin-right: 8px;
    font-size: 0.8em;
  }
}

.time {
  font-weight: bold;
  color: #2c3e50;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    font-size: 0.95em;
  }
}

.names {
  color: #666;
  font-size: 0.9em;
  margin-left: 34px;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    word-break: break-word;
  }
  
  @media (max-width: 480px) {
    margin-left: 30px;
    font-size: 0.85em;
  }
}

.loading, .error, .no-data {
  text-align: center;
  padding: 20px;
  color: #666;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    padding: 15px;
    font-size: 0.9em;
  }
}

.error {
  color: #dc3545;
}

.availability-content {
  overflow-y: auto;
}
</style>