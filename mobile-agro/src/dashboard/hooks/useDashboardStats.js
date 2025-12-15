import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useDashboardStats = () => {
  const [stats, setStats] = useState({
    activePrograms: 0,
    pendingDistributions: 0,
    pendingEnrollments: 0,
    completedToday: 0,
    totalValue: 0,
    loading: true,
    error: null,
  });

  const [refreshing, setRefreshing] = useState(false);
  const [lastFetchTime, setLastFetchTime] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // Fetch stats from coordinator endpoint
  const fetchStats = useCallback(async () => {
    try {
      setStats(prev => ({ ...prev, loading: true, error: null }));
      
      // Use coordinator-specific stats endpoint
      const response = await axiosInstance.get('/api/mobile/coordinator/stats');
      
      if (!response.data || !response.data.success) {
        throw new Error(response.data?.message || 'Failed to fetch statistics');
      }

      const statsData = response.data.stats;
      
      setStats({
        activePrograms: statsData.active_programs || 0,
        pendingDistributions: statsData.pending_distributions || 0,
        pendingEnrollments: statsData.pending_enrollments || 0,
        completedToday: statsData.completed_today || 0,
        totalValue: parseFloat(statsData.total_value || 0),
        loading: false,
        error: null,
      });
      
      setLastFetchTime(new Date());
      setRetryCount(0); // Reset retry count on success
      
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      
      let errorMessage = 'Failed to fetch statistics';
      
      if (error.response) {
        // Server error
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 403) {
          errorMessage = 'Access denied. Coordinator privileges required.';
        } else if (status === 401) {
          errorMessage = 'Session expired. Please login again.';
        } else if (status === 500) {
          errorMessage = 'Server error. Please try again later.';
        } else {
          errorMessage = data?.message || data?.error || `Error: ${status}`;
        }
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Check your internet connection.';
      } else {
        // Other error
        errorMessage = error.message || 'An unexpected error occurred';
      }
      
      setStats(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
      }));
    }
  }, []);

  // Refresh stats (with loading indicator)
  const refreshStats = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchStats();
    } finally {
      setRefreshing(false);
    }
  }, [fetchStats]);

  // Retry with exponential backoff
  const retryFetch = useCallback(async () => {
    const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
    
    console.log(`Retrying stats fetch in ${delay}ms (attempt ${retryCount + 1})`);
    
    setTimeout(() => {
      setRetryCount(prev => prev + 1);
      fetchStats();
    }, delay);
  }, [retryCount, fetchStats]);

  // Clear error
  const clearError = useCallback(() => {
    setStats(prev => ({ ...prev, error: null }));
  }, []);

  // Check if data is stale (older than 5 minutes)
  const isStale = useCallback(() => {
    if (!lastFetchTime) return true;
    const fiveMinutes = 5 * 60 * 1000;
    return Date.now() - lastFetchTime.getTime() > fiveMinutes;
  }, [lastFetchTime]);

  // Initial load
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Auto-retry on error (max 3 attempts)
  useEffect(() => {
    if (stats.error && retryCount < 3) {
      retryFetch();
    }
  }, [stats.error, retryCount, retryFetch]);

  // Auto-refresh when app becomes active (if data is stale)
  useEffect(() => {
    const handleAppStateChange = () => {
      if (isStale()) {
        fetchStats();
      }
    };

    // You can integrate with AppState listener here if needed
    // AppState.addEventListener('change', handleAppStateChange);
    
    // return () => {
    //   AppState.removeEventListener('change', handleAppStateChange);
    // };
  }, [isStale, fetchStats]);

  return {
    stats,
    refreshing,
    refreshStats,
    refetch: fetchStats,
    clearError,
    lastFetchTime,
    isStale: isStale(),
    hasError: !!stats.error
  };
};

export default useDashboardStats;