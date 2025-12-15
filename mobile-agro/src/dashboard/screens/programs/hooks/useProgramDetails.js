// src/dashboard/screens/programs/hooks/useProgramDetails.js - FIXED
import { useState, useEffect } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Custom hook for fetching program details
 * ✅ FIXED: Correct API response handling for timeline
 */
const useProgramDetails = (programId) => {
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Fetch program details from API
   */
  const fetchProgramDetails = async (showRefreshing = false) => {
    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      console.log('📡 Fetching program details for ID:', programId);

      const response = await axiosInstance.get(`/api/subsidy-programs/${programId}`);
      
      console.log('✅ Program details response:', response.data);

      if (response.data && response.data.program) {
        setProgram(response.data.program);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('❌ Error fetching program details:', err);
      setError(err.message || 'Failed to load program details');
      setProgram(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  /**
   * Get item distribution timeline/trail
   * ✅ FIXED: Backend returns data at root level, not nested in 'data'
   * 
   * Backend Response Structure:
   * {
   *   success: true,
   *   item: { ... },
   *   beneficiary: { ... },
   *   program: { ... },
   *   batches: [ ... ],
   *   timeline: [ ... ],
   *   statistics: { ... }
   * }
   * 
   * @param {number} itemId - The item ID to get timeline for
   */
  const getItemTimeline = async (itemId) => {
    try {
      console.log('📜 Fetching item timeline:', itemId);

      const response = await axiosInstance.get(
        `/api/mobile/items/${itemId}/distribution-trail`
      );

      console.log('✅ Raw timeline response:', response.data);

      // ✅ FIX: Backend returns { success, item, timeline, ... } at root level
      // NOT nested in response.data.data
      if (!response.data.success) {
        const errorMsg = response.data.error || 'Failed to fetch timeline';
        console.error('❌ Timeline fetch failed:', errorMsg);
        return {
          success: false,
          error: errorMsg
        };
      }

      // ✅ Validate that we have the expected data structure
      if (!response.data.item) {
        console.warn('⚠️ Timeline response missing item data');
      }

      if (!response.data.timeline) {
        console.warn('⚠️ Timeline response missing timeline array');
      }

      console.log('✅ Timeline data validated:', {
        hasItem: !!response.data.item,
        hasTimeline: !!response.data.timeline,
        timelineLength: response.data.timeline?.length || 0,
        hasBatches: !!response.data.batches,
        hasStatistics: !!response.data.statistics
      });

      return {
        success: true,
        // ✅ Return the entire response.data object
        // It contains: item, beneficiary, program, batches, timeline, statistics
        data: response.data,
      };
    } catch (err) {
      console.error('❌ Error fetching item timeline:', err);
      const errorMessage = err.response?.data?.error || 
                          err.response?.data?.message || 
                          err.message || 
                          'Failed to fetch timeline';
      
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  /**
   * Handle pull-to-refresh
   */
  const handleRefresh = () => {
    fetchProgramDetails(true);
  };

  /**
   * Initial fetch on mount or when programId changes
   */
  useEffect(() => {
    if (programId) {
      fetchProgramDetails();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programId]);

  return {
    // State
    program,
    loading,
    refreshing,
    error,

    // Actions
    handleRefresh,
    refetch: fetchProgramDetails,
    getItemTimeline,
  };
};

export default useProgramDetails;