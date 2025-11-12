
import { useState, useCallback } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useDistribution = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastOperation, setLastOperation] = useState(null);

  // Confirm distribution of an item
  const confirmDistribution = useCallback(async (itemId, distributionData = {}) => {
    try {
      setLoading(true);
      setError(null);
      setLastOperation('confirmDistribution');

      // Validate inputs
      if (!itemId) {
        throw new Error('Item ID is required');
      }

      // Use the mobile distribution endpoint
      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/distribute`, 
        {
          photo_proof: distributionData.photo_proof || null,
          signature: distributionData.signature || null,
          remarks: distributionData.remarks || 'Distributed via mobile app'
        }
      );

      if (!response.data || !response.data.success) {
        throw new Error(response.data?.message || response.data?.error || 'Distribution failed');
      }

      console.log('Distribution confirmed:', response.data);

      return {
        success: true,
        data: response.data,
        message: response.data.message || 'Distribution confirmed successfully'
      };
      
    } catch (error) {
      console.error('Error confirming distribution:', error);
      
      let errorMessage = 'Failed to confirm distribution';
      
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 403) {
          errorMessage = data?.error || 'Program is not in active state';
        } else if (status === 400) {
          errorMessage = data?.error || 'Invalid request';
        } else if (status === 404) {
          errorMessage = 'Item not found';
        } else {
          errorMessage = data?.message || data?.error || `Error: ${status}`;
        }
      } else if (error.request) {
        errorMessage = 'Network error. Check your connection.';
      } else {
        errorMessage = error.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage
      };
      
    } finally {
      setLoading(false);
    }
  }, []);

  // Mark item as unclaimed
  const markItemUnclaimed = useCallback(async (itemId, reason = '') => {
    try {
      setLoading(true);
      setError(null);
      setLastOperation('markItemUnclaimed');

      if (!itemId) {
        throw new Error('Item ID is required');
      }

      if (!reason || reason.trim() === '') {
        throw new Error('Reason is required for unclaimed items');
      }

      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/unclaim`, 
        { reason: reason.trim() }
      );

      if (!response.data || !response.data.success) {
        throw new Error(response.data?.message || response.data?.error || 'Failed to mark as unclaimed');
      }

      console.log('Item marked unclaimed:', response.data);

      return {
        success: true,
        data: response.data,
        message: response.data.message || 'Item marked as unclaimed'
      };
      
    } catch (error) {
      console.error('Error marking unclaimed:', error);
      
      let errorMessage = 'Failed to mark as unclaimed';
      
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 403) {
          errorMessage = data?.error || 'Program is not active';
        } else if (status === 422) {
          errorMessage = 'Reason is required';
        } else {
          errorMessage = data?.message || data?.error || `Error: ${status}`;
        }
      } else if (error.request) {
        errorMessage = 'Network error. Check your connection.';
      } else {
        errorMessage = error.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage
      };
      
    } finally {
      setLoading(false);
    }
  }, []);

  // Update item status
  const updateItemStatus = useCallback(async (itemId, status, remarks = '') => {
    try {
      setLoading(true);
      setError(null);
      setLastOperation('updateItemStatus');

      if (!itemId) {
        throw new Error('Item ID is required');
      }

      if (!status) {
        throw new Error('Status is required');
      }

      const validStatuses = [
        'pending', 'out_for_delivery', 'distributed', 'unclaimed', 
        'failed', 'damaged', 'replacement', 'returned', 
        'rescheduled', 'pickup', 'cancelled'
      ];

      if (!validStatuses.includes(status)) {
        throw new Error(`Invalid status: ${status}`);
      }

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        { status, remarks: remarks || `Status updated to ${status}` }
      );

      if (!response.data || !response.data.success) {
        throw new Error(response.data?.message || 'Failed to update status');
      }

      console.log('Status updated:', response.data);

      return {
        success: true,
        data: response.data.data,
        message: response.data.message || 'Status updated successfully'
      };
      
    } catch (error) {
      console.error('Error updating status:', error);
      
      let errorMessage = 'Failed to update status';
      
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 422) {
          errorMessage = data?.errors 
            ? Object.values(data.errors).flat().join(', ')
            : 'Invalid data provided';
        } else {
          errorMessage = data?.message || data?.error || `Error: ${status}`;
        }
      } else if (error.request) {
        errorMessage = 'Network error. Check your connection.';
      } else {
        errorMessage = error.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage
      };
      
    } finally {
      setLoading(false);
    }
  }, []);

  // Get distribution trail/timeline for an item
  const getDistributionTrail = useCallback(async (itemId) => {
    try {
      setLoading(true);
      setError(null);
      setLastOperation('getDistributionTrail');

      if (!itemId) {
        throw new Error('Item ID is required');
      }

      const response = await axiosInstance.get(
        `/api/mobile/items/${itemId}/distribution-trail`
      );

      if (!response.data || !response.data.success) {
        throw new Error(response.data?.message || 'Failed to fetch distribution trail');
      }

      return {
        success: true,
        data: response.data.item,
        timeline: response.data.item?.timeline || []
      };
      
    } catch (error) {
      console.error('Error fetching distribution trail:', error);
      
      let errorMessage = 'Failed to fetch distribution trail';
      
      if (error.response) {
        errorMessage = error.response.data?.message || `Error: ${error.response.status}`;
      } else if (error.request) {
        errorMessage = 'Network error. Check your connection.';
      } else {
        errorMessage = error.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        timeline: []
      };
      
    } finally {
      setLoading(false);
    }
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Reset state
  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setLastOperation(null);
  }, []);

  return {
    loading,
    error,
    lastOperation,
    confirmDistribution,
    markItemUnclaimed,
    updateItemStatus,
    getDistributionTrail,
    clearError,
    reset,
    hasError: !!error
  };
};

export default useDistribution;