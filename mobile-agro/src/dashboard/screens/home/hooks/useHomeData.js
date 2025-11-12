// src/dashboard/screens/home/hooks/useHomeData.js
import { useState, useEffect, useCallback } from 'react';
import useDashboardStats from '../../../hooks/useDashboardStats';
import useDashboardData from '../../../hooks/useDashboardData';

/**
 * Custom hook for Home Screen data management
 * Consolidates stats and dashboard data with refresh capabilities
 */
const useHomeData = () => {
  const [refreshing, setRefreshing] = useState(false);

  // Use existing hooks
  const { 
    stats, 
    refreshing: statsRefreshing, 
    refreshStats 
  } = useDashboardStats();

  const { 
    programs, 
    beneficiaries, 
    loading, 
    error, 
    refreshData 
  } = useDashboardData();

  // Handle refresh for both stats and data
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refreshStats(),
        refreshData()
      ]);
    } catch (error) {
      console.error('Error refreshing home data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refreshStats, refreshData]);

  // Initial data load
  useEffect(() => {
    handleRefresh();
  }, []);

  return {
    // Stats
    stats,
    
    // Data
    programs,
    beneficiaries,
    
    // Loading states
    loading,
    refreshing: refreshing || statsRefreshing,
    
    // Error
    error,
    
    // Actions
    handleRefresh,
  };
};

export default useHomeData;