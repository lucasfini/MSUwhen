const generateAvailability = (start_date, end_date, start_time, end_time, selected_dates) => {
  if (selected_dates) {
    // If selected_dates is provided, use those specific dates
    const user_time = {};
    selected_dates.forEach(date => {
      const dayTimestamps = create_user_time_array_for_day(
        date,
        start_time,
        end_time
      );
      dayTimestamps.forEach(timestamp => {
        user_time[timestamp] = [];
      });
    });
    return user_time;
  } else {
    // Fallback to original behavior for backwards compatibility
    const user_time_array = create_user_time_array_hr(
      start_date,
      end_date,
      start_time,
      end_time
    );
    const user_time = {};
    for (let i = 0; i < user_time_array.length; i++) {
      const timeslot = user_time_array[i];
      user_time[timeslot] = [];
    }
    return user_time;
  }
};


// New helper function for single day
const create_user_time_array_for_day = (date, start_time, end_time) => {
  let user_time_array = [];
  
  // Create date in local timezone and set to start of day
  const localDate = new Date(date + 'T00:00:00');
  const day_timestamp = Math.floor(new Date(
    localDate.getFullYear(),
    localDate.getMonth(),
    localDate.getDate(),
    0, 0, 0, 0
  ).getTime() / 1000);
  
  const before_start = secondsConverter(start_time);
  const selected_time = secondsConverter(end_time) - before_start;
  
  let start_marker = day_timestamp + before_start;
  let skip_marker = day_timestamp + selected_time;
  
  // Generate timestamps for both full hours and half hours
  for (let token = start_marker; token <= skip_marker; token += 1800) { // Changed to 1800 (30 minutes)
    user_time_array.push(token.toString());
  }
  return user_time_array;
};


//Convert "HH:MM" time format to seconds
const secondsConverter = (time) => {
  const hour = parseInt(time.slice(0, 2) * 3600);
  const minute = parseInt(time.slice(3, 5)) * 60;
  //   const second = parseInt(time.slice(6, 8));
  const sum = hour + minute;
  return sum;
};

const IDGenerator = function () {
  // Math.random should be unique because of its seeding algorithm.
  // Convert it to base 36 (numbers + letters), and grab the first 9 characters
  // after the decimal.
  return Math.random().toString(36).substr(2, 9);
};

const retrievePage = function (
  object,
  currentPage,
  daysPerPage,
  start_time,
  end_time
) {
  const numberOfElementsPerPage =
    daysPerPage * hrs_per_day(start_time, end_time);
  const startIndex = (currentPage - 1) * numberOfElementsPerPage;
  const endIndex = startIndex + numberOfElementsPerPage;
  const objectArray = Object.getOwnPropertyNames(object);
  if (endIndex > objectArray.length) {
    const difference = endIndex - objectArray.length;
    return objectArray.slice(startIndex, startIndex + difference);
  }
  return objectArray.slice(startIndex, endIndex);
};

module.exports = { generateAvailability, IDGenerator, retrievePage };
