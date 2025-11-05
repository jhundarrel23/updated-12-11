// src/utils/dateUtils.js

/**
 * Format a date string to a user-friendly format
 * @param {string} dateString - ISO date string (e.g., "2025-10-15T00:00:00.000000Z")
 * @param {string} format - Format type ('short', 'medium', 'long', 'time')
 * @returns {string} Formatted date string
 */
export const formatDate = (dateString, format = 'short') => {
  if (!dateString) return 'N/A';
  
  try {
    const date = new Date(dateString);
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    
    const options = {
      short: {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      },
      medium: {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      },
      long: {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      },
      time: {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      },
      dateOnly: {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }
    };
    
    return date.toLocaleDateString('en-US', options[format] || options.short);
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid Date';
  }
};

/**
 * Format a date to show relative time (e.g., "2 days ago", "in 3 hours")
 * @param {string} dateString - ISO date string
 * @returns {string} Relative time string
 */
export const formatRelativeTime = (dateString) => {
  if (!dateString) return 'N/A';
  
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    
    const intervals = [
      { label: 'year', seconds: 31536000 },
      { label: 'month', seconds: 2592000 },
      { label: 'week', seconds: 604800 },
      { label: 'day', seconds: 86400 },
      { label: 'hour', seconds: 3600 },
      { label: 'minute', seconds: 60 },
      { label: 'second', seconds: 1 }
    ];
    
    for (const interval of intervals) {
      const count = Math.floor(diffInSeconds / interval.seconds);
      if (count > 0) {
        return count === 1 
          ? `1 ${interval.label} ago`
          : `${count} ${interval.label}s ago`;
      }
    }
    
    return 'just now';
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'Invalid Date';
  }
};

/**
 * Check if a date is today
 * @param {string} dateString - ISO date string
 * @returns {boolean} True if date is today
 */
export const isToday = (dateString) => {
  if (!dateString) return false;
  
  try {
    const date = new Date(dateString);
    const today = new Date();
    
    return date.toDateString() === today.toDateString();
  } catch (error) {
    console.error('Error checking if date is today:', error);
    return false;
  }
};

/**
 * Check if a date is in the future
 * @param {string} dateString - ISO date string
 * @returns {boolean} True if date is in the future
 */
export const isFuture = (dateString) => {
  if (!dateString) return false;
  
  try {
    const date = new Date(dateString);
    const now = new Date();
    
    return date > now;
  } catch (error) {
    console.error('Error checking if date is future:', error);
    return false;
  }
};

/**
 * Get a formatted date with smart formatting (shows "Today" for today's date)
 * @param {string} dateString - ISO date string
 * @returns {string} Smart formatted date string
 */
export const formatSmartDate = (dateString) => {
  if (!dateString) return 'N/A';
  
  try {
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    
    if (isToday(dateString)) {
      return 'Today';
    }
    
    return formatDate(dateString, 'short');
  } catch (error) {
    console.error('Error formatting smart date:', error);
    return 'Invalid Date';
  }
};

export default {
  formatDate,
  formatRelativeTime,
  isToday,
  isFuture,
  formatSmartDate
};
