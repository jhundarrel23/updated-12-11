// =====================================================
// FILE: src/dashboard/screens/programs/hooks/useProgramHistory.js
// ✅ UNIFIED HOOK - Handles ALL distribution history needs
// Supports THREE modes:
// 1. Single program history (programId)
// 2. Overall statistics (fetchStatistics)
// 3. Programs list (fetchProgramsList)
// =====================================================

import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Unified hook for all distribution history data
 * 
 * @param {Object} options - Configuration options
 * @param {number|null} options.programId - Program ID for single program history
 * @param {boolean} options.fetchStatistics - Fetch overall statistics
 * @param {boolean} options.fetchProgramsList - Fetch list of completed/cancelled programs
 * 
 * @returns {Object} All history data, loading states, and actions
 * 
 * Usage Examples:
 * 
 * // 1. Single program history
 * const { program, beneficiaries, timeline, loading } = useProgramHistory({ 
 *   programId: 123 
 * });
 * 
 * // 2. Overall statistics only
 * const { overallStatistics, loading } = useProgramHistory({ 
 *   fetchStatistics: true 
 * });
 * 
 * // 3. Programs list only
 * const { programs, loading } = useProgramHistory({ 
 *   fetchProgramsList: true 
 * });
 * 
 * // 4. Multiple at once (e.g., list + statistics)
 * const { programs, overallStatistics, loading } = useProgramHistory({ 
 *   fetchProgramsList: true,
 *   fetchStatistics: true 
 * });
 * 
 * // 5. Backwards compatible (old usage still works)
 * const { program, loading } = useProgramHistory(123);
 */
const useProgramHistory = (options = {}) => {
  // ═══════════════════════════════════════════════════════════
  //  HANDLE BACKWARDS COMPATIBILITY
  // ═══════════════════════════════════════════════════════════
  const config = typeof options === 'number' 
    ? { programId: options, fetchStatistics: false, fetchProgramsList: false }
    : { 
        programId: options?.programId || null,
        fetchStatistics: options?.fetchStatistics || false,
        fetchProgramsList: options?.fetchProgramsList || false
      };

  const { programId, fetchStatistics, fetchProgramsList } = config;

  // ═══════════════════════════════════════════════════════════
  //  STATE MANAGEMENT
  // ═══════════════════════════════════════════════════════════
  
  // Single program history data
  const [data, setData] = useState(null);
  
  // Overall statistics data
  const [overallStatistics, setOverallStatistics] = useState(null);
  
  // Programs list data
  const [programs, setPrograms] = useState([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [programsLoading, setProgramsLoading] = useState(false);
  
  // Error states
  const [error, setError] = useState(null);
  const [historyError, setHistoryError] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [programsError, setProgramsError] = useState(null);

  // ═══════════════════════════════════════════════════════════
  //  1. FETCH SINGLE PROGRAM HISTORY
  //  Route: GET /api/subsidy-programs/{programId}/distribution-history
  // ═══════════════════════════════════════════════════════════
  const fetchProgramHistory = useCallback(async () => {
    if (!programId) return;

    try {
      setHistoryLoading(true);
      setHistoryError(null);

      console.log('📡 Fetching program distribution history...', {
        programId,
        endpoint: `/api/subsidy-programs/${programId}/distribution-history`
      });

      const response = await axiosInstance.get(
        `/api/subsidy-programs/${programId}/distribution-history`
      );

      console.log('✅ Program history fetched successfully');

      if (response.data?.success && response.data?.data) {
        setData(response.data.data);
        
        const { program, statistics, beneficiaries, program_timeline } = response.data.data;
        console.log('📊 History Summary:', {
          program: program?.title,
          beneficiaries: beneficiaries?.length || 0,
          timelineEvents: program_timeline?.length || 0,
          distributed: statistics?.distributed_items || 0,
          total: statistics?.total_items || 0
        });
      } else {
        throw new Error(response.data?.message || 'Invalid response format');
      }
    } catch (err) {
      console.error('❌ Error fetching program history:', err);
      
      let errorMessage = 'Failed to load program history';
      
      if (err.response) {
        errorMessage = err.response.data?.message || err.response.data?.error || errorMessage;
      } else if (err.request) {
        errorMessage = 'Cannot connect to server. Please check your internet connection.';
      }
      
      setHistoryError(errorMessage);
      setData(null);
    } finally {
      setHistoryLoading(false);
    }
  }, [programId]);

  // ═══════════════════════════════════════════════════════════
  //  2. FETCH OVERALL STATISTICS
  //  Route: GET /api/subsidy-programs/statistics/distribution-summary
  // ═══════════════════════════════════════════════════════════
  const fetchOverallStatistics = useCallback(async () => {
    if (!fetchStatistics) return;

    try {
      setStatsLoading(true);
      setStatsError(null);

      console.log('📈 Fetching overall distribution statistics...');

      const response = await axiosInstance.get(
        '/api/subsidy-programs/statistics/distribution-summary'
      );

      console.log('✅ Overall statistics fetched successfully');

      if (response.data?.success && response.data?.statistics) {
        setOverallStatistics(response.data.statistics);
        
        console.log('📊 Overall Statistics:', {
          totalPrograms: response.data.statistics?.programs?.total || 0,
          totalBeneficiaries: response.data.statistics?.distribution?.total_beneficiaries || 0,
          distributedItems: response.data.statistics?.distribution?.distributed_items || 0,
          progress: response.data.statistics?.distribution?.progress_percentage || 0
        });
      } else {
        throw new Error(response.data?.message || 'Invalid response format');
      }
    } catch (err) {
      console.error('❌ Error fetching overall statistics:', err);
      
      let errorMessage = 'Failed to load statistics';
      
      if (err.response) {
        errorMessage = err.response.data?.message || err.response.data?.error || errorMessage;
      } else if (err.request) {
        errorMessage = 'Cannot connect to server. Please check your internet connection.';
      }
      
      setStatsError(errorMessage);
      setOverallStatistics(null);
    } finally {
      setStatsLoading(false);
    }
  }, [fetchStatistics]);

  // ═══════════════════════════════════════════════════════════
  //  3. FETCH PROGRAMS LIST (Completed/Cancelled)
  //  Route: GET /api/subsidy-programs/history
  // ═══════════════════════════════════════════════════════════
  const fetchProgramsListData = useCallback(async () => {
    if (!fetchProgramsList) return;

    try {
      setProgramsLoading(true);
      setProgramsError(null);

      console.log('📚 Fetching programs history list...');

      const response = await axiosInstance.get('/api/subsidy-programs/history');

      console.log('✅ Programs list fetched successfully');

      if (response.data?.success && response.data?.data) {
        setPrograms(response.data.data);
        
        console.log('📋 Programs loaded:', {
          count: response.data.data.length,
          completed: response.data.data.filter(p => p.status === 'completed').length,
          cancelled: response.data.data.filter(p => p.status === 'cancelled').length,
        });
      } else {
        throw new Error(response.data?.message || 'Invalid response format');
      }
    } catch (err) {
      console.error('❌ Error fetching programs list:', err);
      
      let errorMessage = 'Failed to load programs list';
      
      if (err.response) {
        errorMessage = err.response.data?.message || err.response.data?.error || errorMessage;
      } else if (err.request) {
        errorMessage = 'Cannot connect to server. Please check your internet connection.';
      }
      
      setProgramsError(errorMessage);
      setPrograms([]);
    } finally {
      setProgramsLoading(false);
    }
  }, [fetchProgramsList]);

  // ═══════════════════════════════════════════════════════════
  //  FETCH ALL REQUESTED DATA
  // ═══════════════════════════════════════════════════════════
  const fetchAll = useCallback(async () => {
    setLoading(true);
    
    const promises = [];
    
    if (programId) {
      promises.push(fetchProgramHistory());
    }
    
    if (fetchStatistics) {
      promises.push(fetchOverallStatistics());
    }
    
    if (fetchProgramsList) {
      promises.push(fetchProgramsListData());
    }
    
    if (promises.length > 0) {
      await Promise.all(promises);
    }
    
    setLoading(false);
  }, [programId, fetchStatistics, fetchProgramsList, fetchProgramHistory, fetchOverallStatistics, fetchProgramsListData]);

  // ═══════════════════════════════════════════════════════════
  //  REFETCH METHODS
  // ═══════════════════════════════════════════════════════════
  const refetch = useCallback(async () => {
    console.log('🔄 Refetching all data...', { programId, fetchStatistics, fetchProgramsList });
    await fetchAll();
  }, [fetchAll, programId, fetchStatistics, fetchProgramsList]);

  const refetchHistory = useCallback(async () => {
    console.log('🔄 Refetching program history...');
    await fetchProgramHistory();
  }, [fetchProgramHistory]);

  const refetchStatistics = useCallback(async () => {
    console.log('🔄 Refetching statistics...');
    await fetchOverallStatistics();
  }, [fetchOverallStatistics]);

  const refetchProgramsList = useCallback(async () => {
    console.log('🔄 Refetching programs list...');
    await fetchProgramsListData();
  }, [fetchProgramsListData]);

  // ═══════════════════════════════════════════════════════════
  //  INITIAL FETCH ON MOUNT
  // ═══════════════════════════════════════════════════════════
  useEffect(() => {
    console.log('🚀 Mounting useProgramHistory hook:', { 
      programId, 
      fetchStatistics, 
      fetchProgramsList 
    });
    
    fetchAll();

    return () => {
      console.log('🧹 Unmounting useProgramHistory hook');
    };
  }, [fetchAll]);

  // ═══════════════════════════════════════════════════════════
  //  COMPUTE COMBINED STATES
  // ═══════════════════════════════════════════════════════════
  const combinedError = historyError || statsError || programsError || null;
  const isLoading = loading || historyLoading || statsLoading || programsLoading;

  // ═══════════════════════════════════════════════════════════
  //  RETURN HOOK INTERFACE
  // ═══════════════════════════════════════════════════════════
  return {
    // ✅ Single Program History Data
    data,
    program: data?.program || null,
    statistics: data?.statistics || null,
    beneficiaries: data?.beneficiaries || [],
    timeline: data?.program_timeline || [],
    
    // ✅ Overall Statistics Data
    overallStatistics,
    
    // ✅ Programs List Data
    programs,

    // Loading States
    loading: isLoading,
    historyLoading,
    statsLoading,
    programsLoading,
    
    // Error States
    error: combinedError,
    historyError,
    statsError,
    programsError,
    
    // Data Availability Flags
    hasData: !!data || !!overallStatistics || programs.length > 0,
    hasProgramData: !!data,
    hasStatistics: !!overallStatistics,
    hasPrograms: programs.length > 0,
    
    isEmpty: !isLoading && !combinedError && (
      programId 
        ? (!data || data.beneficiaries?.length === 0)
        : (!overallStatistics && programs.length === 0)
    ),

    // Refetch Actions
    refetch,                    // Refetch all
    refetchHistory,             // Refetch single program only
    refetchStatistics,          // Refetch statistics only
    refetchProgramsList,        // Refetch programs list only
  };
};

export default useProgramHistory;