<template>
  <transition name="fade" appear>
    <div class="event-deets ">
      <h3>Event Details</h3>
      <table class="detail-list">
        <tr>
          <th>Created On</th>
          <td>{{ $store.getters.getEventDetails.created }}</td>
        </tr>
        <tr>
          <th>Author</th>
          <td>{{ $store.getters.getEventDetails.author }}</td>
        </tr>
        <tr>
          <th>Participants</th>
          <td>{{ $store.getters.getEventDetails.participants }}</td>
        </tr>
        <tr>
          <th>Time Zone</th>
          <td>Eastern Standard Time</td>
        </tr>
      </table>

      <h3 class="top-dates">Top 3 Dates/Times</h3>
      <span class="hover-text">Hover over time slot to view participants</span>
      <div class="top-slots">
        <div v-for="slot in topTimeSlots" :key="slot.timestamp" class="slot"
          @mouseenter="handleMouseEnter(slot.timestamp)" @mouseleave="handleMouseLeave"
          @touchstart="handleTouchStart(slot.timestamp)" @touchend="handleTouchEnd">
          <div class="slot-header">
            <span class="date">{{ formatDate(slot.timestamp) }}</span>
            <span class="time">{{ formatTime(slot.timestamp) }}</span>
          </div>
          <div class="participants-count">
            {{ slot.users.length }} participants
          </div>
          <div class="names" :class="{ show: hoveredSlot === slot.timestamp }">
            {{ formatUsers(slot.users) }}
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
// EventDetails.vue
<script>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import { format, fromUnixTime } from 'date-fns';

export default {
  name: 'EventDetails',
  setup() {
    const store = useStore();
    const hoveredSlot = ref(null);

    const formatDate = (timestamp) => {
      return format(fromUnixTime(parseInt(timestamp)), 'EEE, MMM d');
    };

    const formatTime = (timestamp) => {
      return format(fromUnixTime(parseInt(timestamp)), 'h:mm a');
    };

    const formatUsers = (userIds) => {
      const eventData = store.state.eventData;
      if (!eventData?.users) return '';
      return userIds
        .map(id => eventData.users.find(u => u.id === id)?.name || id)
        .join(', ');
    };

    const topTimeSlots = computed(() => {
      const eventData = store.state.eventData;
      if (!eventData?.availability) return [];

      // Get all slots with users
      const slots = Object.entries(eventData.availability)
        .map(([timestamp, users]) => ({
          timestamp,
          users: users || [],
          date: formatDate(timestamp),
          time: formatTime(timestamp)
        }))
        .filter(slot => slot.users.length > 0)
        .sort((a, b) => {
          // Sort by number of users first (descending)
          if (b.users.length !== a.users.length) {
            return b.users.length - a.users.length;
          }
          // Then by timestamp (ascending)
          return parseInt(a.timestamp) - parseInt(b.timestamp);
        })
        .slice(0, 3);  // Get top 3

      return slots;
    });

    const handleMouseEnter = (timestamp) => {
      hoveredSlot.value = timestamp;
    };

    const handleMouseLeave = () => {
      hoveredSlot.value = null;
    };
    
    // Add touch support for mobile devices
    const handleTouchStart = (timestamp) => {
      hoveredSlot.value = timestamp;
    };
    
    const handleTouchEnd = () => {
      // We'll keep the slot expanded on mobile until another is touched
      // hoveredSlot.value = null;
    };

    return {
      topTimeSlots,
      formatDate,
      formatTime,
      formatUsers,
      hoveredSlot,
      handleMouseEnter,
      handleMouseLeave,
      handleTouchStart,
      handleTouchEnd
    };
  }
};
</script>


<style lang="scss" scoped>
.event-deets {
  margin-top: 20px;
  padding: 10px 20px;
  border-radius: 20px;
  background-color: white;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    margin-top: 15px;
    padding: 10px 15px;
    border-radius: 15px;
  }
  
  @media (max-width: 480px) {
    margin-top: 10px;
    padding: 8px 12px;
    border-radius: 12px;
  }

  h3 {
    font-size: 20px;
    font-weight: bold;
    margin-bottom: 10px;
    color: rgb(99, 99, 99);
    margin-top: 20px;
    margin-left: 10px;
    
    /* Mobile responsiveness */
    @media (max-width: 768px) {
      font-size: 18px;
      margin-left: 5px;
      margin-top: 15px;
    }
    
    @media (max-width: 480px) {
      font-size: 16px;
      margin-bottom: 8px;
      margin-top: 12px;
    }
  }
}

.detail-list {
  width: 100%;
  margin-left: 10px;
  margin-right: 10px;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    margin-left: 5px;
    margin-right: 5px;
  }
  
  @media (max-width: 480px) {
    margin-left: 2px;
    margin-right: 2px;
  }

  tr {
    color: rgb(99, 99, 99);
    font-size: 12px;
    
    /* Mobile responsiveness */
    @media (max-width: 480px) {
      font-size: 11px;
    }

    th {
      font-weight: normal;
      text-transform: uppercase;
      text-align: left;
      
      /* Mobile responsiveness */
      @media (max-width: 480px) {
        padding-right: 8px;
      }
    }

    td {
      text-align: right;
      
      /* Mobile responsiveness */
      @media (max-width: 480px) {
        word-break: break-word;
      }
    }
  }
}

.hover-text{
  font-size: 13px;
  color: #66666675;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    font-size: 12px;
  }
  
  @media (max-width: 480px) {
    font-size: 11px;
    display: block;
    margin-bottom: 5px;
  }
}

.top-dates {
  margin-top: 30px;
  border-top: 1px solid #eee;
  padding-top: 20px;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    margin-top: 25px;
    padding-top: 15px;
  }
  
  @media (max-width: 480px) {
    margin-top: 20px;
    padding-top: 12px;
  }
}

.top-slots {
  margin: 10px;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    margin: 5px;
  }
}

.slot {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 10px;
  cursor: pointer;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    padding: 10px;
  }
  
  @media (max-width: 480px) {
    padding: 8px;
    margin-bottom: 8px;
    border-radius: 6px;
  }

  .slot-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 8px;
    color: #2c3e50;
    font-weight: bold;
    
    /* Mobile responsiveness */
    @media (max-width: 480px) {
      margin-bottom: 5px;
      font-size: 0.95em;
    }
  }

  .participants-count {
    color: #4CAF50;
    font-size: 0.9em;
    margin-bottom: 4px;
    
    /* Mobile responsiveness */
    @media (max-width: 480px) {
      font-size: 0.85em;
      margin-bottom: 3px;
    }
  }

  .names {
    color: #666;
    font-size: 0.9em;
    height: 0;
    overflow: hidden;
    transition: height 0.3s ease-in-out;
    
    /* Mobile responsiveness */
    @media (max-width: 480px) {
      font-size: 0.85em;
    }

    &.show {
      height: auto;
    }
  }
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: all 2s ease-in;
}

/* Touch device enhancements for mobile */
@media (hover: none) {
  .hover-text {
    content: "Tap on time slot to view participants";
  }
  
  .slot {
    position: relative;
    
    &::after {
      content: "";
      position: absolute;
      top: 50%;
      right: 10px;
      width: 8px;
      height: 8px;
      border-right: 2px solid #666;
      border-bottom: 2px solid #666;
      transform: translateY(-50%) rotate(45deg);
      transition: transform 0.2s ease;
    }
    
    &:active {
      background-color: #f0f0f0;
    }
  }
}
</style>