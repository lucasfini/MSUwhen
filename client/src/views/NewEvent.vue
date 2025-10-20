<template>
  <transition>
    <div class="event-container">
      <div class="event-card">
        <h2 class="form-title">Create New Event</h2>
        <form @submit.prevent="submitHandler">
          <div class="form-group">
            <label for="event-name">Event Name</label>
            <input 
              data-test="eventname" 
              type="text" 
              v-model="name" 
              placeholder="Enter your event name"
              class="form-input" 
            />
            <p v-if="error.name" class="error">{{ error.name }}</p>
          </div>

          <!-- Quick Select Buttons -->
          <div class="form-group">
            <label class="section-label">Quick Select</label>
            <div class="quick-select-buttons">
              <button type="button" @click="selectToday" class="quick-btn">
                Today
              </button>
              <button type="button" @click="selectCurrentWeekWorkdays" class="quick-btn">
                This Week (Mon-Fri)
              </button>
              <button type="button" @click="selectNextWeekWorkdays" class="quick-btn">
                Next Week (Mon-Fri)
              </button>
            </div>
          </div>

          <!-- Month Navigation -->
          <div class="month-navigation">
            <button type="button" @click="previousMonth" class="nav-btn">
              <span class="nav-icon">←</span> Previous
            </button>
            <span class="current-month">{{ currentMonthDisplay }}</span>
            <button type="button" @click="nextMonth" class="nav-btn">
              Next <span class="nav-icon">→</span>
            </button>
          </div>

          <!-- Calendar Days Selection -->
          <div class="calendar">
            <div class="weekday-headers">
              <span v-for="day in weekDays" :key="day" :class="{ 'weekend': day === 'Sun' || day === 'Sat' }">
                {{ day }}
              </span>
            </div>
            <div class="days-grid">
              <button 
                v-for="(day, index) in displayedDays" 
                :key="index" 
                type="button" 
                @click="toggleDay(day)" 
                :class="[
                  'day-btn',
                  {
                    'selected': day.isSelected,
                    'other-month': day.isOtherMonth,
                    'weekend': day.isWeekend,
                    'disabled': day.isPast
                  }
                ]" 
                :disabled="day.isPast"
              >
                <div class="day-number">{{ day.date.getDate() }}</div>
              </button>
            </div>
          </div>
          <p v-if="error.days" class="error">{{ error.days }}</p>

          <!-- Selected Dates Display -->
          <div class="form-group" v-if="selectedDatesDisplay.length">
            <label class="section-label">Selected Dates</label>
            <div class="selected-dates-container">
              <div class="selected-dates-list">
                <div v-for="(dateGroup, index) in groupedSelectedDates" :key="index" class="selected-dates-row">
                  {{ dateGroup.join(', ') }}
                </div>
              </div>
            </div>
          </div>

          <!-- Time Selection -->
          <div class="time-selection">
            <div class="time-group">
              <label for="stime">Start Time</label>
              <input type="time" name="stime" v-model="stime" class="time-input" />
              <p v-if="error.stime" class="error">{{ error.stime }}</p>
            </div>

            <div class="time-group">
              <label for="etime">End Time</label>
              <input type="time" name="etime" v-model="etime" class="time-input" />
              <p v-if="error.etime" class="error">{{ error.etime }}</p>
            </div>
          </div>
        </form>
        <button type="submit" @click="submitHandler" class="submit-btn">Create Event</button>
      </div>
    </div>
  </transition>
</template>

<script>
import { instance } from "../api";
import { MutationType } from '../store/mutations';
export default {
  data() {
    return {
      name: "",
      stime: "09:00",
      etime: "17:00",
      currentDate: new Date(),
      selectedDays: new Set(),
      displayedDays: [],
      weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      error: {
        name: "",
        days: "",
        stime: "",
        etime: "",
      },
    };
  },
  computed: {
    currentMonthDisplay() {
      return this.currentDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric'
      });
    },
    selectedDatesDisplay() {
      return Array.from(this.selectedDays)
        .sort((a, b) => new Date(a) - new Date(b))
        .map(date => new Date(date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          weekday: 'short'
        }));
    },
    groupedSelectedDates() {
      const dates = this.selectedDatesDisplay;
      const groups = [];
      for (let i = 0; i < dates.length; i += 4) {
        groups.push(dates.slice(i, i + 4));
      }
      return groups;
    }
  },
  mounted() {
    this.initializeCalendar();
  },
  methods: {
    initializeCalendar() {
      this.generateCalendarDays();
    },
    generateCalendarDays() {
      const year = this.currentDate.getFullYear();
      const month = this.currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      const days = [];

      // Add days from previous month
      const firstDayOfWeek = firstDay.getDay();
      for (let i = firstDayOfWeek - 1; i >= 0; i--) {
        const date = new Date(year, month, -i);
        days.push(this.createDayObject(date, true));
      }

      // Add days of current month
      for (let date = 1; date <= lastDay.getDate(); date++) {
        const currentDate = new Date(year, month, date);
        days.push(this.createDayObject(currentDate, false));
      }

      // Add days from next month
      const remainingDays = 42 - days.length; // 6 rows * 7 days
      for (let i = 1; i <= remainingDays; i++) {
        const date = new Date(year, month + 1, i);
        days.push(this.createDayObject(date, true));
      }

      this.displayedDays = days;
    },
    createDayObject(date, isOtherMonth) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;

      return {
        date: new Date(date),
        isOtherMonth,
        isWeekend,
        isSelected: this.selectedDays.has(date.toDateString()),
        isPast: date < today
      };
    },
    toggleDay(day) {
      if (day.isPast) return;

      const dateStr = day.date.toDateString();
      if (this.selectedDays.has(dateStr)) {
        this.selectedDays.delete(dateStr);
      } else {
        this.selectedDays.add(dateStr);
      }
      this.generateCalendarDays();
    },
    selectToday() {
      const today = new Date();
      if (today.getDay() !== 0 && today.getDay() !== 6) { // Don't select if weekend
        this.selectedDays.clear();
        this.selectedDays.add(today.toDateString());
        this.generateCalendarDays();
      }
    },
    getWeekDates(startOfWeek) {
      const dates = new Set();
      const currentDay = new Date(startOfWeek);

      // Get Monday-Friday of the specified week
      for (let i = 0; i < 5; i++) {
        if (currentDay.getDay() !== 0 && currentDay.getDay() !== 6) {
          dates.add(new Date(currentDay).toDateString());
        }
        currentDay.setDate(currentDay.getDate() + 1);
      }

      return dates;
    },
    selectCurrentWeekWorkdays() {
      const today = new Date();
      const monday = new Date(today);
      const dayOfWeek = today.getDay();

      // Calculate Monday of current week
      monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

      this.selectedDays = this.getWeekDates(monday);
      this.generateCalendarDays();
    },
    selectNextWeekWorkdays() {
      const today = new Date();
      const nextMonday = new Date(today);
      const dayOfWeek = today.getDay();

      // Calculate next Monday
      nextMonday.setDate(today.getDate() + (8 - dayOfWeek));

      this.selectedDays = this.getWeekDates(nextMonday);
      this.generateCalendarDays();
    },
    previousMonth() {
      const newDate = new Date(this.currentDate);
      newDate.setMonth(newDate.getMonth() - 1);
      this.currentDate = newDate;
      this.generateCalendarDays();
    },
    nextMonth() {
      const newDate = new Date(this.currentDate);
      newDate.setMonth(newDate.getMonth() + 1);
      this.currentDate = newDate;
      this.generateCalendarDays();
    },
    async submitHandler() {
      if (!this.validateForm()) return;

      const selectedDates = Array.from(this.selectedDays)
        .map(dateStr => new Date(dateStr))
        .sort((a, b) => a - b);

      const formattedDates = selectedDates.map(date => 
        date.toISOString().split('T')[0]
      );

      // Store selected dates in Vuex
      this.$store.commit(MutationType.SetSelectedDates, formattedDates);

      const eventDetails = {
        event_name: this.name,
        start_date: formattedDates[0],
        end_date: formattedDates[formattedDates.length - 1],
        start_time: this.stime,
        end_time: this.etime,
        selected_dates: formattedDates
      };

      try {
        const postResponse = await instance.post("/add", eventDetails);
        const eventID = postResponse.data;
        this.clearForm();
        this.$router.push({ name: "event", params: { id: eventID } });
      } catch (error) {
        console.error("Error submitting event:", error);
        this.error.submit = "Failed to create event. Please try again.";
      }
    },
    validateForm() {
      let isValid = true;
      this.error = {
        name: "",
        days: "",
        stime: "",
        etime: "",
      };

      if (!this.name.trim()) {
        this.error.name = "Event name is required";
        isValid = false;
      }

      if (this.selectedDays.size === 0) {
        this.error.days = "Please select at least one day";
        isValid = false;
      }

      if (!this.stime) {
        this.error.stime = "Start time is required";
        isValid = false;
      }

      if (!this.etime) {
        this.error.etime = "End time is required";
        isValid = false;
      }

      if (this.stime && this.etime && this.stime >= this.etime) {
        this.error.etime = "End time must be after start time";
        isValid = false;
      }

      return isValid;
    },
    clearForm() {
      this.name = "";
      this.selectedDays.clear();
      this.stime = "09:00";
      this.etime = "17:00";
      this.generateCalendarDays();
    }
  }
};
</script>

<style lang="scss" scoped>
.event-container {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 20px 0;
  transition: all 0.3s ease;
}

.event-card {
  width: 45%;
  color: #000;
  background-color: #fff;
  border-radius: 16px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
  border: 2px solid #67002f;
  margin-bottom: 40px;
  padding: 32px;
  transition: transform 0.3s ease;
  
  /* Mobile responsiveness */
  @media (max-width: 1024px) {
    width: 70%;
  }
  
  @media (max-width: 768px) {
    width: 85%;
    padding: 24px;
  }
  
  @media (max-width: 480px) {
    width: 95%;
    padding: 16px;
    border-radius: 12px;
  }
}

.form-title {
  color: #67002f;
  margin-bottom: 24px;
  font-size: 28px;
  font-weight: 600;
  text-align: center;
  
  @media (max-width: 768px) {
    font-size: 24px;
    margin-bottom: 20px;
  }
  
  @media (max-width: 480px) {
    font-size: 20px;
    margin-bottom: 16px;
  }
}

.form-group {
  margin-bottom: 20px;
  width: 100%;
  
  @media (max-width: 480px) {
    margin-bottom: 16px;
  }
}

.section-label {
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
  color: #000;
  
  @media (max-width: 480px) {
    margin-bottom: 6px;
    font-size: 14px;
  }
}

label {
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
  color: #000;
  
  @media (max-width: 480px) {
    margin-bottom: 6px;
    font-size: 14px;
  }
}

.form-input {
  width: 80%;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background-color: #fff;
  font-size: 16px;
  color: #000;
  transition: all 0.2s ease;
  
  @media (max-width: 480px) {
    padding: 10px 14px;
    font-size: 14px;
  }
  
  &:focus {
    outline: none;
    border-color: #7a003c;
    box-shadow: 0 0 0 2px rgba(122, 0, 60, 0.2);
  }
  
  &::placeholder {
    color: #a0aec0;
  }
}

.quick-select-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  
  @media (max-width: 480px) {
    gap: 8px;
  }
}

.quick-btn {
  padding: 10px 16px;
  background-color: #f8f9fa;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  color: #000;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  @media (max-width: 768px) {
    padding: 8px 12px;
    font-size: 14px;
  }
  
  @media (max-width: 480px) {
    padding: 6px 10px;
    font-size: 12px;
    flex: 1;
    text-align: center;
    min-width: 80px;
  }
  
  &:hover {
    background-color: #fdbf57;
    border-color: #fdbf57;
  }
}

.month-navigation {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 20px 0;
  
  @media (max-width: 480px) {
    margin: 16px 0;
  }
}

.nav-btn {
  padding: 8px 16px;
  background-color: #fdbf57;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  color: #000;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  transition: all 0.2s ease;
  
  @media (max-width: 768px) {
    padding: 6px 12px;
    font-size: 14px;
  }
  
  @media (max-width: 480px) {
    padding: 5px 10px;
    font-size: 12px;
  }
  
  &:hover {
    background-color: #fdbf57;
    border-color: #fdbf57;
  }
  
  .nav-icon {
    margin: 0 4px;
  }
}

.current-month {
  font-size: 18px;
  font-weight: 600;
  color: #000;
  
  @media (max-width: 768px) {
    font-size: 16px;
  }
  
  @media (max-width: 480px) {
    font-size: 14px;
  }
}

.calendar {
  margin-bottom: 20px;
  
  @media (max-width: 480px) {
    margin-bottom: 16px;
  }
}

.weekday-headers {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  margin-bottom: 8px;
  
  @media (max-width: 480px) {
    gap: 2px;
    margin-bottom: 6px;
  }
  
  span {
    text-align: center;
    font-weight: 600;
    font-size: 14px;
    padding: 8px 0;
    
    @media (max-width: 480px) {
      font-size: 12px;
      padding: 6px 0;
    }
    
    &.weekend {
      color: #7a003c;
    }
  }
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  
  @media (max-width: 480px) {
    gap: 2px;
  }
}

.day-btn {
  aspect-ratio: 1 / 0.5;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  @media (max-width: 480px) {
    border-radius: 6px;
    font-size: 12px;
  }
  
  &.selected {
    background-color: #fdbf57;
    border-color: #fdbf57;
    color: #000;
    font-weight: 600;
  }
  
  &.other-month {
    opacity: 0.4;
  }
  
  &.weekend {
    background-color: #f8f9fa;
    
    &.selected {
      background-color: #fdbf57;
    }
  }
  
  &.disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  
  &:not(.disabled):hover {
    background-color: rgba(253, 191, 87, 0.2);
    transform: scale(1.05);
    z-index: 1;
  }
}

.selected-dates-container {
  background-color: #f8f9fa;
  border-radius: 8px;
  max-height: 150px;
  overflow-y: auto;
  margin-top: 8px;
  
  @media (max-width: 480px) {
    max-height: 120px;
    border-radius: 6px;
  }
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #fdbf57;
    border-radius: 3px;
  }
}

.selected-dates-list {
  padding: 8px;
  
  @media (max-width: 480px) {
    padding: 6px;
  }
}

.selected-dates-row {
  padding: 8px;
  border-bottom: 1px solid #e2e8f0;
  font-size: 14px;
  
  @media (max-width: 480px) {
    padding: 6px;
    font-size: 12px;
  }
  
  &:last-child {
    border-bottom: none;
  }
}

.time-selection {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  
  @media (max-width: 768px) {
    gap: 16px;
  }
  
  @media (max-width: 480px) {
    flex-direction: column;
    gap: 12px;
  }
}

.time-group {
  flex: 1;
  
  @media (max-width: 480px) {
    width: 100%;
  }
}

.time-input {
  width: 80%;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background-color: #fff;
  color: #000;
  transition: all 0.2s ease;
  
  @media (max-width: 480px) {
    padding: 10px 14px;
    font-size: 14px;
  }
  
  &:focus {
    outline: none;
    border-color: #7a003c;
    box-shadow: 0 0 0 2px rgba(122, 0, 60, 0.2);
  }
}

.submit-btn {
  width: 100%;
  padding: 14px;
  margin-top: 20px;
  background-color: #7a003c;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  
  @media (max-width: 768px) {
    padding: 12px;
    font-size: 15px;
  }
  
  @media (max-width: 480px) {
    padding: 10px;
    font-size: 14px;
  }
  
  &:hover {
    background-color: #67002f;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(122, 0, 60, 0.2);
  }
  
  &:active {
    transform: translateY(0);
  }
}

.error {
  color: #7a003c;
  font-size: 13px;
  margin-top: 5px;
  
  @media (max-width: 480px) {
    font-size: 12px;
    margin-top: 3px;
  }
}

/* Transitions */
.fade-enter-from {
  opacity: 0;
  transform: translateY(30px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-30px);
}

.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}
</style>