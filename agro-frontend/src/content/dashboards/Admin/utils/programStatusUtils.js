/* eslint-disable no-unused-vars */
// utils/programStatusUtils.js

/**
 * Calculate real-time days remaining for a program
 * @param {string} endDate - End date of the program
 * @param {string} startDate - Start date of the program
 * @returns {number} Days remaining (negative if overdue)
 */
export const calculateDaysRemaining = (endDate, startDate = null) => {
  if (!endDate) return 0;
  
  const now = new Date();
  const end = new Date(endDate);
  const start = startDate ? new Date(startDate) : null;
  
  // If program hasn't started yet, return days until start
  if (start && now < start) {
    const daysUntilStart = (start - now) / (1000 * 60 * 60 * 24);
    return daysUntilStart;
  }
  
  // Calculate days remaining until end
  const diffTime = end - now;
  const diffDays = diffTime / (1000 * 60 * 60 * 24);
  
  return diffDays;
};

/**
 * Get program status based on dates and completion
 * @param {string} startDate - Start date
 * @param {string} endDate - End date  
 * @param {number} completionRate - Completion percentage (0-100)
 * @returns {object} Status information
 */
export const getProgramStatus = (startDate, endDate, completionRate = 0) => {
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  // Check if program is pending (hasn't started yet)
  if (now < start) {
    const daysUntilStart = Math.ceil((start - now) / (1000 * 60 * 60 * 24));
    return {
      status: 'pending',
      label: 'Upcoming',
      color: 'info',
      daysRemaining: daysUntilStart,
      description: 'Scheduled',
      badge: 'Starts Soon'
    };
  }
  
  // Calculate days remaining
  const daysRemaining = (end - now) / (1000 * 60 * 60 * 24);
  
  // Program is overdue
  if (daysRemaining < 0) {
    return {
      status: 'overdue',
      label: 'Overdue',
      color: 'error',
      daysRemaining: daysRemaining,
      description: 'Past deadline',
      badge: 'Action Required'
    };
  }
  
  // Program is ending very soon (less than 1 day)
  if (daysRemaining < 1) {
    const hoursRemaining = Math.floor(daysRemaining * 24);
    return {
      status: 'urgent',
      label: 'Ongoing',
      color: 'warning',
      daysRemaining: daysRemaining,
      description: `${hoursRemaining} hours left`,
      badge: 'Urgent'
    };
  }
  
  // Program is ending soon (less than 3 days)
  if (daysRemaining <= 3) {
    return {
      status: 'ending_soon',
      label: 'Ending Soon',
      color: 'warning',
      daysRemaining: daysRemaining,
      description: 'Less than 3 days',
      badge: 'High Priority'
    };
  }
  
  // Program is ending within a week
  if (daysRemaining <= 7) {
    return {
      status: 'active_warning',
      label: 'Active',
      color: 'warning',
      daysRemaining: daysRemaining,
      description: 'Ending this week',
      badge: 'Monitor Progress'
    };
  }
  
  // Program is on track
  return {
    status: 'active',
    label: 'Active',
    color: 'success',
    daysRemaining: daysRemaining,
    description: 'On track',
    badge: 'Good Progress'
  };
};

/**
 * Format days remaining into readable text
 * @param {number} daysRemaining - Days remaining (can be negative)
 * @param {string} programStatus - Status from getProgramStatus
 * @returns {string} Formatted text
 */
export const formatDaysRemaining = (daysRemaining, programStatus = 'active') => {
  // For pending programs
  if (programStatus === 'pending') {
    const days = Math.ceil(daysRemaining);
    if (days <= 0) return 'Starts today';
    if (days === 1) return 'Starts tomorrow';
    return `Starts in ${days} days`;
  }
  
  // For overdue programs
  if (daysRemaining < 0) {
    const daysOverdue = Math.abs(Math.ceil(daysRemaining));
    if (daysOverdue === 1) return '1 day overdue';
    return `${daysOverdue} days overdue`;
  }
  
  // Less than 1 day remaining
  if (daysRemaining < 1) {
    const hours = Math.ceil(daysRemaining * 24);
    if (hours <= 1) return 'Less than 1 hour';
    return `${hours} hours remaining`;
  }
  
  // Exactly 1 day
  if (daysRemaining < 2) {
    return '1 day remaining';
  }
  
  // Multiple days
  return `${Math.ceil(daysRemaining)} days remaining`;
};

/**
 * Calculate program progress percentage
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {number} Progress percentage (0-100)
 */
export const calculateTimeProgress = (startDate, endDate) => {
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  // If not started yet
  if (now < start) return 0;
  
  // If ended
  if (now > end) return 100;
  
  const totalDuration = end - start;
  const elapsed = now - start;
  
  return Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
};

/**
 * Check if program needs attention
 * @param {object} program - Program object with dates and progress
 * @returns {boolean} True if needs attention
 */
export const needsAttention = (program) => {
  const daysRemaining = calculateDaysRemaining(program.endDate, program.startDate);
  const completionRate = program.progress?.completionRate || 0;
  
  // Overdue
  if (daysRemaining < 0) return true;
  
  // Ending soon with low completion
  if (daysRemaining <= 7 && completionRate < 50) return true;
  
  // Very low completion rate
  if (completionRate < 30) return true;
  
  return false;
};

/**
 * Get urgency level for sorting
 * @param {object} program - Program object
 * @returns {number} Urgency score (higher = more urgent)
 */
export const getUrgencyScore = (program) => {
  const daysRemaining = calculateDaysRemaining(program.endDate, program.startDate);
  const completionRate = program.progress?.completionRate || 0;
  
  let score = 0;
  
  // Days remaining factor
  if (daysRemaining < 0) score += 100; // Overdue is most urgent
  else if (daysRemaining < 1) score += 90;
  else if (daysRemaining <= 3) score += 70;
  else if (daysRemaining <= 7) score += 50;
  
  // Completion rate factor
  if (completionRate < 30) score += 30;
  else if (completionRate < 50) score += 20;
  else if (completionRate < 70) score += 10;
  
  return score;
};