<template>
  <div class="participants">
    <h3>Participants</h3>
    <div v-if="eventData?.users?.length" class="participant-list">
      <div
        v-for="user in eventData.users"
        :key="user.id"
        class="participant"
        :class="{ highlight: styleBindingParticipant(user.id) }"
      >
        {{ user.name }}
      </div>
    </div>
    <div v-else class="no-participants">
      No participants yet
    </div>
  </div>
</template>

<script>
import { computed } from 'vue';
import { useStore } from 'vuex';

export default {
  setup() {
    const store = useStore();
    const eventData = computed(() => store.state.eventData);
    const currentHover = computed(() => store.state.currentHover || []);

    const styleBindingParticipant = (id) => {
      return currentHover.value?.includes(id);
    };

    return {
      eventData,
      styleBindingParticipant
    };
  }
};
</script>

<style lang="scss" scoped>
@import "../assets/styles.scss";

.participants {
  border-radius: 20px;
  background-color: white;
  padding: 10px 20px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);

  
  /* Mobile responsiveness */
  @media (max-width: 768px) {
    border-radius: 15px;
    padding: 10px 15px;
  }
  
  @media (max-width: 480px) {
    border-radius: 12px;
    padding: 8px 12px;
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
      margin-top: 15px;
      margin-left: 8px;
    }
    
    @media (max-width: 480px) {
      font-size: 16px;
      margin-top: 12px;
      margin-bottom: 8px;
      margin-left: 5px;
    }
  }

  .participant-list {
    /* Mobile responsiveness */
    @media (max-width: 480px) {
      max-height: 150px;
      overflow-y: auto;
      
      /* Custom scrollbar for mobile */
      &::-webkit-scrollbar {
        width: 4px;
      }
      
      &::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.05);
        border-radius: 4px;
      }
      
      &::-webkit-scrollbar-thumb {
        background: rgba(0, 0, 0, 0.2);
        border-radius: 4px;
      }
    }
  }

  .participant {
    display: flex;
    align-items: center;
    margin-left: 10px;
    margin-bottom: 5px;
    transition: all 0.1s ease-in;
    
    /* Mobile responsiveness */
    @media (max-width: 768px) {
      margin-left: 8px;
    }
    
    @media (max-width: 480px) {
      margin-left: 5px;
      margin-bottom: 4px;
      font-size: 14px;
    }
    
    p {
      display: inline;
      margin-left: 10px;
      color: rgb(99, 99, 99);
      
      /* Mobile responsiveness */
      @media (max-width: 480px) {
        margin-left: 5px;
      }
    }
  }
  
  .no-participants {
    margin-left: 10px;
    color: rgb(99, 99, 99);
    
    /* Mobile responsiveness */
    @media (max-width: 768px) {
      margin-left: 8px;
    }
    
    @media (max-width: 480px) {
      margin-left: 5px;
      font-size: 14px;
    }
  }
}

/* Add a highlight style that works well on both desktop and mobile */
.highlight {
  background-color: rgba(76, 175, 80, 0.15);
  border-radius: 4px;
  padding: 2px 6px;
  font-weight: 500;
  
  /* Mobile responsiveness */
  @media (max-width: 480px) {
    padding: 2px 4px;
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
</style>