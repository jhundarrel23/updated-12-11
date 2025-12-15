import { useState, useEffect } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Custom hook for managing item overview modal state and data
 * Handles fetching batches, reservations, calculating totals, and formatting data
 */
export const useItemOverviewModal = (item) => {
  const [batches, setBatches] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [reservationSummary, setReservationSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [error, setError] = useState(null);
  const [reservationError, setReservationError] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [showImages, setShowImages] = useState(false);

  // Fetch batches and reservations when item changes
  useEffect(() => {
    if (item?.id) {
      fetchBatches();
      fetchReservations();
    } else {
      // Reset state when item is null
      setBatches([]);
      setReservations([]);
      setReservationSummary(null);
      setSelectedBatch(null);
      setShowImages(false);
    }
  }, [item?.id]);

  /**
   * Fetch batches for the current item
   */
  const fetchBatches = async () => {
    if (!item?.id) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams();
      params.append('inventory_id', item.id);
      params.append('per_page', '100');
      const response = await axiosInstance.get(`/api/inventory/batches?${params.toString()}`);
      // Handle paginated response properly
      let data = [];
      if (response.data) {
        if (Array.isArray(response.data)) {
          data = response.data;
        } 
        else if (response.data.data && Array.isArray(response.data.data)) {
          data = response.data.data;
        }
        else if (response.data.data?.data && Array.isArray(response.data.data.data)) {
          data = response.data.data.data;
        }
      }
      // ✅ CRITICAL FIX: Normalize batch IDs to integers for consistent comparison
      data.forEach((batch) => {
        // Normalize batch data
        batch.id = parseInt(batch.id);
      });
      
      // Ensure attachments property exists and normalize IDs
      const normalizedBatches = data.map(batch => ({
        ...batch,
        id: parseInt(batch.id), // ✅ Ensure ID is integer
        attachments: Array.isArray(batch.attachments) ? batch.attachments : []
      }));
      
      // Sort batches: expired first, then by expiry date
      const sortedBatches = normalizedBatches.sort((a, b) => {
        if (a.is_expired && !b.is_expired) return -1;
        if (!a.is_expired && b.is_expired) return 1;
        
        const dateA = new Date(a.expiry_date);
        const dateB = new Date(b.expiry_date);
        return dateA - dateB;
      });
      setBatches(sortedBatches);
    } catch (err) {
      console.error('❌ Error fetching batches:', err);
      setError(err.response?.data?.message || err.message || 'Failed to fetch batches');
      setBatches([]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * ✅ Fetch reservation details for this item
   */
  const fetchReservations = async () => {
    if (!item?.id) return;
    
    try {
      setLoadingReservations(true);
      setReservationError(null);
      const response = await axiosInstance.get(`/api/inventory/items/${item.id}/reservations`);
      if (response.data.success) {
        const reservationData = response.data.data || [];
        const summaryData = response.data.summary || null;
        
        // ✅ CRITICAL FIX: Normalize batch_id to integer for consistent comparison
        const normalizedReservations = reservationData.map(reservation => ({
          ...reservation,
          batch_id: parseInt(reservation.batch_id) // ✅ Ensure batch_id is integer
        }));
        
        setReservations(normalizedReservations);
        setReservationSummary(summaryData);
        // ✅ LOG EACH RESERVATION BATCH DETAIL
        console.group('📋 Detailed Reservation Breakdown');
        normalizedReservations.forEach((reservation, index) => {
          // Log programs within this batch
          if (reservation.programs && reservation.programs.length > 0) {
            reservation.programs.forEach((program, pIndex) => {
              // Log each program detail to avoid unused variable lint error
              console.log(`Reservation ${index} - Program ${pIndex}:`, program);
            });
          }
        });
        console.groupEnd();
        
// ✅ VERIFY BATCH MATCHING
console.group('🔍 Batch ID Matching Verification');
normalizedReservations.forEach(reservation => {
  console.log(`Batch ID: ${reservation.batch_id}`);
});
console.groupEnd();
        
      } else {
        console.warn('⚠️ Reservations API returned success: false');
        setReservations([]);
        setReservationSummary(null);
      }
    } catch (err) {
      console.error('❌ Error fetching reservations:', err);
      console.error('❌ Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status
      });
      
      setReservationError(err.response?.data?.message || err.message || 'Failed to fetch reservations');
      setReservations([]);
      setReservationSummary(null);
    } finally {
      setLoadingReservations(false);
    }
  };

  /**
   * ✅ NEW: Get reservation info for a specific batch
   */
  const getReservationForBatch = (batchId) => {
    const normalizedBatchId = parseInt(batchId);
    const reservation = reservations.find(r => parseInt(r.batch_id) === normalizedBatchId);
    
    return reservation;
  };

  /**
   * ✅ NEW: Check if batch has reservations
   */
  const hasReservations = (batchId) => {
    return !!getReservationForBatch(batchId);
  };

  /**
   * ✅ NEW: Get total reserved quantity for a batch
   */
  const getReservedQuantity = (batchId) => {
    const reservation = getReservationForBatch(batchId);
    return reservation?.total_reserved || 0;
  };

  /**
   * Calculate total quantity across all batches
   */
  const getTotalQuantity = () => {
    return batches.reduce((sum, batch) => sum + (parseFloat(batch.current_balance) || 0), 0);
  };

  /**
   * Get total number of batches
   */
  const getTotalBatches = () => {
    return batches.length;
  };

  /**
   * Get count of active (non-expired) batches
   */
  const getActiveBatches = () => {
    return batches.filter(b => !b.is_expired).length;
  };

  /**
   * Calculate total inventory value
   */
  const getTotalValue = () => {
    return batches.reduce((sum, batch) => {
      const balance = parseFloat(batch.current_balance) || 0;
      const cost = parseFloat(batch.unit_cost) || 0;
      return sum + (balance * cost);
    }, 0);
  };

  /**
   * Get batches grouped by status
   */
  const getBatchesByStatus = () => {
    return {
      active: batches.filter(b => !b.is_expired),
      expired: batches.filter(b => b.is_expired)
    };
  };

  /**
   * Get total attachments count
   */
  const getTotalAttachments = () => {
    return batches.reduce((sum, batch) => {
      const attachments = batch.attachments;
      if (Array.isArray(attachments)) {
        return sum + attachments.length;
      }
      return sum;
    }, 0);
  };

  /**
   * Format date to readable string
   */
  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      console.error('Invalid date:', dateString);
      return '—';
    }
  };

  /**
   * Format date with time
   */
  const formatDateTime = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      console.error('Invalid date:', dateString);
      return '—';
    }
  };

  /**
   * Get unit display format
   */
  const getUnitDisplay = (unit) => {
    const unitMap = {
      kg: 'kg',
      g: 'g',
      lb: 'lb',
      bag: 'bag',
      sack: 'sack',
      liter: 'L',
      ml: 'mL',
      can: 'can',
      bottle: 'bottle',
      piece: 'pcs',
      set: 'set',
      roll: 'roll',
      meter: 'm',
      php: 'PHP',
      tablet: 'tablet',
      capsule: 'capsule',
      vial: 'vial',
      ampule: 'ampule',
      box: 'box',
      pack: 'pack'
    };
    return unitMap[unit] || unit || 'units';
  };

  /**
   * Calculate days until expiry
   */
  const getDaysUntilExpiry = (expiryDate) => {
    if (!expiryDate) return null;
    
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const expiry = new Date(expiryDate);
      expiry.setHours(0, 0, 0, 0);
      const diffTime = expiry - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return diffDays;
    } catch (e) {
      console.error('Error calculating days until expiry:', e);
      return null;
    }
  };

  /**
   * Get expiry status color and label
   */
  const getExpiryStatus = (expiryDate) => {
    const days = getDaysUntilExpiry(expiryDate);
    
    if (days === null) {
      return { 
        label: 'No Expiry', 
        color: '#6b7280', 
        bgColor: '#f3f4f6',
        status: 'active' 
      };
    }
    
    if (days < 0) {
      return { 
        label: 'Expired', 
        color: '#dc2626', 
        bgColor: '#fee2e2',
        status: 'expired' 
      };
    }
    
    if (days <= 30) {
      return { 
        label: `${days}d left`, 
        color: '#f59e0b', 
        bgColor: '#fef3c7',
        status: 'warning' 
      };
    }
    
    if (days <= 90) {
      return { 
        label: `${days}d left`, 
        color: '#eab308', 
        bgColor: '#fef9c3',
        status: 'warning' 
      };
    }
    
    return { 
      label: 'Active', 
      color: '#10b981', 
      bgColor: '#d1fae5',
      status: 'active' 
    };
  };

  /**
   * Get status color for item status
   */
  const getItemStatusColor = (status) => {
    const statusColors = {
      allocated: { color: '#2563eb', bgColor: '#dbeafe', label: 'Allocated' },
      pending: { color: '#f59e0b', bgColor: '#fef3c7', label: 'Pending' },
      out_for_delivery: { color: '#f59e0b', bgColor: '#fef3c7', label: 'Out for Delivery' },
      distributed: { color: '#10b981', bgColor: '#d1fae5', label: 'Delivered' },
      unclaimed: { color: '#ef4444', bgColor: '#fee2e2', label: 'Unclaimed' },
      cancelled: { color: '#6b7280', bgColor: '#f3f4f6', label: 'Cancelled' },
    };
    
    return statusColors[status] || { color: '#6b7280', bgColor: '#f3f4f6', label: status };
  };

  /**
   * Handle batch selection
   */
  const handleSelectBatch = (batch) => {
    setSelectedBatch(batch);
  };

  /**
   * Handle showing images
   */
  const handleShowImages = (batch) => {
    setSelectedBatch(batch);
    setShowImages(true);
  };

  /**
   * Handle closing images modal
   */
  const handleCloseImages = () => {
    setShowImages(false);
  };

  /**
   * Refresh batches data
   */
  const refreshBatches = () => {
    fetchBatches();
  };

  /**
   * Refresh reservations data
   */
  const refreshReservations = () => {
    fetchReservations();
  };

  /**
   * Refresh all data
   */
  const refreshAll = () => {
    fetchBatches();
    fetchReservations();
  };

  return {
    // State
    batches,
    reservations,
    reservationSummary,
    loading,
    loadingReservations,
    error,
    reservationError,
    selectedBatch,
    showImages,
    
    // Calculations
    totalQuantity: getTotalQuantity(),
    totalBatches: getTotalBatches(),
    activeBatches: getActiveBatches(),
    totalValue: getTotalValue(),
    totalAttachments: getTotalAttachments(),
    batchesByStatus: getBatchesByStatus(),
    
    // ✅ NEW: Reservation helpers
    getReservationForBatch,
    hasReservations,
    getReservedQuantity,
    
    // Utility functions
    formatDate,
    formatDateTime,
    getUnitDisplay,
    getDaysUntilExpiry,
    getExpiryStatus,
    getItemStatusColor,
    
    // Actions
    handleSelectBatch,
    handleShowImages,
    handleCloseImages,
    refreshBatches,
    refreshReservations,
    refreshAll,
    setSelectedBatch,
    setShowImages
  };
};