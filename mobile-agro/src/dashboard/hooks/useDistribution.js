import { useState } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useDistribution = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const confirmDistribution = async (itemId, distributionData = {}) => {
    try {
      setLoading(true);
      setError(null);

      // Call the distribution confirmation API
      const response = await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/distribute`, {
        // Add any additional distribution data here
        ...distributionData,
        distributed_at: new Date().toISOString(),
        distributed_by: 'coordinator', // This will be set by the backend based on auth
      });

      return {
        success: true,
        data: response.data,
        message: response.data.message || 'Distribution confirmed successfully'
      };
    } catch (error) {
      console.error('Error confirming distribution:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to confirm distribution';
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        data: null
      };
    } finally {
      setLoading(false);
    }
  };

  const markItemUnclaimed = async (itemId, reason = '') => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/unclaim`, {
        reason: reason || 'Item not claimed by beneficiary'
      });

      return {
        success: true,
        data: response.data,
        message: response.data.message || 'Item marked as unclaimed'
      };
    } catch (error) {
      console.error('Error marking item unclaimed:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to mark item as unclaimed';
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        data: null
      };
    } finally {
      setLoading(false);
    }
  };

  const uploadDistributionPhotos = async (itemId, photos) => {
    try {
      setLoading(true);
      setError(null);

      // Create FormData for file uploads
      const formData = new FormData();
      
      // Add photos to FormData
      photos.forEach((photo, index) => {
        formData.append(`photos[${index}]`, {
          uri: photo.uri,
          type: photo.type || 'image/jpeg',
          name: photo.name || `distribution_photo_${index}.jpg`
        });
      });

      // Add item ID
      formData.append('item_id', itemId);

      const response = await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/photos`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return {
        success: true,
        data: response.data,
        message: response.data.message || 'Photos uploaded successfully'
      };
    } catch (error) {
      console.error('Error uploading photos:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to upload photos';
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        data: null
      };
    } finally {
      setLoading(false);
    }
  };

  const uploadSignature = async (itemId, signatureData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/signature`, {
        signature_data: signatureData,
        signature_type: 'digital',
        signed_at: new Date().toISOString()
      });

      return {
        success: true,
        data: response.data,
        message: response.data.message || 'Signature uploaded successfully'
      };
    } catch (error) {
      console.error('Error uploading signature:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to upload signature';
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        data: null
      };
    } finally {
      setLoading(false);
    }
  };

  const completeDistribution = async (beneficiaryId, distributionData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.post(`/api/subsidy-programs/beneficiaries/${beneficiaryId}/complete-distribution`, {
        ...distributionData,
        completed_at: new Date().toISOString(),
        completed_by: 'coordinator'
      });

      return {
        success: true,
        data: response.data,
        message: response.data.message || 'Distribution completed successfully'
      };
    } catch (error) {
      console.error('Error completing distribution:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to complete distribution';
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        data: null
      };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    confirmDistribution,
    markItemUnclaimed,
    uploadDistributionPhotos,
    uploadSignature,
    completeDistribution,
    clearError: () => setError(null)
  };
};

export default useDistribution;
