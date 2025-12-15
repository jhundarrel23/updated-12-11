import { useState, useEffect, useCallback, useRef } from 'react';
import axiosInstance from '../../../api/axiosInstance';

/**
 * Enhanced hook for transaction history with comprehensive distribution tracking
 * FIXED: Matches corrected controller behavior
 */
const useTransactionHistory = (initialFilters = {}) => {
  // State management
  const [historyData, setHistoryData] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
    from: 0,
    to: 0
  });
  
  const [statistics, setStatistics] = useState({
    total_transactions: 0,
    stock_in_count: 0,
    stock_out_count: 0,
    distribution_count: 0,
    total_value_in: 0,
    total_value_out: 0,
    net_value: 0,
    pending_count: 0,
    approved_count: 0,
    rejected_count: 0,
    completed_count: 0,
    distribution_breakdown: {
      total_distributions: 0,
      allocated: 0,
      out_for_delivery: 0,
      delivered: 0,
      unclaimed: 0,
      returned: 0,
      pending_verification: 0,
      verified_returns: 0,
      cancelled: 0
    }
  });
  
  const [filterOptions, setFilterOptions] = useState({
    inventories: [],
    batches: [],
    coordinators: [],
    programs: [],
    locations: [],
    movement_types: [],
    transaction_types: [],
    statuses: [],
    movement_statuses: []
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const filtersRef = useRef(initialFilters);

  useEffect(() => {
    filtersRef.current = initialFilters;
  }, [initialFilters]);

  /**
   * Fetch transaction history with filters and pagination
   */
  const fetchHistory = useCallback(async (customFilters = {}, page = 1, perPage = 20) => {
    setLoading(true);
    setError(null);
    
    try {
      const params = {
        ...filtersRef.current,
        ...customFilters,
        page,
        per_page: perPage,
        include_distribution: true // Always include distribution data
      };
      
      // Remove empty values
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null || params[key] === undefined) {
          delete params[key];
        }
      });
      
      console.log('📊 Fetching transaction history:', params);
      
      const response = await axiosInstance.get('/api/inventory/stocks/history', { params });
      
      if (response.data && response.data.success) {
        const { data, pagination: paginationData, statistics: statsData } = response.data;
        
        const historyArray = Array.isArray(data) ? data : [];
        
        console.log(`✅ Loaded ${historyArray.length} transactions`);
        console.log('Sample record:', historyArray[0]); // Debug first record
        
        setHistoryData(historyArray);
        
        if (paginationData) {
          setPagination({
            current_page: paginationData.current_page || 1,
            last_page: paginationData.last_page || 1,
            per_page: paginationData.per_page || 20,
            total: paginationData.total || 0,
            from: paginationData.from || 0,
            to: paginationData.to || 0
          });
        }
        
        if (statsData) {
          setStatistics({
            total_transactions: statsData.total_transactions || 0,
            stock_in_count: statsData.stock_in_count || 0,
            stock_out_count: statsData.stock_out_count || 0,
            distribution_count: statsData.distribution_count || 0,
            total_value_in: statsData.total_value_in || 0,
            total_value_out: statsData.total_value_out || 0,
            net_value: statsData.net_value || 0,
            pending_count: statsData.pending_count || 0,
            approved_count: statsData.approved_count || 0,
            rejected_count: statsData.rejected_count || 0,
            completed_count: statsData.completed_count || 0,
            distribution_breakdown: statsData.distribution_breakdown || {
              total_distributions: 0,
              allocated: 0,
              out_for_delivery: 0,
              delivered: 0,
              unclaimed: 0,
              returned: 0,
              pending_verification: 0,
              verified_returns: 0,
              cancelled: 0
            }
          });
        }
        
        return { success: true, data: historyArray };
      }
      
      throw new Error('Invalid response format');
      
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch transaction history';
      setError(errorMessage);
      console.error('❌ Error fetching history:', err);
      console.error('Error details:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message
      });
      setHistoryData([]);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch filter options for dropdowns
   */
  const fetchFilterOptions = useCallback(async () => {
    try {
      console.log('📋 Fetching filter options...');
      
      const response = await axiosInstance.get('/api/inventory/stocks/filter-options');
      
      if (response.data && response.data.success) {
        setFilterOptions(response.data.filters || {});
        console.log('✅ Filter options loaded');
      }
    } catch (err) {
      console.error('❌ Error fetching filter options:', err);
    }
  }, []);

  /**
   * Get distribution flow for specific item
   */
  const fetchDistributionFlow = useCallback(async (itemId) => {
    try {
      console.log(`🔍 Fetching distribution flow for item ${itemId}...`);
      
      const response = await axiosInstance.get(`/api/inventory/stocks/distribution-flow/${itemId}`);
      
      if (response.data && response.data.success) {
        console.log('✅ Distribution flow loaded');
        return { success: true, data: response.data.data };
      }
      
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching distribution flow:', err);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * Get pending verifications
   */
  const fetchPendingVerifications = useCallback(async () => {
    try {
      console.log('⏳ Fetching pending verifications...');
      
      const response = await axiosInstance.get('/api/inventory/stocks/pending-verifications');
      
      if (response.data && response.data.success) {
        console.log(`✅ Found ${response.data.count} pending verifications`);
        return { success: true, data: response.data.data, count: response.data.count };
      }
      
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching pending verifications:', err);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * Export to CSV
   */
  const exportToCSV = useCallback(async (customFilters = {}) => {
    try {
      const params = {
        ...filtersRef.current,
        ...customFilters
      };
      
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null || params[key] === undefined) {
          delete params[key];
        }
      });
      
      console.log('📥 Exporting to CSV...');
      
      const response = await axiosInstance.get('/api/inventory/stocks/export', {
        params,
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `inventory-history-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      console.log('✅ CSV exported successfully');
      return { success: true };
    } catch (err) {
      console.error('❌ Error exporting CSV:', err);
      return { success: false, error: err.message };
    }
  }, []);

  /**
   * Refresh with current filters
   */
  const refreshHistory = useCallback(() => {
    return fetchHistory({}, pagination.current_page, pagination.per_page);
  }, [fetchHistory, pagination.current_page, pagination.per_page]);

  /**
   * Change page
   */
  const changePage = useCallback((newPage) => {
    return fetchHistory({}, newPage, pagination.per_page);
  }, [fetchHistory, pagination.per_page]);

  /**
   * Change items per page
   */
  const changePerPage = useCallback((newPerPage) => {
    return fetchHistory({}, 1, newPerPage);
  }, [fetchHistory]);

  /**
   * Apply filters
   */
  const applyFilters = useCallback((newFilters) => {
    filtersRef.current = { ...filtersRef.current, ...newFilters };
    return fetchHistory(newFilters, 1, pagination.per_page);
  }, [fetchHistory, pagination.per_page]);

  /**
   * Clear all filters
   */
  const clearFilters = useCallback(() => {
    filtersRef.current = {};
    return fetchHistory({}, 1, pagination.per_page);
  }, [fetchHistory, pagination.per_page]);

  // Initial fetch on mount
  useEffect(() => {
    console.log('🚀 Initializing transaction history hook...');
    fetchHistory();
    fetchFilterOptions();
  }, []); 

  return {
    // Data
    historyData,
    pagination,
    statistics,
    filterOptions,
    
    // State
    loading,
    error,
    
    // Actions
    fetchHistory,
    refreshHistory,
    changePage,
    changePerPage,
    applyFilters,
    clearFilters,
    fetchFilterOptions,
    fetchDistributionFlow,
    fetchPendingVerifications,
    exportToCSV
  };
};

export default useTransactionHistory;