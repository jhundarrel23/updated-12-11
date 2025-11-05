/* eslint-disable no-await-in-loop */
/* eslint-disable no-restricted-syntax */
import { useState, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';

const SERVICE_EVENTS_ENDPOINT = '/api/service-events';

/**
 * Custom hook for managing beneficiary status and actions
 * Provides functions to approve or cancel beneficiaries in service events
 */
export const useBeneficiaryService = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Approve a beneficiary by marking them as provided
   */
  const approveBeneficiary = useCallback(async (eventId, beneficiaryId, remarks) => {
    if (!eventId || !beneficiaryId) {
      const msg = 'Event ID and Beneficiary ID are required';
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
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/beneficiaries/${beneficiaryId}/mark-provided`,
        Object.keys(payload).length ? payload : {}
      );
      
      return response.data.data || response.data;
    } catch (err) {
      const backendMsg = err.response?.data?.error || err.response?.data?.message;
      if (err.response?.status === 422 && backendMsg && backendMsg.toLowerCase().includes('mark beneficiaries as provided')) {
        try {
          await axiosInstance.post(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/mark-scheduled`);
          const retryPayload = {};
          if (remarks && typeof remarks === 'string' && remarks.trim() !== '') {
            retryPayload.remarks = remarks.trim();
          }
          const retry = await axiosInstance.post(
            `${SERVICE_EVENTS_ENDPOINT}/${eventId}/beneficiaries/${beneficiaryId}/mark-provided`,
            Object.keys(retryPayload).length ? retryPayload : {}
          );
          return retry.data?.data || retry.data;
        } catch (retryErr) {
          const msg = retryErr.response?.data?.error || retryErr.response?.data?.message || 'Failed to approve beneficiary';
          setError(msg);
          throw retryErr;
        }
      }
      const msg = backendMsg || 'Failed to approve beneficiary';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Cancel a beneficiary with a reason
   */
  const cancelBeneficiary = useCallback(async (eventId, beneficiaryId, cancellationReason) => {
    if (!eventId || !beneficiaryId) {
      const msg = 'Event ID and Beneficiary ID are required';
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
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/beneficiaries/${beneficiaryId}/mark-cancelled`,
        { cancellation_reason: cancellationReason.trim() }
      );
      
      return response.data.data || response.data;
    } catch (err) {
      const msg = err.response?.data?.errors?.cancellation_reason?.[0] ||
                  err.response?.data?.error || 
                  err.response?.data?.message || 
                  'Failed to cancel beneficiary';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Approve multiple beneficiaries at once
   */
  const bulkApproveBeneficiaries = useCallback(async (eventId, beneficiaryIds) => {
    if (!eventId) {
      const msg = 'Event ID is required';
      setError(msg);
      throw new Error(msg);
    }

    if (!Array.isArray(beneficiaryIds) || beneficiaryIds.length === 0) {
      const msg = 'Beneficiary IDs array is required and must not be empty';
      setError(msg);
      throw new Error(msg);
    }

    setLoading(true);
    setError(null);
    
    const results = {
      successful: [],
      failed: [],
      total: beneficiaryIds.length
    };
    
    try {
      for (const beneficiaryId of beneficiaryIds) {
        try {
          await approveBeneficiary(eventId, beneficiaryId);
          results.successful.push(beneficiaryId);
        } catch (err) {
          const errorMsg = err.response?.data?.message || err.message || 'Unknown error';
          results.failed.push({ id: beneficiaryId, error: errorMsg });
        }
      }
      
      if (results.failed.length > 0) {
        const msg = `${results.failed.length} out of ${results.total} beneficiaries failed to approve`;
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
  }, [approveBeneficiary]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
  }, []);

  return { 
    approveBeneficiary,
    cancelBeneficiary,
    bulkApproveBeneficiaries,
    loading, 
    error,
    clearError,
    reset
  };
};