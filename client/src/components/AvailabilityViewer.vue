<!-- AvailabilityViewer.vue -->
<template>
  <div class="availability-viewer">
    <!-- Removed the key attribute that was causing re-renders -->
    <component 
      :is="currentComponent" 
      @view-change="handleViewChange"
    />
  </div>
</template>

<script>
import { ref, defineAsyncComponent, computed, markRaw } from 'vue';

// Async import components to improve initial load performance
const AvailabilityList = defineAsyncComponent(() => 
  import('./AvailabilityList.vue')
);

const AvailabilityHeatmap = defineAsyncComponent(() => 
  import('./AvailabilityHeatmap.vue')
);

// Use markRaw to prevent Vue from making these components reactive
// This reduces unnecessary re-renders
const WrappedList = markRaw(AvailabilityList);
const WrappedHeatmap = markRaw(AvailabilityHeatmap);

export default {
  name: 'AvailabilityViewer',
  setup() {
    console.log('AvailabilityViewer setup - should only run once');
    
    // Default view is heatmap
    const currentView = ref('heatmap');
    
    // Get current component based on view setting, use wrapped components
    const currentComponent = computed(() => {
      return currentView.value === 'heatmap' 
        ? WrappedHeatmap 
        : WrappedList;
    });
    
    // Handle view change from child components
    const handleViewChange = (view) => {
      console.log(`AvailabilityViewer: changing view to ${view}`);
      if (view !== currentView.value) {
        currentView.value = view;
        // Removed the component key increment
      }
    };
    
    return {
      currentView,
      currentComponent,
      handleViewChange
    };
  }
};
</script>

<style scoped>
.availability-viewer {
  width: 100%;
  /* No additional styling needed as the child components handle their own styling */
}
</style>