import { useState, useEffect } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Custom hook for managing item overview modal state and data
 * Handles fetching batches, calculating totals, and formatting data
 */
export const useItemOverviewModal = (item) => {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [showImages, setShowImages] = useState(false);

  // Fetch batches when item changes
  useEffect(() => {
    if (item?.id) {
      fetchBatches();
    } else {
      // Reset state when item is null
      setBatches([]);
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
      params.append('with', 'location,attachments'); // Include relationships
      
      const response = await axiosInstance.get(`/api/inventory/batches?${params.toString()}`);
      // Handle paginated response
      let data = [];
      if (response.data) {
        if (Array.isArray(response.data)) {
          data = response.data;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          // Paginated response
          data = response.data.data;
        } else if (response.data.data && Array.isArray(response.data.data.data)) {
          // Nested paginated response
          data = response.data.data.data;
        }
      }
      
      // Debug: Log batch data to see attachments
      console.log('Batches data received:', data);
      data.forEach((batch, index) => {
        console.log(`Batch ${index + 1} (${batch.batch_number}):`, {
          id: batch.id,
          attachments: batch.attachments,
          attachmentsCount: Array.isArray(batch.attachments) ? batch.attachments.length : 'not an array',
          attachmentsType: typeof batch.attachments
        });
      });
      
      // Sort batches: expired first, then by expiry date
      const sortedBatches = data.sort((a, b) => {
        if (a.is_expired && !b.is_expired) return -1;
        if (!a.is_expired && b.is_expired) return 1;
        
        const dateA = new Date(a.expiry_date);
        const dateB = new Date(b.expiry_date);
        return dateA - dateB;
      });
      
      setBatches(sortedBatches);
    } catch (err) {
      console.error('Error fetching batches:', err);
      setError(err.message || 'Failed to fetch batches');
      setBatches([]);
    } finally {
      setLoading(false);
    }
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
      return sum + (batch.attachments?.length || 0);
    }, 0);
  };

  /**
   * Format date to readable string
   */
  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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
    
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };

  /**
   * Get expiry status color and label
   */
  const getExpiryStatus = (expiryDate) => {
    const days = getDaysUntilExpiry(expiryDate);
    
    if (days === null) {
      return { label: 'No Expiry', color: 'default', bgColor: '#f3f4f6' };
    }
    
    if (days < 0) {
      return { label: 'Expired', color: '#dc2626', bgColor: '#fee2e2' };
    }
    
    if (days <= 30) {
      return { label: 'Expires Soon', color: '#f59e0b', bgColor: '#fef3c7' };
    }
    
    if (days <= 90) {
      return { label: 'Expiring', color: '#eab308', bgColor: '#fef9c3' };
    }
    
    return { label: 'Active', color: '#10b981', bgColor: '#d1fae5' };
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

  return {
    // State
    batches,
    loading,
    error,
    selectedBatch,
    showImages,
    
    // Calculations
    totalQuantity: getTotalQuantity(),
    totalBatches: getTotalBatches(),
    activeBatches: getActiveBatches(),
    totalValue: getTotalValue(),
    totalAttachments: getTotalAttachments(),
    batchesByStatus: getBatchesByStatus(),
    
    // Utility functions
    formatDate,
    getUnitDisplay,
    getDaysUntilExpiry,
    getExpiryStatus,
    
    // Actions
    handleSelectBatch,
    handleShowImages,
    handleCloseImages,
    refreshBatches,
    setSelectedBatch,
    setShowImages
  };
};