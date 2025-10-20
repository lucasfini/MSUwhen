export const createUnixTimestamp = (dateString, hourString) => {
  const [hours, minutes] = hourString.split(':').map(Number);
  
  // Create date in local time
  const date = new Date(dateString);
  
  // Set the time components
  date.setHours(hours, minutes, 0, 0);
  
  // Convert to UTC timestamp without timezone offset
  const timestamp = Math.floor(date.getTime() / 1000);
  
  // Remove any timezone offset
  const offset = date.getTimezoneOffset() * 60;
  
  return timestamp + offset;
};

export const formatUnixTimestamp = (unixtime) => {
  // Create date from Unix timestamp
  const date = new Date(unixtime * 1000);
  
  // Add timezone offset to get correct local time
  const offset = date.getTimezoneOffset() * 60;
  const localDate = new Date((unixtime - offset) * 1000);
  
  return format(localDate, 'yyyy-MM-dd HH:mm');
};

export const getLocalTime = (date) => {
  return date.toLocaleString('en-US', { timeZone: TIMEZONE });
};

export const getUTCTime = (localDate) => {
  const date = new Date(localDate);
  return new Date(date.getTime() + date.getTimezoneOffset() * 60000);
};