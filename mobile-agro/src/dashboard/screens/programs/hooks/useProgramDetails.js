// src/dashboard/screens/programs/hooks/useProgramDetails.js - FIXED
import { useState, useEffect } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Custom hook for fetching program details
 * ✅ REMOVED distribution functions - use useDistribution hook instead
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
   * @param {number} itemId - The item ID to get timeline for
   */
  const getItemTimeline = async (itemId) => {
    try {
      console.log('📜 Fetching item timeline:', itemId);

      const response = await axiosInstance.get(
        `/api/mobile/items/${itemId}/distribution-trail`
      );

      console.log('✅ Item timeline fetched:', response.data);

      return {
        success: true,
        data: response.data,
      };
    } catch (err) {
      console.error('❌ Error fetching item timeline:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch timeline';
      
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