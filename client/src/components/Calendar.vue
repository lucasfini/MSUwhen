<template>
  <div class="calendar-container">
    <div class="calendar-and-list">
      <div class="calendar-wrapper">
        <div class="outer">
          <div class="timelabels">
            <span v-for="tlabel in timeLabels" :key="tlabel">{{ tlabel }}</span>
          </div>
          <div class="calendar">
            <div class="day" v-for="(day, idx) in result" :key="idx">
              <div class="daylabel">
                <span>{{ getDate(day[0]) }}</span>
                <p>{{ getDay(day[0]) }}</p>
              </div>
              <HourBox :day="day" :idx="idx" :key="availabilityUpdateKey" />
            </div>
          </div>
        </div>
      </div>
      <!-- Set a stable key that won't change and force re-renders -->
      <AvailabilityViewer key="availability-view" />
    </div>
  </div>
</template>

<script>
import { ActionTypes } from "@/store/actions";
import { getDate, getDay } from "../utils/utils";
import HourBox from "./HourBox.vue";
import AvailabilityViewer from "./AvailabilityViewer.vue";
import { useRoute } from "vue-router";
import { useStore } from "vuex";
import { computed, toRefs, ref, watchEffect, onMounted, onUnmounted } from "vue";
import { trackDataOperation } from "../utils/loginCyclePrevention"; // Import the utility

export default {
  components: { HourBox, AvailabilityViewer },
  props: {
    page: {
      type: Number,
      required: true,
    },
    userName: {
      type: String,
      required: false,
      default: ""
    }
  },
  emits: ["update:datesPerPage"],
  setup(props, { emit }) {
    const route = useRoute();
    const store = useStore();
    const { page } = toRefs(props);
    const availabilityUpdateKey = ref(0);
    const loading = ref(true);
    const windowWidth = ref(window.innerWidth);
    const dataLoaded = ref(false); // Track if data has been loaded

    // Handle window resize events
    const handleResize = () => {
      windowWidth.value = window.innerWidth;
      // Emit the change in dates per page to parent component
      emit("update:datesPerPage", datesPerPage.value);
    };

    onMounted(async () => {
      if (route.params.id) {
        // Only load data if not already loaded
        if (!dataLoaded.value && !store.state.eventData?.id) {
          loading.value = true;
          
          // Use trackDataOperation to prevent duplicate loads
          const loadResult = await trackDataOperation(
            'loadAvailabilities', 
            route.params.id,
            async () => {
              console.log(`Calendar: Loading data for event ${route.params.id}`);
              return store.dispatch(ActionTypes.loadAvailabilities, route.params.id);
            }
          );
          
          if (loadResult) {
            dataLoaded.value = true;
          }
          
          loading.value = false;
        } else {
          console.log('Calendar: Data already loaded, skipping API call');
          dataLoaded.value = true;
          loading.value = false;
        }
      }
      
      // Add resize event listener
      window.addEventListener('resize', handleResize);
      
      // Emit initial value
      emit("update:datesPerPage", datesPerPage.value);
    });
    
    onUnmounted(() => {
      // Clean up resize event listener
      window.removeEventListener('resize', handleResize);
    });

    const availability = computed(() => store.getters.getAvailability || {});
    const eventData = computed(() => store.getters.getEventData);
    
    // Watch for changes in eventData to update dataLoaded state
    watchEffect(() => {
      if (eventData.value?.id === route.params.id && Object.keys(eventData.value || {}).length > 0) {
        dataLoaded.value = true;
        loading.value = false;
      }
    });
    
    // Compute dates per page based on window width
    const datesPerPage = computed(() => {
      return windowWidth.value <= 768 ? 3 : 5;
    });

    const result = computed(() => {
      if (loading.value || !eventData.value || !eventData.value.selected_dates?.length) {
        return [[]];
      }

      const startIdx = page.value * datesPerPage.value;
      const pageDates = eventData.value.selected_dates.slice(startIdx, startIdx + datesPerPage.value);

      return pageDates.map(dateStr => {
        // Create date in local timezone
        const localDate = new Date(dateStr + 'T00:00:00');
        
        // Get Unix timestamp for start of day in local timezone
        const unixStart = Math.floor(new Date(
          localDate.getFullYear(),
          localDate.getMonth(),
          localDate.getDate(),
          0, 0, 0, 0
        ).getTime() / 1000);
        
        const [startHour] = eventData.value.start_time.split(':').map(Number);
        const [endHour] = eventData.value.end_time.split(':').map(Number);
        
        const slots = [];
        for (let hour = startHour; hour <= endHour; hour++) {
          // Add full hour slot
          slots.push((unixStart + (hour * 3600)).toString());
          // Add half hour slot
          slots.push((unixStart + (hour * 3600) + 1800).toString());
        }
        
        return slots;
      });
    });

    // Update pageNumbers calculation based on datesPerPage
    const pageNumbers = computed(() => {
      if (!eventData.value || !eventData.value.selected_dates?.length) return 0;
      return Math.ceil(eventData.value.selected_dates.length / datesPerPage.value) - 1;
    });

    // Watch for changes in datesPerPage and emit them
    watchEffect(() => {
      emit("update:datesPerPage", datesPerPage.value);
    });

    const timeLabels = computed(() => {
      if (!eventData.value?.start_time || !eventData.value?.end_time) return [];

      const [startHour] = eventData.value.start_time.split(':').map(Number);
      const [endHour] = eventData.value.end_time.split(':').map(Number);
      
      const labels = [];
      for (let hour = startHour; hour <= endHour; hour++) {
        labels.push(`${hour.toString().padStart(2, '0')}:00`);
        labels.push(`${hour.toString().padStart(2, '0')}:30`);
      }
      return labels;
    });
    
    const updateAvailability = (payload) => {
      store.dispatch(ActionTypes.updateAvailability, payload);
      availabilityUpdateKey.value++;
    };

    return {
      updateAvailability,
      availability,
      result,
      getDate,
      getDay,
      timeLabels,
      availabilityUpdateKey,
      loading,
      eventData,
      pageNumbers,
      datesPerPage,
      dataLoaded
    };
  },
};
</script>

<style lang="scss" scoped>
/* No changes to CSS */
.calendar-container {
 display: flex;
 flex-direction: column;
 margin: 20px;
 gap: 2rem;
 align-items: center;
 
 /* Mobile responsiveness */
 @media (max-width: 768px) {
   margin: 15px;
   gap: 1.5rem;
 }
 
 @media (max-width: 480px) {
   margin: 10px;
   gap: 1rem;
 }
}

.calendar-and-list {
 display: flex;
 flex-direction: column;
 gap: 2rem;
 width: 100%;
 
 /* Mobile responsiveness */
 @media (max-width: 768px) {
   gap: 1.5rem;
 }
 
 @media (max-width: 480px) {
   gap: 1rem;
 }
}

.calendar-wrapper {
  width: 100%;
  overflow-x: auto; /* Add horizontal scrolling for small screens */
  
  /* Mobile responsiveness - hide scrollbar but allow scrolling */
  @media (max-width: 768px) {
    &::-webkit-scrollbar {
      height: 4px;
    }
    
    &::-webkit-scrollbar-thumb {
      background-color: rgba(0, 0, 0, 0.2);
      border-radius: 4px;
    }
  }
}

.outer {
  position: relative;
  display: flex;
  flex-direction: row;
  justify-content: center;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    /* Ensure minimum width for scrollable area */
    justify-content: flex-start;
  }
  
  @media (max-width: 480px) {
   
  }
}

.calendar {
  display: inline-flex;
  flex-direction: row;
  justify-content: center;
  border-radius: 20px;
  overflow: hidden;
  background-color: #f7f7f7;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    border-radius: 15px;
  }
  
  @media (max-width: 480px) {
    border-radius: 10px;
  }
}

.timelabels {
  color: #686868;
  padding-top: 80px;
  padding-bottom: 25px;
  display: flex;
  align-self: stretch;
  flex-direction: column;
  justify-content: space-between;
  margin-right: 15px;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  text-align: right;
  white-space: nowrap;

  span {
    font-size: 0.8rem;
    
    /* Mobile responsiveness */
    @media (max-width: 480px) {
      font-size: 0.7rem;
    }
  }
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    padding-top: 70px;
    padding-bottom: 20px;
    margin-right: 10px;
  }
  
  @media (max-width: 480px) {
    padding-top: 60px;
    padding-bottom: 15px;
    margin-right: 5px;
  }
}

.hour-label {
  margin: 0px 5px;
  display: inline-block;
  width: 50px;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    width: 40px;
    margin: 0px 3px;
  }
}

.day {
  text-align: center;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    min-width: 75px; /* Ensure minimum width for each day column */
  }
  
  @media (max-width: 480px) {
    min-width: 65px;
  }
}

.daylabel {
  color: #686868;
  top: -35px;
  text-align: center;
  align-self: center;
  display: inline-block;
  white-space: normal;
  width: 100%;
  margin: 10px 0;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    margin: 8px 0;
  }
  
  @media (max-width: 480px) {
    margin: 6px 0;
  }

  span {
    overflow-x: scroll;
    white-space: nowrap;
    font-size: 1.5rem;
    user-select: none;
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    
    /* Mobile responsiveness */
    @media (max-width: 768px) {
      font-size: 1.3rem;
    }
    
    @media (max-width: 480px) {
      font-size: 1.1rem;
    }
  }

  p {
    font-size: 1rem;
    padding: 0;
    margin: 0;
    margin-top: 5px;
    text-transform: uppercase;
    user-select: none;
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    
    /* Mobile responsiveness */
    @media (max-width: 768px) {
      font-size: 0.9rem;
      margin-top: 3px;
    }
    
    @media (max-width: 480px) {
      font-size: 0.8rem;
      margin-top: 2px;
    }
  }
}

.hours {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-template-rows: repeat(10, 1fr);
}
</style>