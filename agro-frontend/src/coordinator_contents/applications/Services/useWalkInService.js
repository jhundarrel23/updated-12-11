/* eslint-disable no-await-in-loop */
/* eslint-disable no-restricted-syntax */
import { useState, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';

const SERVICE_EVENTS_ENDPOINT = '/api/service-events';

/**
 * Custom hook for managing walk-in participant status and actions
 * Provides functions to approve, cancel, or mark no-show for walk-in participants
 */
export const useWalkInService = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Add a new walk-in participant to an event
   */
  const addWalkInParticipant = useCallback(async (eventId, participantData) => {
    if (!eventId) {
      const msg = 'Event ID is required';
      setError(msg);
      throw new Error(msg);
    }

    if (!participantData) {
      const msg = 'Participant data is required';
      setError(msg);
      throw new Error(msg);
    }

    // Validate required fields
    const requiredFields = ['owner_name', 'target_category', 'quantity'];
    const missingFields = requiredFields.filter(field => !participantData[field]);
    
    if (missingFields.length > 0) {
      const msg = `Missing required fields: ${missingFields.join(', ')}`;
      setError(msg);
      throw new Error(msg);
    }

    setLoading(true);
    setError(null);
    
    try {
      const response = await axiosInstance.post(
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/service-aggregates`,
        participantData
      );
      
      return response.data.data || response.data;
    } catch (err) {
      const msg = err.response?.data?.error || 
                  err.response?.data?.message || 
                  'Failed to add walk-in participant';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Approve a walk-in participant by marking them as provided
   */
  const approveWalkIn = useCallback(async (eventId, participantId, remarks) => {
    if (!eventId || !participantId) {
      const msg = 'Event ID and Participant ID are required';
      setError(msg);
      throw new Error(msg);
    }

    setLoading(true);
    setError(null);
    
    try {
      const payload = {};
      if (remarks && typeof remarks === 'string' && remarks.trim() !== '') {
        payload.remarks = remarks.trim();
      }
      const response = await axiosInstance.post(
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/service-aggregates/${participantId}/mark-provided`,
        Object.keys(payload).length ? payload : {}
      );
      
      return response.data.data || response.data;
    } catch (err) {
      const backendMsg = err.response?.data?.error || err.response?.data?.message;
      if (err.response?.status === 422 && backendMsg && backendMsg.toLowerCase().includes('mark walk-ins as provided')) {
        try {
          await axiosInstance.post(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/mark-scheduled`);
          const retryPayload = {};
          if (remarks && typeof remarks === 'string' && remarks.trim() !== '') {
            retryPayload.remarks = remarks.trim();
          }
          const retry = await axiosInstance.post(
            `${SERVICE_EVENTS_ENDPOINT}/${eventId}/service-aggregates/${participantId}/mark-provided`,
            Object.keys(retryPayload).length ? retryPayload : {}
          );
          return retry.data?.data || retry.data;
        } catch (retryErr) {
          const msg = retryErr.response?.data?.error || retryErr.response?.data?.message || 'Failed to approve walk-in participant';
          setError(msg);
          throw retryErr;
        }
      }
      const msg = backendMsg || 'Failed to approve walk-in participant';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Cancel a walk-in participant with a reason
   */
  const cancelWalkIn = useCallback(async (eventId, participantId, cancellationReason) => {
    if (!eventId || !participantId) {
      const msg = 'Event ID and Participant ID are required';
      setError(msg);
      throw new Error(msg);
    }

    if (!cancellationReason || cancellationReason.trim() === '') {
      const msg = 'Cancellation reason is required';
      setError(msg);
      throw new Error(msg);
    }

    if (cancellationReason.length > 500) {
      const msg = 'Cancellation reason must not exceed 500 characters';
      setError(msg);
      throw new Error(msg);
    }

    setLoading(true);
    setError(null);
    
    try {
      const response = await axiosInstance.post(
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/service-aggregates/${participantId}/mark-cancelled`,
        { cancellation_reason: cancellationReason.trim() }
      );
      
      return response.data.data || response.data;
    } catch (err) {
      const msg = err.response?.data?.errors?.cancellation_reason?.[0] ||
                  err.response?.data?.error || 
                  err.response?.data?.message || 
                  'Failed to cancel walk-in participant';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Mark a walk-in participant as no-show
   */
  const markNoShow = useCallback(async (eventId, participantId, noShowReason) => {
    if (!eventId || !participantId) {
      const msg = 'Event ID and Participant ID are required';
      setError(msg);
      throw new Error(msg);
    }

    setLoading(true);
    setError(null);
    
    try {
      const payload = {};
      if (noShowReason && typeof noShowReason === 'string' && noShowReason.trim() !== '') {
        payload.no_show_reason = noShowReason.trim();
      }
      const response = await axiosInstance.post(
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/service-aggregates/${participantId}/mark-no-show`,
        Object.keys(payload).length ? payload : {}
      );
      
      return response.data.data || response.data;
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Failed to mark walk-in participant as no-show';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Approve multiple walk-in participants at once
   */
  const bulkApproveWalkIns = useCallback(async (eventId, participantIds) => {
    if (!eventId) {
      const msg = 'Event ID is required';
      setError(msg);
      throw new Error(msg);
    }

    if (!Array.isArray(participantIds) || participantIds.length === 0) {
      const msg = 'Participant IDs array is required and must not be empty';
      setError(msg);
      throw new Error(msg);
    }

    setLoading(true);
    setError(null);
    
    const results = {
      successful: [],
      failed: [],
      total: participantIds.length
    };
    
    try {
      for (const participantId of participantIds) {
        try {
          await approveWalkIn(eventId, participantId);
          results.successful.push(participantId);
        } catch (err) {
          const errorMsg = err.response?.data?.message || err.message || 'Unknown error';
          results.failed.push({ id: participantId, error: errorMsg });
        }
      }
      
      if (results.failed.length > 0) {
        const msg = `${results.failed.length} out of ${results.total} walk-in participants failed to approve`;
        setError(msg);
      }
      
      return results;
    } catch (err) {
      const msg = 'Failed to complete bulk approval';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [approveWalkIn]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
  }, []);

  return { 
    addWalkInParticipant,
    approveWalkIn,
    cancelWalkIn,
    markNoShow,
    bulkApproveWalkIns,
    loading, 
    error,
    clearError,
    reset
  };
};