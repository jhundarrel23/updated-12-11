/* eslint-disable no-unused-vars */
/* eslint-disable camelcase */
import { useState, useEffect, useCallback, useRef } from 'react';
import axiosInstance from '../../../../api/axiosInstance';
/**
 * Enhanced hook for Inventory Analytics Dashboard
 * ✅ UPDATED: Now uses all analytics endpoints
 */
const useSummaryReports = (initialTimeRange = 30) => {
  // State Management
  const [timeRange, setTimeRange] = useState(initialTimeRange);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  // Dashboard Data State
  const [summary, setSummary] = useState(null);
  const [stockLevels, setStockLevels] = useState([]);
  const [recentMovements, setRecentMovements] = useState([]);
  const [graphData, setGraphData] = useState(null);
  const [locationDistribution, setLocationDistribution] = useState({});
  const [expiringItems, setExpiringItems] = useState([]);
  const [stockStatus, setStockStatus] = useState({
    in_stock: 0,
    low_stock: 0,
    out_of_stock: 0
  });
  // Additional Analytics State
  const [trends, setTrends] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [stockLevelsSummary, setStockLevelsSummary] = useState([]);
  const [transactionTypes, setTransactionTypes] = useState([]);
  const timeRangeRef = useRef(initialTimeRange);
  useEffect(() => {
    timeRangeRef.current = timeRange;
  }, [timeRange]);
  /**
   * Fetch complete dashboard data (all analytics at once)
   * ✅ NEW: Using /api/inventory/analytics/dashboard
   */
  const fetchDashboardData = useCallback(async (customTimeRange = null) => {
    setLoading(true);
    setError(null);
    try {
      const currentTimeRange = customTimeRange || timeRangeRef.current;
      console.log(`📊 Fetching complete dashboard data (${currentTimeRange} days)...`);
      const response = await axiosInstance.get('/api/inventory/analytics/dashboard', {
        params: { time_range: currentTimeRange }
      });
      if (response.data && response.data.success) {
        const { summary: summaryData, trends: trendsData, top_items, expiring_soon, stock_levels } = response.data.data;
        console.log('✅ Dashboard data loaded successfully');
        // Set all data
        setSummary(summaryData || null);
        setTrends(Array.isArray(trendsData) ? trendsData : []);
        setTopItems(Array.isArray(top_items) ? top_items : []);
        setExpiringItems(Array.isArray(expiring_soon) ? expiring_soon : []);
        setStockLevelsSummary(Array.isArray(stock_levels) ? stock_levels : []);
        
        setLastUpdated(new Date());
        return { success: true, data: response.data.data };
      }
      throw new Error(response.data?.message || 'Invalid response format');
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch dashboard data';
      setError(errorMessage);
      console.error('❌ Error fetching dashboard data:', err);
      // Reset data on error
      setSummary(null);
      setTrends([]);
      setTopItems([]);
      setExpiringItems([]);
      setStockLevelsSummary([]);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);
  /**
   * Fetch stock levels with locations (main view)
   * ✅ EXISTING: /api/inventory/analytics/stock-levels-with-locations
   */
  const fetchStockLevelsWithLocations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('📊 Fetching stock levels with locations...');
      const response = await axiosInstance.get('/api/inventory/analytics/stock-levels-with-locations');
      if (response.data && response.data.success) {
        const { stock_levels, recent_movements, graph_data, summary: summaryData } = response.data.data;
        console.log('✅ Stock levels loaded successfully');
        // Set stock levels
        setStockLevels(Array.isArray(stock_levels) ? stock_levels : []);
        
        // Set recent movements
        setRecentMovements(Array.isArray(recent_movements) ? recent_movements : []);
        
        // Set summary
        setSummary(summaryData || null);
        
        // Set graph data
        setGraphData(graph_data || null);
        
        // Extract location distribution
        if (graph_data?.location_distribution) {
          setLocationDistribution(graph_data.location_distribution);
        }
        
        // Extract stock status
        if (graph_data?.stock_status) {
          setStockStatus({
            in_stock: graph_data.stock_status.in_stock || 0,
            low_stock: graph_data.stock_status.low_stock || 0,
            out_of_stock: graph_data.stock_status.out_of_stock || 0
          });
        }
        
        // Extract expiring items
        if (graph_data?.expiry_data) {
          setExpiringItems(Array.isArray(graph_data.expiry_data) ? graph_data.expiry_data : []);
        }
        
        setLastUpdated(new Date());
        return { success: true, data: response.data.data };
      }
      throw new Error(response.data?.message || 'Invalid response format');
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch stock levels';
      setError(errorMessage);
      console.error('❌ Error fetching stock levels:', err);
      // Reset data on error
      setStockLevels([]);
      setRecentMovements([]);
      setSummary(null);
      setGraphData(null);
      setLocationDistribution({});
      setStockStatus({ in_stock: 0, low_stock: 0, out_of_stock: 0 });
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);
  /**
   * Fetch summary statistics
   * ✅ NEW: /api/inventory/analytics/summary
   */
  const fetchSummary = useCallback(async () => {
    try {
      console.log('📊 Fetching summary statistics...');
      const response = await axiosInstance.get('/api/inventory/analytics/summary');
      if (response.data && response.data.success) {
        console.log('✅ Summary loaded');
        setSummary(response.data.data);
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching summary:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Fetch movement trends
   * ✅ NEW: /api/inventory/analytics/trends
   */
  const fetchTrends = useCallback(async (customTimeRange = null) => {
    try {
      const currentTimeRange = customTimeRange || timeRangeRef.current;
      console.log(`📈 Fetching trends (${currentTimeRange} days)...`);
      const response = await axiosInstance.get('/api/inventory/analytics/trends', {
        params: { time_range: currentTimeRange }
      });
      if (response.data && response.data.success) {
        console.log('✅ Trends loaded');
        setTrends(Array.isArray(response.data.data) ? response.data.data : []);
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching trends:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Fetch top items
   * ✅ NEW: /api/inventory/analytics/top-items
   */
  const fetchTopItems = useCallback(async () => {
    try {
      console.log('🏆 Fetching top items...');
      const response = await axiosInstance.get('/api/inventory/analytics/top-items');
      if (response.data && response.data.success) {
        console.log('✅ Top items loaded');
        setTopItems(Array.isArray(response.data.data) ? response.data.data : []);
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching top items:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Fetch expiring items
   * ✅ NEW: /api/inventory/analytics/expiring-soon
   */
  const fetchExpiringSoon = useCallback(async () => {
    try {
      console.log('⚠️ Fetching expiring items...');
      const response = await axiosInstance.get('/api/inventory/analytics/expiring-soon');
      if (response.data && response.data.success) {
        console.log('✅ Expiring items loaded');
        setExpiringItems(Array.isArray(response.data.data) ? response.data.data : []);
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching expiring items:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Fetch stock levels summary
   * ✅ NEW: /api/inventory/analytics/stock-levels
   */
  const fetchStockLevelsSummary = useCallback(async () => {
    try {
      console.log('📦 Fetching stock levels summary...');
      const response = await axiosInstance.get('/api/inventory/analytics/stock-levels');
      if (response.data && response.data.success) {
        console.log('✅ Stock levels summary loaded');
        setStockLevelsSummary(Array.isArray(response.data.data) ? response.data.data : []);
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching stock levels summary:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Fetch transaction types
   * ✅ NEW: /api/inventory/analytics/transaction-types
   */
  const fetchTransactionTypes = useCallback(async (customTimeRange = null) => {
    try {
      const currentTimeRange = customTimeRange || timeRangeRef.current;
      console.log(`📋 Fetching transaction types (${currentTimeRange} days)...`);
      const response = await axiosInstance.get('/api/inventory/analytics/transaction-types', {
        params: { time_range: currentTimeRange }
      });
      if (response.data && response.data.success) {
        console.log('✅ Transaction types loaded');
        setTransactionTypes(Array.isArray(response.data.data) ? response.data.data : []);
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching transaction types:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Fetch batch movement history
   * ✅ EXISTING: /api/inventory/analytics/batch-movement-history/{id}
   */
  const fetchBatchHistory = useCallback(async (batchId) => {
    try {
      console.log(`📜 Fetching batch history for: ${batchId}`);
      const response = await axiosInstance.get(`/api/inventory/analytics/batch-movement-history/${batchId}`);
      if (response.data && response.data.success) {
        console.log('✅ Batch history loaded');
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching batch history:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Get analytics graph data
   * ✅ EXISTING: /api/inventory/analytics/graph-data
   */
  const fetchGraphData = useCallback(async (type = 'overview', id = null) => {
    try {
      const params = { type };
      if (id) params.id = id;
      console.log('📈 Fetching graph data:', params);
      const response = await axiosInstance.get('/api/inventory/analytics/graph-data', { params });
      if (response.data && response.data.success) {
        console.log('✅ Graph data loaded');
        return { success: true, data: response.data.data };
      }
      throw new Error('Invalid response format');
    } catch (err) {
      console.error('❌ Error fetching graph data:', err);
      return { success: false, error: err.message };
    }
  }, []);
  /**
   * Record stock movement
   * ✅ EXISTING: /api/inventory/analytics/record-stock-movement
   */
  const recordStockMovement = useCallback(async (movementData) => {
    try {
      console.log('📝 Recording stock movement:', movementData);
      const response = await axiosInstance.post('/api/inventory/analytics/record-stock-movement', movementData);
      if (response.data && response.data.success) {
        console.log('✅ Stock movement recorded');
        // Refresh main data after recording
        await fetchStockLevelsWithLocations();
        return { success: true, data: response.data };
      }
      throw new Error(response.data?.message || 'Failed to record movement');
    } catch (err) {
      console.error('❌ Error recording stock movement:', err);
      return { success: false, error: err.response?.data?.message || err.message };
    }
  }, [fetchStockLevelsWithLocations]);
  /**
   * Refresh all dashboard data
   */
  const refresh = useCallback(async () => {
    console.log('🔄 Refreshing all dashboard data...');
    
    // Fetch main stock levels view
    await fetchStockLevelsWithLocations();
    
    // Optionally fetch other analytics
    // await fetchSummary();
    // await fetchTrends();
    // await fetchTopItems();
    // await fetchExpiringSoon();
    
    return { success: true };
  }, [fetchStockLevelsWithLocations]);
  /**
   * Refresh complete dashboard (all endpoints)
   */
  const refreshCompleteDashboard = useCallback(async () => {
    console.log('🔄 Refreshing complete dashboard...');
    return fetchDashboardData();
    
  }, [fetchDashboardData]);
  /**
   * Update time range and refetch data
   */
  const updateTimeRange = useCallback((newTimeRange) => {
    console.log(`⏱️ Updating time range to ${newTimeRange} days`);
    setTimeRange(newTimeRange);
    return fetchDashboardData(newTimeRange);
  }, [fetchDashboardData]);
  /**
   * Format currency helper
   */
  const formatCurrency = useCallback((value) => {
    if (!value || value === 0) return '₱0.00';
    const numValue = typeof value === 'string' ? parseFloat(value.replace(/[₱,]/g, '')) : value;
    return `₱${numValue.toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }, []);
  /**
   * Format number helper
   */
  const formatNumber = useCallback((value, decimals = 0) => {
    if (!value || value === 0) return '0';
    const numValue = typeof value === 'string' ? parseFloat(value.replace(/,/g, '')) : value;
    return numValue.toLocaleString('en-PH', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }, []);
  /**
   * Format percentage helper
   */
  const formatPercentage = useCallback((value) => {
    if (!value || value === 0) return '0%';
    return `${parseFloat(value).toFixed(2)}%`;
  }, []);
  /**
   * Get critical stock items (out of stock or low stock)
   */
  const getCriticalStockItems = useCallback(() => {
    return stockLevels.filter(item => 
      item.is_batch_row && (item.status === 'out_of_stock' || item.status === 'low_stock')
    );
  }, [stockLevels]);
  /**
   * Get low stock items
   */
  const getLowStockItems = useCallback(() => {
    return stockLevels.filter(item => 
      item.is_batch_row && item.status === 'low_stock'
    );
  }, [stockLevels]);
  /**
   * Get out of stock items
   */
  const getOutOfStockItems = useCallback(() => {
    return stockLevels.filter(item => 
      item.is_batch_row && item.status === 'out_of_stock'
    );
  }, [stockLevels]);
  /**
   * Get expiring items by urgency level
   */
  const getExpiringByUrgency = useCallback((urgencyLevel) => {
    return expiringItems.filter(item => {
      if (urgencyLevel === 'critical') return item.days_until_expiry <= 7;
      if (urgencyLevel === 'warning') return item.days_until_expiry > 7 && item.days_until_expiry <= 30;
      if (urgencyLevel === 'normal') return item.days_until_expiry > 30;
      return false;
    });
  }, [expiringItems]);
  /**
   * Get critical expiring items (≤7 days)
   */
  const getCriticalExpiringItems = useCallback(() => {
    return expiringItems.filter(item => item.urgency === 'critical' || item.days_until_expiry <= 7);
  }, [expiringItems]);
  /**
   * Get statistics summary
   */
  const getStatistics = useCallback(() => {
    const totalBatches = stockLevels.filter(item => item.is_batch_row).length;
    const activeBatches = stockLevels.filter(item => 
      item.is_batch_row && item.status === 'in_stock'
    ).length;
    const lowStockBatches = stockLevels.filter(item => 
      item.is_batch_row && item.status === 'low_stock'
    ).length;
    const outOfStockBatches = stockLevels.filter(item => 
      item.is_batch_row && item.status === 'out_of_stock'
    ).length;
    const totalInventoryValue = stockLevels.reduce((sum, item) => {
      if (item.is_item_total_row && item.total_value) {
        return sum + (typeof item.total_value === 'number' ? item.total_value : 0);
      }
      return sum;
    }, 0);
    return {
      // Batch stats
      totalBatches,
      activeBatches,
      lowStockBatches,
      outOfStockBatches,
      
      // Value stats
      totalInventoryValue,
      
      // Location stats
      totalLocations: Object.keys(locationDistribution).length,
      
      // Item stats
      totalItems: summary?.total_items || 0,
      
      // Alert stats
      critical_items: getCriticalStockItems().length,
      low_stock_items: getLowStockItems().length,
      out_of_stock_items: getOutOfStockItems().length,
      
      // Expiring stats
      expiring_soon: expiringItems.length,
      critical_expiring: getCriticalExpiringItems().length,
      
      // Stock status
      stock_status: stockStatus,
      
      // Summary data from backend
      ...summary
    };
  }, [
    stockLevels, 
    summary, 
    locationDistribution, 
    expiringItems,
    stockStatus,
    getCriticalStockItems,
    getLowStockItems,
    getOutOfStockItems,
    getCriticalExpiringItems
  ]);
  // Initial data fetch on mount
  useEffect(() => {
    console.log('🚀 Initializing inventory analytics hook...');
    fetchStockLevelsWithLocations();
  }, []); // Only run once on mount
  return {
    // State
    timeRange,
    loading,
    isLoading: loading, // Alias for compatibility
    error,
    lastUpdated,
    // Main Data
    summary,
    stockLevels,
    recentMovements,
    graphData,
    locationDistribution,
    expiringItems,
    stockStatus,
    // Additional Analytics Data
    trends,
    topItems,
    stockLevelsSummary,
    transactionTypes,
    // Getters
    getCriticalStockItems,
    getLowStockItems,
    getOutOfStockItems,
    getExpiringByUrgency,
    getCriticalExpiringItems,
    getStatistics,
    // Fetch Actions (Individual)
    fetchStockLevelsWithLocations,
    fetchSummary,
    fetchTrends,
    fetchTopItems,
    fetchExpiringSoon,
    fetchStockLevelsSummary,
    fetchTransactionTypes,
    fetchBatchHistory,
    fetchGraphData,
    fetchDashboardData, // Complete dashboard
    // Mutate Actions
    recordStockMovement,
    // Refresh Actions
    refresh,
    refreshCompleteDashboard,
    updateTimeRange,
    // Helpers
    formatCurrency,
    formatNumber,
    formatPercentage
  };
};
export default useSummaryReports;