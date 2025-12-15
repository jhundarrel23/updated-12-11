/* eslint-disable consistent-return */
import { useState, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';

/**
 * Custom hook for managing distribution history and analytics
 * Handles program-wide history, statistics, and timeline tracking
 */
const useDistributionHistory = () => {
  // ═══════════════════════════════════════════════════════════
  //  PROGRAM DISTRIBUTION HISTORY STATE
  // ═══════════════════════════════════════════════════════════
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  
  // ═══════════════════════════════════════════════════════════
  //  OVERALL STATISTICS STATE
  // ═══════════════════════════════════════════════════════════
  const [statistics, setStatistics] = useState(null);
  const [statisticsLoading, setStatisticsLoading] = useState(false);
  const [statisticsError, setStatisticsError] = useState(null);
  
  // ═══════════════════════════════════════════════════════════
  //  FILTERS & PAGINATION STATE
  // ═══════════════════════════════════════════════════════════
  const [filters, setFilters] = useState({
    beneficiaryName: '',
    status: 'all', // all, distributed, pending, unclaimed, cancelled
    dateFrom: null,
    dateTo: null,
  });

  // ═══════════════════════════════════════════════════════════
  //  FETCH PROGRAM DISTRIBUTION HISTORY
  // ═══════════════════════════════════════════════════════════
  const fetchDistributionHistory = useCallback(async (programId) => {
    if (!programId) {
      setHistoryError('Program ID is required');
      return { success: false, error: 'Program ID is required' };
    }

    try {
      setHistoryLoading(true);
      setHistoryError(null);
      
      console.log('📊 Fetching distribution history for program:', programId);
      
      const response = await axiosInstance.get(
        `/api/subsidy-programs/${programId}/distribution-history`
      );
      
      console.log('✅ History data received:', response.data);
      
      setHistoryData(response.data.data);
      
      return { 
        success: true, 
        data: response.data.data 
      };
      
    } catch (err) {
      console.error('❌ Error fetching distribution history:', err);
      
      let errorMessage = 'Failed to load distribution history';
      
      if (err.response) {
        errorMessage = err.response.data?.message || errorMessage;
      } else if (err.request) {
        errorMessage = 'Cannot connect to server. Please check your internet connection.';
      }
      
      setHistoryError(errorMessage);
      
      return { 
        success: false, 
        error: errorMessage 
      };
      
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // ═══════════════════════════════════════════════════════════
  //  FETCH OVERALL DISTRIBUTION STATISTICS
  // ═══════════════════════════════════════════════════════════
  const fetchStatistics = useCallback(async () => {
    try {
      setStatisticsLoading(true);
      setStatisticsError(null);
      
      console.log('📈 Fetching distribution statistics...');
      
      const response = await axiosInstance.get(
        '/api/subsidy-programs/statistics/distribution-summary'
      );
      
      console.log('✅ Statistics received:', response.data);
      
      setStatistics(response.data.statistics);
      
      return { 
        success: true, 
        data: response.data.statistics 
      };
      
    } catch (err) {
      console.error('❌ Error fetching statistics:', err);
      
      let errorMessage = 'Failed to load statistics';
      
      if (err.response) {
        errorMessage = err.response.data?.message || errorMessage;
      } else if (err.request) {
        errorMessage = 'Cannot connect to server. Please check your internet connection.';
      }
      
      setStatisticsError(errorMessage);
      
      return { 
        success: false, 
        error: errorMessage 
      };
      
    } finally {
      setStatisticsLoading(false);
    }
  }, []);

  // ═══════════════════════════════════════════════════════════
  //  FILTER HISTORY DATA (CLIENT-SIDE)
  // ═══════════════════════════════════════════════════════════
  const getFilteredBeneficiaries = useCallback(() => {
    if (!historyData?.beneficiaries) return [];

    let filtered = [...historyData.beneficiaries];

    // Filter by beneficiary name
    if (filters.beneficiaryName) {
      const searchTerm = filters.beneficiaryName.toLowerCase();
      filtered = filtered.filter(b => 
        b.full_name.toLowerCase().includes(searchTerm) ||
        b.rsbsa_number.toLowerCase().includes(searchTerm)
      );
    }

    // Filter by status
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.map(b => ({
        ...b,
        items: b.items.filter(item => item.status === filters.status)
      })).filter(b => b.items.length > 0);
    }

    // Filter by date range
    if (filters.dateFrom || filters.dateTo) {
      filtered = filtered.map(b => ({
        ...b,
        items: b.items.filter(item => {
          if (!item.distributed_at) return false;
          
          const itemDate = new Date(item.distributed_at);
          const fromDate = filters.dateFrom ? new Date(filters.dateFrom) : null;
          const toDate = filters.dateTo ? new Date(filters.dateTo) : null;
          
          if (fromDate && itemDate < fromDate) return false;
          if (toDate && itemDate > toDate) return false;
          
          return true;
        })
      })).filter(b => b.items.length > 0);
    }

    return filtered;
  }, [historyData, filters]);

  // ═══════════════════════════════════════════════════════════
  //  FILTER TIMELINE EVENTS
  // ═══════════════════════════════════════════════════════════
  const getFilteredTimeline = useCallback(() => {
    if (!historyData?.program_timeline) return [];

    let filtered = [...historyData.program_timeline];

    // Filter by beneficiary name
    if (filters.beneficiaryName) {
      const searchTerm = filters.beneficiaryName.toLowerCase();
      filtered = filtered.filter(event => 
        event.beneficiary_name.toLowerCase().includes(searchTerm)
      );
    }

    // Filter by status
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(event => 
        event.movement_status === filters.status
      );
    }

    // Filter by date range
    if (filters.dateFrom || filters.dateTo) {
      filtered = filtered.filter(event => {
        const eventDate = new Date(event.occurred_at);
        const fromDate = filters.dateFrom ? new Date(filters.dateFrom) : null;
        const toDate = filters.dateTo ? new Date(filters.dateTo) : null;
        
        if (fromDate && eventDate < fromDate) return false;
        if (toDate && eventDate > toDate) return false;
        
        return true;
      });
    }

    return filtered;
  }, [historyData, filters]);

  // ═══════════════════════════════════════════════════════════
  //  UPDATE FILTERS
  // ═══════════════════════════════════════════════════════════
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters
    }));
  }, []);

  // ═══════════════════════════════════════════════════════════
  //  RESET FILTERS
  // ═══════════════════════════════════════════════════════════
  const resetFilters = useCallback(() => {
    setFilters({
      beneficiaryName: '',
      status: 'all',
      dateFrom: null,
      dateTo: null,
    });
  }, []);

  // ═══════════════════════════════════════════════════════════
  //  CLEAR HISTORY DATA
  // ═══════════════════════════════════════════════════════════
  const clearHistory = useCallback(() => {
    setHistoryData(null);
    setHistoryError(null);
  }, []);

  // ═══════════════════════════════════════════════════════════
  //  EXPORT DATA AS CSV (HELPER)
  // ═══════════════════════════════════════════════════════════
  const exportToCSV = useCallback(() => {
    if (!historyData) {
      console.warn('No history data to export');
      return;
    }

    try {
      const csvRows = [];
      
      // Headers
      csvRows.push([
        'Program',
        'Beneficiary Name',
        'RSBSA Number',
        'Barangay',
        'Item Name',
        'Quantity',
        'Unit',
        'Status',
        'Distributed At',
        'Distributed By',
        'Attempts'
      ].join(','));

      // Data rows
      historyData.beneficiaries.forEach(beneficiary => {
        beneficiary.items.forEach(item => {
          csvRows.push([
            historyData.program.title,
            beneficiary.full_name,
            beneficiary.rsbsa_number,
            beneficiary.barangay || 'N/A',
            item.item_name,
            item.quantity,
            item.unit,
            item.status,
            item.distributed_at || 'Not yet distributed',
            item.distributed_by || 'N/A',
            item.attempt_count || 0
          ].join(','));
        });
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `distribution-history-${historyData.program.id}-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log('✅ CSV exported successfully');
      return { success: true };
      
    } catch (err) {
      console.error('❌ Error exporting CSV:', err);
      return { success: false, error: 'Failed to export CSV' };
    }
  }, [historyData]);

  // ═══════════════════════════════════════════════════════════
  //  CALCULATE CUSTOM STATISTICS FROM HISTORY
  // ═══════════════════════════════════════════════════════════
  const getCustomStats = useCallback(() => {
    if (!historyData) return null;

    const filtered = getFilteredBeneficiaries();
    
    let totalItems = 0;
    let distributedItems = 0;
    let totalValue = 0;
    let totalAttempts = 0;

    filtered.forEach(beneficiary => {
      beneficiary.items.forEach(item => {
        totalItems++;
        if (item.status === 'distributed') {
          distributedItems++;
          totalValue += item.total_value || 0;
        }
        totalAttempts += item.attempt_count || 0;
      });
    });

    return {
      totalItems,
      distributedItems,
      pendingItems: totalItems - distributedItems,
      totalValue,
      totalAttempts,
      averageAttemptsPerItem: totalItems > 0 ? (totalAttempts / totalItems).toFixed(2) : 0,
      successRate: totalItems > 0 ? ((distributedItems / totalItems) * 100).toFixed(2) : 0,
    };
  }, [historyData, getFilteredBeneficiaries]);

  // ═══════════════════════════════════════════════════════════
  //  RETURN HOOK API
  // ═══════════════════════════════════════════════════════════
  return {
    // Distribution History
    historyData,
    historyLoading,
    historyError,
    fetchDistributionHistory,
    clearHistory,
    
    // Statistics
    statistics,
    statisticsLoading,
    statisticsError,
    fetchStatistics,
    
    // Filters
    filters,
    updateFilters,
    resetFilters,
    getFilteredBeneficiaries,
    getFilteredTimeline,
    
    // Helpers
    exportToCSV,
    getCustomStats,
    
    // Computed values
    hasHistory: !!historyData,
    hasStatistics: !!statistics,
  };
};

export default useDistributionHistory;  