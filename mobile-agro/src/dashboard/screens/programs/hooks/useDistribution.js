import { useState } from 'react';
import { Alert } from 'react-native';
import axiosInstance from '../../../../api/axiosInstance';

const useDistribution = () => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const distributeItem = async (itemId, data) => {
    try {
      setSubmitting(true);
      setError(null);

      if (!data.photo) {
        const errorMsg = 'Photo is required for distribution';
        setError(errorMsg);
        Alert.alert('Error', errorMsg);
        return { success: false, error: errorMsg };
      }

      if (!data.signature) {
        const errorMsg = 'Signature is required for distribution';
        setError(errorMsg);
        Alert.alert('Error', errorMsg);
        return { success: false, error: errorMsg };
      }

      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/distribute`,
        {
          photo: data.photo,
          signature: data.signature,
          remarks: data.remarks || 'Item successfully distributed',
        }
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.item || response.data.data,
          message: response.data.message || 'Item distributed successfully'
        };
      } else {
        const errorMsg = response.data.error || 'Distribution failed';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMessage = 
        err.response?.data?.error || 
        err.response?.data?.message || 
        err.message || 
        'Failed to distribute item';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const unclaimItem = async (itemId, reason, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      if (!reason || reason.trim() === '') {
        const errorMsg = 'Please provide a reason for marking as unclaimed';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const payload = { 
        reason: reason.trim()
      };

      if (data.photo) {
        payload.photo = data.photo;
      }

      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/unclaim`,
        payload
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.item || response.data.data,
          message: response.data.message || 'Item marked as unclaimed. Stock remains allocated for redelivery.'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to mark as unclaimed';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      let errorMessage = 'Failed to mark as unclaimed';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 403) {
          errorMessage = 'Program is not in active state';
        } else if (err.response.status === 400) {
          errorMessage = err.response?.data?.error || 'Item must be out for delivery to mark as unclaimed';
        }
      } else if (err.request) {
        errorMessage = 'No response from server. Check your connection.';
      } else {
        errorMessage = err.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const returnToPending = async (itemId, reason) => {
    try {
      setSubmitting(true);
      setError(null);

      if (!reason || reason.trim() === '') {
        const errorMsg = 'Please provide a reason for returning to pending';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/return-to-pending`,
        {
          remarks: reason.trim(),
        }
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.item || response.data.data,
          message: response.data.message || 'Item returned to pending and ready for redelivery.'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to return to pending';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      let errorMessage = 'Failed to return item to pending';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 400) {
          errorMessage = err.response?.data?.error || 'Only unclaimed items can be returned to pending';
        }
      } else if (err.request) {
        errorMessage = 'No response from server. Check your connection.';
      } else {
        errorMessage = err.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ FIXED: Added duplicate prevention and better logging
  const returnUnclaimedToWarehouse = async (itemId, reason = '', notes = '') => {
    console.log('🏢 ==================== RETURN TO WAREHOUSE START ====================');
    console.log('📋 Input Parameters:', {
      itemId,
      hasReason: !!reason,
      hasNotes: !!notes,
      submitting
    });

    // ✅ Prevent duplicate submissions
    if (submitting) {
      console.log('⚠️ Already submitting, preventing duplicate call');
      return { success: false, error: 'Request already in progress' };
    }

    try {
      setSubmitting(true);
      setError(null);

      console.log('✅ Validation passed');

      // Build payload
      const payload = {};
      
      if (reason && reason.trim() !== '') {
        payload.reason = reason.trim();
      }
      
      if (notes && notes.trim() !== '') {
        payload.notes = notes.trim();
      }

      console.log('📦 Request Payload:', {
        endpoint: `/api/mobile/items/${itemId}/return-to-warehouse`,
        method: 'POST',
        hasReason: !!payload.reason,
        hasNotes: !!payload.notes
      });

      console.log('🌐 Sending API request...');
      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/return-to-warehouse`,
        payload
      );

      console.log('📥 Response received:', {
        status: response.status,
        success: response.data.success,
        message: response.data.message,
        hasData: !!response.data.data
      });

      if (response.data.success) {
        console.log('✅ Return to warehouse successful!');
        console.log('📊 Response data:', response.data.data);
        
        return {
          success: true,
          data: response.data.data,
          message: response.data.message || 'Item returned to warehouse successfully. Stock restored to inventory.'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to return to warehouse';
        console.log('❌ API returned success: false', { error: errorMsg });
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      console.log('🔴 Exception caught in returnUnclaimedToWarehouse:');
      console.log('Error object:', err);
      console.log('Error response:', err.response);

      let errorMessage = 'Failed to return items to warehouse';
      
      if (err.response) {
        console.log('📡 Server responded with error:', {
          status: err.response.status,
          statusText: err.response.statusText,
          data: err.response.data
        });

        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 403) {
          errorMessage = 'Access denied. Coordinator role required.';
          console.log('🚫 Forbidden (403):', errorMessage);
        } else if (err.response.status === 400) {
          errorMessage = err.response?.data?.error || 'Only unclaimed items can be returned to warehouse';
          console.log('⚠️ Bad Request (400):', errorMessage);
        } else if (err.response.status === 409) {
          errorMessage = err.response?.data?.error || 'Item is already returned to warehouse';
          console.log('⚠️ Conflict (409) - Duplicate:', errorMessage);
        } else if (err.response.status === 404) {
          errorMessage = 'Item not found';
          console.log('❓ Not Found (404):', errorMessage);
        } else if (err.response.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
          console.log('💥 Server Error (500+):', errorMessage);
        }
      } else if (err.request) {
        errorMessage = 'No response from server. Check your connection.';
        console.log('📵 No response received:', err.request);
      } else {
        errorMessage = err.message || 'An unexpected error occurred';
        console.log('⚠️ Request setup error:', err.message);
      }
      
      console.log('🔴 Final error message:', errorMessage);
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
      console.log('🏁 ==================== RETURN TO WAREHOUSE END ====================\n');
    }
  };

  const cancelDistribution = async (itemId, reason, data = {}) => {
    console.log('🚫 ==================== CANCEL DISTRIBUTION START ====================');
    console.log('📋 Input Parameters:', {
      itemId,
      reason,
      hasPhoto: !!data.photo,
      photoLength: data.photo?.length || 0,
      photoPreview: data.photo ? data.photo.substring(0, 50) + '...' : null
    });

    try {
      setSubmitting(true);
      setError(null);

      // Validation
      if (!reason || reason.trim() === '') {
        const errorMsg = 'Please provide a cancellation reason';
        console.log('❌ Validation Failed: No reason provided');
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      console.log('✅ Validation passed');

      // Build payload
      const payload = {
        reason: reason.trim(),
      };

      if (data.photo) {
        payload.photo = data.photo;
        console.log('📸 Photo included in payload');
      }

      console.log('📦 Request Payload:', {
        endpoint: `/api/mobile/items/${itemId}/cancel`,
        method: 'POST',
        hasPhoto: !!payload.photo,
        reasonLength: payload.reason.length,
        reason: payload.reason
      });

      // Make API call
      console.log('🌐 Sending API request...');
      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/cancel`,
        payload
      );

      console.log('📥 Response received:', {
        status: response.status,
        success: response.data.success,
        hasData: !!response.data.data,
        hasItem: !!response.data.item,
        message: response.data.message,
        error: response.data.error
      });

      if (response.data.success) {
        console.log('✅ Cancellation successful!');
        console.log('📊 Returned data:', response.data.data || response.data.item);
        return {
          success: true,
          data: response.data.data || response.data.item,
          message: response.data.message || 'Distribution cancelled and stock returned to inventory'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to cancel';
        console.log('❌ API returned success: false', { error: errorMsg });
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      console.log('🔴 Exception caught in cancelDistribution:');
      console.log('Error object:', err);
      console.log('Error response:', err.response);
      console.log('Error request:', err.request);
      console.log('Error message:', err.message);

      let errorMessage = 'Failed to cancel distribution';
      
      if (err.response) {
        console.log('📡 Server responded with error:', {
          status: err.response.status,
          statusText: err.response.statusText,
          data: err.response.data
        });

        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 400) {
          errorMessage = err.response?.data?.error || 'Cannot cancel an already distributed item';
          console.log('⚠️ Bad Request (400):', errorMessage);
        } else if (err.response.status === 403) {
          console.log('🚫 Forbidden (403): Access denied');
        } else if (err.response.status === 404) {
          console.log('❓ Not Found (404): Item not found');
        } else if (err.response.status >= 500) {
          console.log('💥 Server Error (500+): Internal server issue');
        }
      } else if (err.request) {
        errorMessage = 'No response from server. Check your connection.';
        console.log('📵 No response received:', err.request);
      } else {
        errorMessage = err.message || 'An unexpected error occurred';
        console.log('⚠️ Request setup error:', err.message);
      }
      
      console.log('🔴 Final error message:', errorMessage);
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
      console.log('🏁 ==================== CANCEL DISTRIBUTION END ====================\n');
    }
  };

  const startDeliveryByItem = async (itemId) => {
    try {
      setSubmitting(true);
      setError(null);

      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/start-delivery`
      );

      if (response.data.success) {
        return {
          success: true,
          message: response.data.message || 'Item marked as out for delivery',
          data: response.data.data
        };
      } else {
        const errorMsg = response.data.error || 'Failed to start delivery';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      let errorMessage = 'Failed to start delivery';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 403) {
          errorMessage = 'You do not have permission to start delivery';
        } else if (err.response.status === 400) {
          errorMessage = err.response?.data?.error || 'Item must be in pending status';
        }
      } else if (err.request) {
        errorMessage = 'No response from server. Check your connection.';
      } else {
        errorMessage = err.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const startDelivery = async (programId) => {
    try {
      setSubmitting(true);
      setError(null);

      const response = await axiosInstance.post(
        `/api/mobile/programs/${programId}/start-delivery`
      );

      if (response.data.success) {
        return {
          success: true,
          message: response.data.message,
          data: response.data.data
        };
      } else {
        const errorMsg = response.data.error || 'Failed to start delivery';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      let errorMessage = 'Failed to start delivery';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 403) {
          errorMessage = 'You do not have permission to start delivery';
        } else if (err.response.status === 400) {
          errorMessage = err.response?.data?.error || 'Invalid request';
        }
      } else if (err.request) {
        errorMessage = 'No response from server. Check your connection.';
      } else {
        errorMessage = err.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const getDeliveryStatus = async (programId) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.get(
        `/api/mobile/programs/${programId}/delivery-status`
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data
        };
      } else {
        const errorMsg = response.data.error || 'Failed to fetch status';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMessage = 
        err.response?.data?.error || 
        err.message || 
        'Failed to fetch delivery status';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const getDistributionTrail = async (itemId) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.get(
        `/api/mobile/items/${itemId}/distribution-trail`
      );

      if (response.data.success) {
        return {
          success: true,
          item: response.data.item,
          beneficiary: response.data.beneficiary,
          program: response.data.program,
          batches: response.data.batches,
          timeline: response.data.timeline || [],
          statistics: response.data.statistics,
        };
      } else {
        const errorMsg = response.data.error || 'Failed to fetch timeline';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMessage = 
        err.response?.data?.error || 
        err.response?.data?.message || 
        err.message || 
        'Failed to fetch distribution trail';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // 🆕 NEW DEDICATED DAMAGE ENDPOINT FUNCTION
  const markItemAsDamaged = async (itemId, data) => {
    console.log('🔧 ==================== MARK AS DAMAGED START ====================');
    console.log('📋 Input Parameters:', {
      itemId,
      damageType: data.damage_type,
      hasReason: !!data.reason,
      hasPhoto: !!data.damage_photo,
      hasAdditionalNotes: !!data.additional_notes
    });

    try {
      setSubmitting(true);
      setError(null);

      // Validation: Damage Type
      if (!data.damage_type || data.damage_type.trim() === '') {
        const errorMsg = 'Please select damage type';
        console.log('❌ Validation Failed: No damage type');
        setError(errorMsg);
        Alert.alert('Validation Error', errorMsg);
        return { success: false, error: errorMsg };
      }

      // Validation: Reason
      if (!data.reason || data.reason.trim() === '') {
        const errorMsg = 'Please describe the damage';
        console.log('❌ Validation Failed: No reason provided');
        setError(errorMsg);
        Alert.alert('Validation Error', errorMsg);
        return { success: false, error: errorMsg };
      }

      // Validation: Photo (Required)
      if (!data.damage_photo) {
        const errorMsg = 'Damage photo is required';
        console.log('❌ Validation Failed: No photo');
        setError(errorMsg);
        Alert.alert('Validation Error', errorMsg);
        return { success: false, error: errorMsg };
      }

      console.log('✅ Validation passed');

      // Build payload
      const payload = {
        damage_type: data.damage_type,
        reason: data.reason.trim(),
        damage_photo: data.damage_photo,
      };

      if (data.additional_notes && data.additional_notes.trim() !== '') {
        payload.additional_notes = data.additional_notes.trim();
      }

      console.log('📦 Request Payload:', {
        endpoint: `/api/mobile/items/${itemId}/mark-damaged`,
        method: 'POST',
        damage_type: payload.damage_type,
        hasPhoto: !!payload.damage_photo,
        reasonLength: payload.reason.length,
        hasAdditionalNotes: !!payload.additional_notes
      });

      // Make API call to dedicated damage endpoint
      console.log('🌐 Sending API request...');
      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/mark-damaged`,
        payload
      );

      console.log('📥 Response received:', {
        status: response.status,
        success: response.data.success,
        message: response.data.message
      });

      if (response.data.success) {
        console.log('✅ Item marked as damaged successfully!');
        console.log('📊 Response data:', response.data.data);
        
        return {
          success: true,
          data: response.data.data,
          message: response.data.message || 'Item marked as damaged. Return to MAO for inspection.'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to mark as damaged';
        console.log('❌ API returned success: false', { error: errorMsg });
        setError(errorMsg);
        Alert.alert('Error', errorMsg);
        return { success: false, error: errorMsg };
      }

    } catch (err) {
      console.log('🔴 Exception caught in markItemAsDamaged:');
      console.log('Error object:', err);
      console.log('Error response:', err.response);

      let errorMessage = 'Failed to mark item as damaged';
      
      if (err.response) {
        console.log('📡 Server responded with error:', {
          status: err.response.status,
          statusText: err.response.statusText,
          data: err.response.data
        });

        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 400) {
          errorMessage = err.response?.data?.error || 'Item must be out for delivery to mark as damaged';
          console.log('⚠️ Bad Request (400):', errorMessage);
        } else if (err.response.status === 403) {
          errorMessage = 'Access denied. Coordinator role required.';
          console.log('🚫 Forbidden (403):', errorMessage);
        } else if (err.response.status === 404) {
          errorMessage = 'Item not found';
          console.log('❓ Not Found (404):', errorMessage);
        } else if (err.response.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
          console.log('💥 Server Error (500+):', errorMessage);
        }
      } else if (err.request) {
        errorMessage = 'No response from server. Check your connection.';
        console.log('📵 No response received:', err.request);
      } else {
        errorMessage = err.message || 'An unexpected error occurred';
        console.log('⚠️ Request setup error:', err.message);
      }
      
      console.log('🔴 Final error message:', errorMessage);
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
      return { success: false, error: errorMessage };

    } finally {
      setSubmitting(false);
      console.log('🏁 ==================== MARK AS DAMAGED END ====================\n');
    }
  };

  // ⚠️ DEPRECATED: Keep old function for backward compatibility (OPTIONAL - can remove)
  const markAsDamaged = async (itemId, data) => {
    console.warn('⚠️ markAsDamaged is deprecated. Use markItemAsDamaged instead.');
    
    // Map old format to new format
    return markItemAsDamaged(itemId, {
      damage_type: 'handling', // Default type if not specified
      reason: data.remarks || data.reason || '',
      damage_photo: data.photo || data.damage_photo || '',
      additional_notes: data.additional_notes || ''
    });
  };

  const markAsFailed = async (itemId, reason, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      if (!reason || reason.trim() === '') {
        const errorMsg = 'Please provide a reason for delivery failure';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status: 'failed',
          remarks: reason.trim(),
          photo: data.photo || null,
        }
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data || response.data.item,
          message: 'Delivery marked as failed'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to update status';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMessage = 
        err.response?.data?.error || 
        err.response?.data?.message || 
        err.message || 
        'Failed to mark as failed';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const rescheduleDistribution = async (itemId, reason, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status: 'rescheduled',
          remarks: reason || 'Distribution rescheduled by coordinator',
          photo: data.photo || null,
        }
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data || response.data.item,
          message: 'Distribution rescheduled successfully'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to reschedule';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMessage = 
        err.response?.data?.error || 
        err.response?.data?.message || 
        err.message || 
        'Failed to reschedule distribution';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const markOutForDelivery = async (itemId) => {
    try {
      setSubmitting(true);
      setError(null);

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status: 'out_for_delivery',
          remarks: 'Item is out for delivery',
        }
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data || response.data.item,
          message: 'Item marked as out for delivery'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to update status';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMessage = 
        err.response?.data?.error || 
        err.response?.data?.message || 
        err.message || 
        'Failed to update status';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const updateItemStatus = async (itemId, status, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status,
          remarks: data.remarks || null,
          photo: data.photo || null,
          signature: data.signature || null,
        }
      );

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data || response.data.item,
          message: 'Status updated successfully'
        };
      } else {
        const errorMsg = response.data.error || 'Status update failed';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMessage = 
        err.response?.data?.error || 
        err.response?.data?.message || 
        err.message || 
        'Failed to update status';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  return {
    submitting,
    loading,
    error,
    clearError,
    startDelivery,
    startDeliveryByItem,
    getDeliveryStatus,
    distributeItem,
    unclaimItem,
    returnToPending,
    returnUnclaimedToWarehouse,
    cancelDistribution,
    markItemAsDamaged,      // 🆕 NEW: Dedicated damage endpoint
    markAsDamaged,          // ⚠️ DEPRECATED: For backward compatibility
    markAsFailed,
    rescheduleDistribution,
    markOutForDelivery,
    getDistributionTrail,
    updateItemStatus,
  };
};

export default useDistribution;