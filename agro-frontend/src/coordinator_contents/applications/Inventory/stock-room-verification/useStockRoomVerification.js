/* eslint-disable no-restricted-globals */
/* eslint-disable no-restricted-syntax */
import { useState, useEffect, useCallback, useRef } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Hook for managing Stock Room Verification
 * Handles pending returns, verification, and history
 */
const useStockRoomVerification = (filters = {}) => {
  const [pendingReturns, setPendingReturns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [verifying, setVerifying] = useState(false);
  
  const filtersRef = useRef(filters);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  // Helper function to extract array from API response
  const extractDataArray = (responseData) => {
    if (Array.isArray(responseData)) {
      return responseData;
    }

    if (responseData && typeof responseData === 'object') {
      const possibleArrayKeys = [
        'data',
        'returns',
        'items',
        'pending',
        'results',
        'records'
      ];

      for (const key of possibleArrayKeys) {
        if (Array.isArray(responseData[key])) {
          return responseData[key];
        }
      }

      if (responseData.data && Array.isArray(responseData.data.data)) {
        return responseData.data.data;
      }

      const keys = Object.keys(responseData);
      if (keys.length > 0 && keys.every(key => !isNaN(key))) {
        return Object.values(responseData);
      }
    }

    console.warn('Could not extract array from API response, using empty array. Response data:', responseData);
    return [];
  };

  /**
   * Fetch pending stock room returns
   */
  const fetchPendingReturns = useCallback(async (customFilters = {}) => {
    setLoading(true);
    setError(null);
        
    try {
      const params = { ...filtersRef.current, ...customFilters };
      const response = await axiosInstance.get('/api/stock-room/pending-returns', { params });
      const extractedData = extractDataArray(response.data);
      // Debug: inspect raw API response and specifically log damaged items
      // Remove or comment out in production if not needed
      console.log('Stock-room pending-returns response:', response.data);
      const damagedItems = extractedData.filter(
        (item) => item?.item_status === 'damaged' || item?.is_damage
      );
      console.log(
        `Stock-room pending-returns: found ${damagedItems.length} damaged item(s):`,
        damagedItems
      );
      setPendingReturns(extractedData);
      return {
        success: true,
        data: extractedData,
        count: response.data.count || extractedData.length
      };
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to fetch pending returns';
      setError(errorMessage);
      console.error('Error fetching pending returns:', err);
      
      setPendingReturns([]);
      return {
        success: false,
        error: errorMessage
      };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Verify a stock room return
   * @param {number} itemId - The item ID to verify
   * @param {object} verificationData - Contains photo, received_quantity, condition, remarks
   */
  const verifyReturn = useCallback(async (itemId, verificationData) => {
    setVerifying(true);
    setError(null);

    try {
      const response = await axiosInstance.post(
        `/api/stock-room/verify/${itemId}`,
        verificationData
      );
      if (response.data.success) {
        // Refresh pending returns after successful verification
        await fetchPendingReturns();
        
        return {
          success: true,
          message: response.data.message,
          data: response.data.data
        };
      }

      return {
        success: false,
        error: response.data.message || 'Verification failed'
      };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 
                          err.response?.data?.message || 
                          'Failed to verify return';
      setError(errorMessage);
      console.error('Error verifying return:', err);
      
      return {
        success: false,
        error: errorMessage
      };
    } finally {
      setVerifying(false);
    }
  }, [fetchPendingReturns]);

  /**
   * Get verification history for a specific item
   * @param {number} itemId - The item ID
   */
  const getVerificationHistory = useCallback(async (itemId) => {
    setLoading(true);
    setError(null);

    try {
      const response = await axiosInstance.get(`/api/stock-room/history/${itemId}`);
      if (response.data.success) {
        return {
          success: true,
          data: response.data.data
        };
      }

      return {
        success: false,
        error: response.data.message || 'Failed to fetch history'
      };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 
                          err.response?.data?.message || 
                          'Failed to fetch verification history';
      setError(errorMessage);
      console.error('Error fetching verification history:', err);
      
      return {
        success: false,
        error: errorMessage
      };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Refresh pending returns list
   */
  const refreshReturns = useCallback(() => {
    return fetchPendingReturns();
  }, [fetchPendingReturns]);

  // Auto-fetch on mount
  useEffect(() => {
    fetchPendingReturns();
  }, [fetchPendingReturns]);

  return {
    // State
    pendingReturns,
    loading,
    error,
    verifying,
    
    // Actions
    fetchPendingReturns,
    verifyReturn,
    getVerificationHistory,
    refreshReturns
  };
};

export default useStockRoomVerification;