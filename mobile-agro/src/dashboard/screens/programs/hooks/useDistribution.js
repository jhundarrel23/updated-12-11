// src/dashboard/screens/programs/hooks/useDistribution.js - UPDATED WITH START DELIVERY BY ITEM
import { useState } from 'react';
import { Alert } from 'react-native';
import axiosInstance from '../../../../api/axiosInstance';

const useDistribution = () => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  /**
   * ✅ Distribute item with photo proof and signature
   * This marks the item as successfully delivered
   */
  const distributeItem = async (itemId, data) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('📦 Distributing item:', itemId);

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

      console.log('✅ Distribution successful:', response.data);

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
      console.error('❌ Error distributing item:', err);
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

  /**
   * ⏸️ TEMPORARY: Mark item as unclaimed (beneficiary not available)
   * 
   * ⚠️ BACKEND REQUIREMENT: Item MUST be in 'out_for_delivery' status
   * 
   * USE THIS WHEN:
   * - Beneficiary is not home
   * - Gate is locked
   * - Need to reschedule delivery
   * 
   * BEHAVIOR:
   * - Stock REMAINS ALLOCATED to beneficiary
   * - Increments attempt counter
   * - Can be reattempted later (use returnToPending → startDeliveryByItem)
   * - Does NOT return stock to warehouse
   * 
   * For PERMANENT cancellation, use cancelDistribution() instead
   */
  const unclaimItem = async (itemId, reason, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('⏸️ Marking as unclaimed (temporary):', itemId, reason);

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
        console.log('📸 Including proof photo (e.g., locked gate)');
      }

      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/unclaim`,
        payload
      );

      console.log('✅ Marked as unclaimed (stock still allocated):', response.data);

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
      console.error('❌ Error marking as unclaimed:', err);
      
      let errorMessage = 'Failed to mark as unclaimed';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 403) {
          errorMessage = 'Program is not in active state';
        } else if (err.response.status === 400) {
          // ⚠️ Backend validates: only 'out_for_delivery' items can be unclaimed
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

  /**
   * 🔄 Return unclaimed item back to pending status
   * 
   * ⚠️ BACKEND REQUIREMENT: Item MUST be in 'unclaimed' status
   * 
   * USE THIS WHEN:
   * - Previously marked as unclaimed
   * - Ready to reattempt delivery
   * - Need to reset status for another delivery attempt
   * 
   * BEHAVIOR:
   * - Changes status from 'unclaimed' → 'pending'
   * - Stock is ALREADY allocated (no reallocation needed)
   * - Just resets the status for a fresh delivery attempt
   * 
   * WORKFLOW:
   * 1. Item is 'out_for_delivery'
   * 2. Mark as 'unclaimed' (beneficiary not home)
   * 3. Return to 'pending' (this function)
   * 4. Start delivery again with startDeliveryByItem()
   */
  const returnToPending = async (itemId, reason) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('🔄 Returning item to pending (no stock reallocation needed):', itemId);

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

      console.log('✅ Item returned to pending (ready for reattempt):', response.data);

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
      console.error('❌ Error returning to pending:', err);
      
      let errorMessage = 'Failed to return item to pending';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 400) {
          // ⚠️ Backend validates: only 'unclaimed' items can be returned to pending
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

  /**
   * 🚫 PERMANENT: Cancel distribution and RESTORE stock to inventory
   * 
   * ⚠️ BACKEND REQUIREMENT: Item MUST NOT be in 'distributed' status
   * 
   * USE THIS WHEN:
   * - Beneficiary permanently refuses item
   * - Maximum delivery attempts exceeded
   * - Program cancelled by admin
   * - Item needs to be reassigned to someone else
   * 
   * BEHAVIOR:
   * - Marks item as 'cancelled'
   * - RESTORES stock to warehouse inventory
   * - Cannot be reattempted (permanent)
   * - Stock becomes available for other beneficiaries
   * 
   * DIFFERENCE FROM unclaimItem():
   * - unclaimItem() = temporary (stock stays with beneficiary, use returnToPending to retry)
   * - cancelDistribution() = permanent (stock returns to warehouse, cannot retry)
   */
  const cancelDistribution = async (itemId, reason, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('🚫 Permanently cancelling distribution:', itemId);

      if (!reason || reason.trim() === '') {
        const errorMsg = 'Please provide a cancellation reason';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const payload = {
        reason: reason.trim(),
      };

      if (data.photo) {
        payload.photo = data.photo;
        console.log('📸 Including proof photo with cancellation');
      }

      // Use dedicated cancel endpoint that restores inventory
      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/cancel`,
        payload
      );

      console.log('✅ Distribution cancelled (stock restored):', response.data);

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data || response.data.item,
          message: response.data.message || 'Distribution cancelled and stock returned to inventory'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to cancel';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      console.error('❌ Error cancelling distribution:', err);
      
      let errorMessage = 'Failed to cancel distribution';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 400) {
          // ⚠️ Backend validates: cannot cancel distributed items
          errorMessage = err.response?.data?.error || 'Cannot cancel an already distributed item';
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

  /**
   * 🚚 START DELIVERY BY ITEM - Mark single item as out for delivery
   * 
   * ⚠️ BACKEND REQUIREMENT: Item MUST be in 'pending' status
   * 
   * USE THIS WHEN:
   * - Reattempting delivery for a previously unclaimed item
   * - Starting delivery for a specific item
   * - After returning an item to pending status
   * 
   * BEHAVIOR:
   * - Changes status from 'pending' → 'out_for_delivery'
   * - Increments attempt counter
   * - Records movement in timeline
   * 
   * EXAMPLE FLOW:
   * 1. Item is 'out_for_delivery'
   * 2. Mark as 'unclaimed' (beneficiary not home)
   * 3. Return to 'pending' (returnToPending)
   * 4. Call startDeliveryByItem (mark as out for delivery again) ⬅️ THIS FUNCTION
   * 5. Distribute successfully
   * 
   * This ensures timeline shows: allocated → out_for_delivery → unclaimed 
   * → pending → out_for_delivery (reattempt) → distributed ✅
   */
  const startDeliveryByItem = async (itemId) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('🚚 Starting delivery for item:', itemId);

      const response = await axiosInstance.post(
        `/api/mobile/items/${itemId}/start-delivery`
      );

      console.log('✅ Item marked as out for delivery:', response.data);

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
      console.error('❌ Error starting delivery for item:', err);
      
      let errorMessage = 'Failed to start delivery';
      
      if (err.response) {
        errorMessage = 
          err.response?.data?.error || 
          err.response?.data?.message || 
          'Server error occurred';
          
        if (err.response.status === 403) {
          errorMessage = 'You do not have permission to start delivery';
        } else if (err.response.status === 400) {
          // ⚠️ Backend validates: only 'pending' items can be started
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

  /**
   * 🚚 START DELIVERY - Mark all pending items as out for delivery
   * 
   * Call this when coordinator physically picks up items from warehouse
   * and is ready to start the delivery route.
   * 
   * BEFORE: Items are "pending" (in warehouse)
   * AFTER: Items are "out_for_delivery" (en route to beneficiaries)
   */
  const startDelivery = async (programId) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('🚚 Starting delivery for program:', programId);

      const response = await axiosInstance.post(
        `/api/mobile/programs/${programId}/start-delivery`
      );

      console.log('✅ Delivery started:', response.data);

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
      console.error('❌ Error starting delivery:', err);
      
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

  /**
   * 📊 GET DELIVERY STATUS - Check if delivery can be started
   */
  const getDeliveryStatus = async (programId) => {
    try {
      setLoading(true);
      setError(null);

      console.log('📊 Fetching delivery status for program:', programId);

      const response = await axiosInstance.get(
        `/api/mobile/programs/${programId}/delivery-status`
      );

      console.log('✅ Delivery status fetched:', response.data);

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
      console.error('❌ Error fetching delivery status:', err);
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

  /**
   * 📋 Get item distribution trail/timeline
   */
  const getDistributionTrail = async (itemId) => {
    try {
      setLoading(true);
      setError(null);

      console.log('📋 Fetching distribution trail for item:', itemId);

      const response = await axiosInstance.get(
        `/api/mobile/items/${itemId}/distribution-trail`
      );

      console.log('✅ Distribution trail fetched:', response.data);

      if (response.data.success) {
        const itemData = response.data.item;
        
        return {
          success: true,
          item: {
            id: itemData.id,
            item_name: itemData.item_name,
            quantity: itemData.quantity,
            unit: itemData.unit,
            status: itemData.status,
            photo_proof: itemData.photo_proof,
            photo_proof_url: itemData.photo_proof_url,
            signature: itemData.signature,
            signature_url: itemData.signature_url,
            distributed_at: itemData.distributed_at,
          },
          timeline: itemData.timeline || [],
        };
      } else {
        const errorMsg = response.data.error || 'Failed to fetch timeline';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      console.error('❌ Error fetching distribution trail:', err);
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

  /**
   * 🔨 Mark item as damaged with details and photo
   */
  const markAsDamaged = async (itemId, data) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('🔨 Marking as damaged:', itemId);

      if (!data.remarks || data.remarks.trim() === '') {
        const errorMsg = 'Please describe the damage';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (!data.photo) {
        const errorMsg = 'Photo is required for damaged items';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status: 'damaged',
          remarks: data.remarks.trim(),
          photo: data.photo,
        }
      );

      console.log('✅ Marked as damaged:', response.data);

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data || response.data.item,
          message: 'Item marked as damaged'
        };
      } else {
        const errorMsg = response.data.error || 'Failed to mark as damaged';
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      console.error('❌ Error marking as damaged:', err);
      const errorMessage = 
        err.response?.data?.error || 
        err.response?.data?.message || 
        err.message || 
        'Failed to mark as damaged';
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * ⚠️ Mark delivery as failed with reason and optional photo
   */
  const markAsFailed = async (itemId, reason, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('⚠️ Marking as failed:', itemId);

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

      console.log('✅ Marked as failed:', response.data);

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
      console.error('❌ Error marking as failed:', err);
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

  /**
   * 📅 Reschedule distribution with optional photo
   */
  const rescheduleDistribution = async (itemId, reason, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('📅 Rescheduling distribution:', itemId);

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status: 'rescheduled',
          remarks: reason || 'Distribution rescheduled by coordinator',
          photo: data.photo || null,
        }
      );

      console.log('✅ Distribution rescheduled:', response.data);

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
      console.error('❌ Error rescheduling:', err);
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

  /**
   * 🚚 Mark as out for delivery (manual)
   */
  const markOutForDelivery = async (itemId) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('🚚 Marking as out for delivery:', itemId);

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status: 'out_for_delivery',
          remarks: 'Item is out for delivery',
        }
      );

      console.log('✅ Marked as out for delivery:', response.data);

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
      console.error('❌ Error marking out for delivery:', err);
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

  /**
   * 📝 Generic update item status (for custom cases)
   */
  const updateItemStatus = async (itemId, status, data = {}) => {
    try {
      setSubmitting(true);
      setError(null);

      console.log('🔄 Updating item status:', itemId, status);

      const response = await axiosInstance.patch(
        `/api/mobile/items/${itemId}/status`,
        {
          status,
          remarks: data.remarks || null,
          photo: data.photo || null,
          signature: data.signature || null,
        }
      );

      console.log('✅ Status updated:', response.data);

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
      console.error('❌ Error updating status:', err);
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

  /**
   * Clear error state
   */
  const clearError = () => {
    setError(null);
  };

  return {
    // State
    submitting,
    loading,
    error,
    clearError,

    // 🚚 Delivery Management
    startDelivery,           // Start delivery route for entire program
    startDeliveryByItem,     // ⭐ Start delivery for single item (recommended)
    getDeliveryStatus,       // Check if delivery can be started

    // ✅ Distribution Actions (Main Flow)
    distributeItem,          // Distribute with photo + signature (final success)
    unclaimItem,             // ⏸️ TEMPORARY: Mark unclaimed (requires 'out_for_delivery')
    returnToPending,         // 🔄 Return unclaimed to pending (requires 'unclaimed')
    cancelDistribution,      // 🚫 PERMANENT: Cancel and restore stock (cannot be 'distributed')
    
    // 🔧 Alternative Status Updates
    markAsDamaged,           // 🔨 Mark damaged with photo
    markAsFailed,            // ⚠️ Mark failed with reason + optional photo
    rescheduleDistribution,  // 📅 Reschedule with optional photo 
    markOutForDelivery,      // 🚚 Mark out for delivery (manual alternative)
    
    // 📊 Information & Utilities
    getDistributionTrail,    // 📋 Get item timeline with photos
    updateItemStatus,        // 🔄 Generic status update (flexible)
  };
};

export default useDistribution;