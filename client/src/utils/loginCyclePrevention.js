// loginCyclePrevention.js - place in src/utils/
// This utility helps prevent login and data loading cycles

/**
 * Global state for tracking login and data loading operations
 */
const operationState = {
    // Login tracking
    loginInProgress: false,
    lastLoginTimestamp: 0,
    loginMinInterval: 5000, // Minimum 5 seconds between login attempts
    
    // Data loading tracking
    loadingOperations: {},
    completedOperations: {},
    
    // Generate a unique operation ID
    generateOpId: () => Math.random().toString(36).substring(2, 9)
  };
  
  /**
   * Prevents circular login operations by enforcing minimum time intervals
   * @param {Function} loginFn - The login function to execute
   * @param {Object} loginData - Data for the login operation
   * @returns {Promise<any>} The result of the login function
   */
  export const preventLoginCycle = async (loginFn, loginData) => {
    const now = Date.now();
    
    // If login is in progress or was done very recently, prevent duplicate
    if (operationState.loginInProgress || 
        (now - operationState.lastLoginTimestamp < operationState.loginMinInterval)) {
      console.log('Login prevented - operation in progress or too frequent');
      return null;
    }
    
    try {
      // Mark login as in progress
      operationState.loginInProgress = true;
      
      // Execute login function
      const result = await loginFn(loginData);
      
      // Mark when login was completed
      operationState.lastLoginTimestamp = Date.now();
      
      return result;
    } finally {
      // Always reset login progress state
      operationState.loginInProgress = false;
    }
  };
  
  /**
   * Tracks and prevents duplicate data loading operations
   * @param {string} operationType - Type of operation (e.g., 'loadAvailabilities')
   * @param {string} operationKey - Unique key for this operation (e.g., eventId)
   * @param {Function} dataFn - Function to execute for data loading
   * @returns {Promise<any>} Result of the data function
   */
  export const trackDataOperation = async (operationType, operationKey, dataFn) => {
    const opId = `${operationType}_${operationKey}`;
    
    // Check if operation is already in progress
    if (operationState.loadingOperations[opId]) {
      console.log(`Data operation prevented - ${opId} already in progress`);
      return null;
    }
    
    // Check if operation was completed recently
    if (operationState.completedOperations[opId] && 
        (Date.now() - operationState.completedOperations[opId] < 2000)) {
      console.log(`Data operation skipped - ${opId} completed recently`);
      return null;
    }
    
    try {
      // Mark operation as in progress
      operationState.loadingOperations[opId] = true;
      
      // Execute data function
      const result = await dataFn();
      
      // Mark operation as completed
      operationState.completedOperations[opId] = Date.now();
      
      return result;
    } finally {
      // Always clean up loading state
      operationState.loadingOperations[opId] = false;
    }
  };
  
  /**
   * Forces a refresh of the operation state to allow a new operation
   * @param {string} operationType - Type of operation (e.g., 'loadAvailabilities')
   * @param {string} operationKey - Unique key for this operation (e.g., eventId)
   */
  export const resetOperationState = (operationType, operationKey) => {
    const opId = `${operationType}_${operationKey}`;
    delete operationState.loadingOperations[opId];
    delete operationState.completedOperations[opId];
  };
  
  export default {
    preventLoginCycle,
    trackDataOperation,
    resetOperationState
  };