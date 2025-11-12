import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../../api/axiosInstance';
import useDashboardData from '../../../hooks/useDashboardData';

/**
 * Custom hook for Programs Screen data with distribution stats
 */
const useProgramsData = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [distributionStats, setDistributionStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const { 
    programs, 
    loading, 
    error, 
    refreshData 
  } = useDashboardData();

  /**
   * Fetch coordinator distribution statistics
   */
  const fetchDistributionStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      console.log('📊 Fetching distribution stats...');

      const response = await axiosInstance.get('/api/mobile/coordinator/stats');
      
      console.log('✅ Distribution stats:', response.data);

      if (response.data && response.data.stats) {
        setDistributionStats(response.data.stats);
      }
    } catch (err) {
      console.error('❌ Error fetching distribution stats:', err);
      // Don't set error state here to avoid blocking programs list
    } finally {
      setLoadingStats(false);
    }
  }, []);

  /**
   * Refresh all data (programs + stats)
   */
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refreshData(),
        fetchDistributionStats(),
      ]);
    } catch (error) {
      console.error('Error refreshing programs:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refreshData, fetchDistributionStats]);

  /**
   * Get distribution summary for a program
   * @param {number} programId - The program ID
   */
  const getProgramDistributionSummary = useCallback(async (programId) => {
    try {
      console.log('📋 Fetching distribution summary for program:', programId);

      const response = await axiosInstance.get(
        `/api/subsidy-programs/${programId}/distribution-summary`
      );

      console.log('✅ Distribution summary:', response.data);

      return {
        success: true,
        data: response.data,
      };
    } catch (err) {
      console.error('❌ Error fetching distribution summary:', err);
      return {
        success: false,
        error: err.message,
      };
    }
  }, []);

  /**
   * Filter programs by status
   */
  const filterProgramsByStatus = useCallback((status) => {
    if (!programs) return [];
    
    if (!status || status === 'all') {
      return programs;
    }

    return programs.filter(program => 
      program.status?.toLowerCase() === status.toLowerCase()
    );
  }, [programs]);

  /**
   * Get pending distribution count across all programs
   */
  const getPendingDistributionCount = useCallback(() => {
    if (!programs) return 0;
    
    return programs.reduce((total, program) => {
      return total + (program.pending_items || 0);
    }, 0);
  }, [programs]);

  /**
   * Get today's completed distributions
   */
  const getTodayCompletedCount = useCallback(() => {
    return distributionStats?.completed_today || 0;
  }, [distributionStats]);

  /**
   * Calculate overall distribution progress
   */
  const getOverallProgress = useCallback(() => {
    if (!programs || programs.length === 0) return 0;

    const totalItems = programs.reduce((sum, p) => sum + (p.total_items || 0), 0);
    const distributedItems = programs.reduce((sum, p) => sum + (p.distributed_items || 0), 0);

    if (totalItems === 0) return 0;
    return Math.round((distributedItems / totalItems) * 100);
  }, [programs]);

  /**
   * Initial load
   */
  useEffect(() => {
    handleRefresh();
  }, []);

  return {
    // Original data
    programs,
    loading,
    refreshing,
    error,

    // Distribution stats
    distributionStats,
    loadingStats,

    // Actions
    handleRefresh,
    getProgramDistributionSummary,

    // Filters and calculations
    filterProgramsByStatus,
    getPendingDistributionCount,
    getTodayCompletedCount,
    getOverallProgress,
  };
};

export default useProgramsData;