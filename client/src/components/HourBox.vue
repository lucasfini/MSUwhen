<template>
  <div
    class="hour"
    :style="styleBinding(availability[hour])"
    :class="[
      idx === 0 ? 'first' : '',
      availability[hour]?.includes(userID) ? 'selected' : '',
    ]"
    v-for="hour in day"
    :key="hour"
    @mousedown="clickHandler"
    @mousemove.prevent="dragHandler"
    @mouseover="hoverHandler"
    @mouseout="mouseoutHandler"
    @touchstart="touchStartHandler"
    @touchmove.prevent="touchMoveHandler"
    @touchend="touchEndHandler"
    :id="hour"
  ></div>
</template>

<script>
import { useStore } from "vuex";
import { computed, watch, ref } from "vue";
import { useRoute } from "vue-router";
import { ActionTypes } from "../store/actions";
import { fromUnixTime } from 'date-fns';

export default {
  props: { 
    day: {type: Array, required: true}, 
    idx: {type: Number, required: true} 
  },
  setup(props) {
    let action = "ADD";
    const store = useStore();
    const route = useRoute();
    const userID = computed(() => store.getters.getUserID);
    const eventData = computed(() => store.getters.getEventData);
    const availability = computed(() => store.getters.getAvailability || {});
    const lastTouchedId = ref(null);

    const isValidHour = (timestamp) => {
      return timestamp && !isNaN(parseInt(timestamp));
    };

    const ensureLocalTimestamp = (timestamp) => {
      const date = fromUnixTime(parseInt(timestamp));
      return Math.floor(new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        date.getHours(),
        date.getMinutes()
      ).getTime() / 1000).toString();
    };

    const hoverHandler = (event) => {
      const localTimestamp = ensureLocalTimestamp(event.target.id);
      store.dispatch(ActionTypes.updateHover, localTimestamp);
    };

    const mouseoutHandler = () => {
      store.dispatch(ActionTypes.updateHover, "MouseOut");
    };

    const clickHandler = (event) => {
      event.target.classList.value.includes("selected")
        ? (action = "REMOVE")
        : (action = "ADD");
      UPDATE_AVAILABILITY(action, event);
    };

    const dragHandler = (event) => {
      let mouseClickedDown = event.buttons === 1;
      if (mouseClickedDown) {
        UPDATE_AVAILABILITY(action, event);
      }
    };
    
    // Touch event handlers for mobile support
    const touchStartHandler = (event) => {
      const element = event.target;
      lastTouchedId.value = element.id;
      element.classList.value.includes("selected")
        ? (action = "REMOVE")
        : (action = "ADD");
      UPDATE_AVAILABILITY(action, event);
    };
    
    const touchMoveHandler = (event) => {
      if (event.touches.length > 0) {
        const touch = event.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        
        if (element && element.classList.contains('hour') && element.id !== lastTouchedId.value) {
          lastTouchedId.value = element.id;
          UPDATE_AVAILABILITY(action, { target: element });
        }
      }
    };
    
    const touchEndHandler = () => {
      lastTouchedId.value = null;
      store.dispatch(ActionTypes.updateHover, "MouseOut");
    };
    
    const UPDATE_AVAILABILITY = async (action, event) => {
      try {
        const timestamp = event.target.id;
        if (!isValidHour(timestamp)) return;

        const localTimestamp = ensureLocalTimestamp(timestamp);
        
        await store.dispatch(ActionTypes.updateAvailability, {
          unixtime: localTimestamp,
          eventID: route.params.id,
          action,
          userID: userID.value
        });
      } catch (error) {
        console.error('Failed to update availability:', error);
      }
    };

    const styleBinding = (userIds = []) => {
      const degree = Array.isArray(userIds) ? userIds.length : 0;
      return {
        "background-color": `hsl(157, 59%, ${100 - degree * 10}%)`,
        border: degree === 0 ? "solid 0.1px rgb(230, 230, 230)" : `solid 0.1px hsl(157, 59%, ${90 - degree * 10}%)`,
        "border-top": "none",
        "border-left": "none",
      };
    };

    return {
      dragHandler,
      clickHandler,
      hoverHandler,
      mouseoutHandler,
      touchStartHandler,
      touchMoveHandler,
      touchEndHandler,
      styleBinding,
      availability: computed(() => store.getters.getAvailability),
      userID,
    };
  },
};
</script>

<style lang="scss" scoped>
.hour {
  width: 7rem;
  height: 18px;
  border: solid 0.1px rgb(230, 230, 230);
  background-color: white;
  border-top: none;
  border-left: none;
  &:nth-child(2) {
    border-top: solid 0.1px rgb(230, 230, 230) !important;
  }
  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    width: 6rem;
    height: 16px;
  }
  
  @media (max-width: 480px) {
    width: 4.5rem;
    height: 14px;
  }
}

.first {
  border-left: solid 0.1px rgb(230, 230, 230) !important;
}

.selected {
  background-color: #4CAF50 !important;
  border-color: #45a049 !important;
}

/* Target touch devices for better touch area */
@media (pointer: coarse) {
  .hour {
    min-height: 20px; /* Ensure minimum touch target size */
    
    /* Add a subtle touch effect */
    &:active {
      opacity: 0.8;
    }
  }
}
</style>