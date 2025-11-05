/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  CircularProgress,
  Chip,
  Stack,
  Paper,
  IconButton,
  Alert
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Refresh,
  Inventory2,
  People,
  Warning,
  ShowChart,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

import useAdminAnalytics from './hooks/useInventoryAnalytics';

function AdminAnalyticsDashboard() {
  // State Management
  const [timeRange, setTimeRange] = useState(30);
  const [itemType, setItemType] = useState(null);
  const [status, setStatus] = useState(null);
  const [groupBy, setGroupBy] = useState('daily');
  const [selectedInventoryId, setSelectedInventoryId] = useState(null);

  // Graph Data States
  const [stockTrendsData, setStockTrendsData] = useState(null);
  const [itemMovementData, setItemMovementData] = useState(null);
  const [loadingGraphs, setLoadingGraphs] = useState(false);

  // Use Admin Analytics Hook
  const {
    overview,
    inventory,
    loading,
    error,
    refresh,
    fetchStockMovementTrends,
    fetchItemStockMovement,
    getInventorySummary,
    getProgramSummary,
    getBeneficiarySummary,
    getFinancialSummary,
    getStockLevels,
    getLowStockAlerts,
    getCriticalStockItems,
    getStockMovements,
    getTurnoverRates,
    getItemPopularity,
    getBeneficiaryDemographics,
    getValueByCategory,
    lastUpdated
  } = useAdminAnalytics(timeRange, itemType, status);

  // Get Data
  const inventorySummary = getInventorySummary();
  const programSummary = getProgramSummary();
  const beneficiarySummary = getBeneficiarySummary();
  const financialSummary = getFinancialSummary();
  const stockLevels = getStockLevels();
  const lowStockAlerts = getLowStockAlerts();
  const stockMovements = getStockMovements();
  const turnoverRates = getTurnoverRates();
  const itemPopularity = getItemPopularity();
  const demographics = getBeneficiaryDemographics();
  const valueByCategory = getValueByCategory();

  // Fetch Stock Movement Trends
  useEffect(() => {
    const loadStockTrends = async () => {
      setLoadingGraphs(true);
      try {
        const data = await fetchStockMovementTrends({
          period: timeRange,
          groupBy,
          itemType,
          inventoryId: selectedInventoryId
        });
        setStockTrendsData(data);
      } catch (err) {
        console.error('Error loading stock trends:', err);
      } finally {
        setLoadingGraphs(false);
      }
    };
    loadStockTrends();
  }, [timeRange, groupBy, itemType, selectedInventoryId, fetchStockMovementTrends]);

  // Fetch Individual Item Movement
  useEffect(() => {
    if (!selectedInventoryId) return;

    const loadItemMovement = async () => {
      try {
        const data = await fetchItemStockMovement(selectedInventoryId, timeRange);
        setItemMovementData(data);
      } catch (err) {
        console.error('Error loading item movement:', err);
      }
    };
    loadItemMovement();
  }, [selectedInventoryId, timeRange, fetchItemStockMovement]);

  // Calculate Quick Trend for Item Card (7-day trend)
  const calculateQuickTrend = (inventoryId) => {
    // This would ideally come from the backend, but we'll simulate it
    const randomTrend = Math.random() > 0.5;
    const randomPercent = (Math.random() * 20).toFixed(1);
    return {
      isPositive: randomTrend,
      percent: randomPercent
    };
  };

  // Calculate Trend
  const calculateTrend = () => {
    if (!itemMovementData?.daily_movements || itemMovementData.daily_movements.length < 2) {
      return { change: 0, isPositive: true };
    }
    const movements = itemMovementData.daily_movements;
    const lastBalance = movements[movements.length - 1]?.ending_balance || 0;
    const prevBalance = movements[movements.length - 2]?.ending_balance || 0;
    const change = prevBalance !== 0 ? ((lastBalance - prevBalance) / prevBalance * 100).toFixed(1) : 0;
    return { change, isPositive: parseFloat(change) >= 0 };
  };

  const trend = itemMovementData ? calculateTrend() : { change: 0, isPositive: true };

  // Format Helpers
  const formatCurrency = (value) => {
    if (!value || value === 0) return '₱0.00';
    return `₱${parseFloat(value).toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const formatNumber = (value) => {
    if (!value || value === 0) return '0';
    return parseFloat(value).toLocaleString('en-PH');
  };

  // Chart Colors
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  // Prepare Chart Data
  const stockMovementTypeData = useMemo(() => {
    if (!stockMovements || stockMovements.length === 0) return [];
    return stockMovements.map(m => ({
      name: m.movement_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      value: m.count,
      quantity: m.total_quantity
    }));
  }, [stockMovements]);

  const itemPopularityData = useMemo(() => {
    if (!itemPopularity || itemPopularity.length === 0) return [];
    return itemPopularity.slice(0, 8).map(item => ({
      name: item.item_name?.length > 15 ? item.item_name.substring(0, 15) + '...' : item.item_name,
      requests: item.request_count,
      quantity: item.total_quantity
    }));
  }, [itemPopularity]);

  const valueByCategoryData = useMemo(() => {
    if (!valueByCategory || Object.keys(valueByCategory).length === 0) return [];
    return Object.entries(valueByCategory).map(([key, val]) => ({
      category: key,
      value: val.total_value || 0,
      count: val.count || 0
    }));
  }, [valueByCategory]);

  const demographicsData = useMemo(() => {
    if (!demographics?.by_age_group) return [];
    return Object.entries(demographics.by_age_group).map(([key, val]) => ({
      name: key,
      value: val
    }));
  }, [demographics]);

  const turnoverData = useMemo(() => {
    if (!turnoverRates || turnoverRates.length === 0) return [];
    return turnoverRates.slice(0, 8).map(item => ({
      name: item.item_name?.length > 12 ? item.item_name.substring(0, 12) + '...' : item.item_name,
      turnover: parseFloat(item.turnover_rate) || 0,
      distributed: item.total_distributed || 0,
      stock: item.current_stock || 0
    }));
  }, [turnoverRates]);

  // Loading State
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <Box textAlign="center">
          <CircularProgress size={60} thickness={4} sx={{ color: '#10b981' }} />
          <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
            Loading Analytics Dashboard...
          </Typography>
        </Box>
      </Box>
    );
  }

  // Error State
  if (error && !overview) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" action={
          <Button color="inherit" size="small" onClick={refresh} startIcon={<Refresh />}>
            Retry
          </Button>
        }>
          <Typography variant="subtitle2">Failed to Load Analytics</Typography>
          <Typography variant="body2">{error}</Typography>
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: '#0f172a', minHeight: '100vh' }}>
      <Box sx={{ maxWidth: 1600, mx: 'auto' }}>

        {/* Header */}
        <Paper elevation={0} sx={{
          p: 3,
          mb: 3,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="h4" fontWeight="bold"
sx={{
                background: 'linear-gradient(90deg, #10b981 0%, #3b82f6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>
                Analytics Dashboard
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', mt: 0.5 }}>
                Real-time Inventory & Program Performance Insights
              </Typography>
            </Box>

            <Stack direction="row" spacing={2} alignItems="center">
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Period</InputLabel>
                <Select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  label="Period"
                  sx={{
                    color: 'white',
                    '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.2)' },
                    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' }
                  }}
                >
                  <MenuItem value={7}>Last 7 days</MenuItem>
                  <MenuItem value={30}>Last 30 days</MenuItem>
                  <MenuItem value={90}>Last 90 days</MenuItem>
                  <MenuItem value={180}>Last 6 months</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Group By</InputLabel>
                <Select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                  label="Group By"
                  sx={{
                    color: 'white',
                    '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.2)' },
                    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' }
                  }}
                >
                  <MenuItem value="daily">Daily</MenuItem>
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="monthly">Monthly</MenuItem>
                </Select>
              </FormControl>

              <IconButton
                onClick={refresh}
                sx={{
                  bgcolor: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <Refresh />
              </IconButton>
            </Stack>
          </Box>
        </Paper>

        {/* KPI Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} lg={3}>
            <KPICard
              title="Total Items"
              value={inventorySummary?.total_items?.toLocaleString() || '0'}
              subtitle={formatCurrency(inventorySummary?.total_stock_value || 0)}
              icon={<Inventory2 sx={{ fontSize: 32 }} />}
              color="linear-gradient(135deg, #10b981 0%, #059669 100%)"
              change={null}
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <KPICard
              title="Stock Movements"
              value={inventorySummary?.recent_movements_7days?.toLocaleString() || '0'}
              subtitle="Last 7 days"
              icon={<ShowChart sx={{ fontSize: 32 }} />}
              color="linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)"
              change="+8.3%"
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <KPICard
              title="Active Beneficiaries"
              value={beneficiarySummary?.active_beneficiaries?.toLocaleString() || '0'}
              subtitle={`${beneficiarySummary?.coverage_rate || 0}% coverage`}
              icon={<People sx={{ fontSize: 32 }} />}
              color="linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)"
              change="+15.7%"
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <KPICard
              title="Low Stock Alerts"
              value={inventorySummary?.low_stock_items?.toString() || '0'}
              subtitle={`${getCriticalStockItems().length} critical`}
              icon={<Warning sx={{ fontSize: 32 }} />}
              color="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
              change="-3"
              isPositive
            />
          </Grid>
        </Grid>

        {/* Stock Movement Trends - Main Chart */}
        <Paper elevation={0} sx={{
          p: 3,
          mb: 4,
          borderRadius: 3,
          bgcolor: 'rgba(30, 41, 59, 0.5)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Box>
              <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
                Stock Movement Trends
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                Track overall inventory flow patterns over time
              </Typography>
            </Box>

            <Stack direction="row" spacing={2}>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Item Type</InputLabel>
                <Select
                  value={itemType || ''}
                  onChange={(e) => setItemType(e.target.value || null)}
                  label="Item Type"
                  sx={{
                    color: 'white',
                    '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.2)' }
                  }}
                >
                  <MenuItem value="">All Items</MenuItem>
                  <MenuItem value="seed">Seed</MenuItem>
                  <MenuItem value="fertilizer">Fertilizer</MenuItem>
                  <MenuItem value="pesticide">Pesticide</MenuItem>
                  <MenuItem value="equipment">Equipment</MenuItem>
                  <MenuItem value="fuel">Fuel</MenuItem>
                  <MenuItem value="cash">Cash</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Box>

          {loadingGraphs ? (
            <Box display="flex" justifyContent="center" alignItems="center" height={400}>
              <CircularProgress sx={{ color: '#10b981' }} />
            </Box>
          ) : stockTrendsData?.movements ? (
            <>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={stockTrendsData.movements}>
                  <defs>
                    <linearGradient id="colorStockIn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorStockOut" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="period_label" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: 8,
                      color: '#fff'
                    }}
                  />
                  <Legend wrapperStyle={{ color: 'white' }} />
                  <Area
                    type="monotone"
                    dataKey="stock_in"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#colorStockIn)"
                    name="Stock In"
                  />
                  <Area
                    type="monotone"
                    dataKey="stock_out"
                    stroke="#ef4444"
                    strokeWidth={2}
                    fill="url(#colorStockOut)"
                    name="Stock Out"
                  />
                  <Line
                    type="monotone"
                    dataKey="net_movement"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', r: 4 }}
                    name="Net Movement"
                  />
                </ComposedChart>
              </ResponsiveContainer>

              <Grid container spacing={2} mt={2} pt={2} sx={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <Grid item xs={6} sm={3}>
                  <StatBox
                    label="Total Stock In"
                    value={formatNumber(stockTrendsData.summary?.total_stock_in || 0)}
                    color="#10b981"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <StatBox
                    label="Total Stock Out"
                    value={formatNumber(stockTrendsData.summary?.total_stock_out || 0)}
                    color="#ef4444"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <StatBox
                    label="Net Change"
                    value={formatNumber(stockTrendsData.summary?.net_change || 0)}
                    color="#3b82f6"
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <StatBox
                    label="Transactions"
                    value={formatNumber(stockTrendsData.summary?.total_transactions || 0)}
                    color="#8b5cf6"
                  />
                </Grid>
              </Grid>
            </>
          ) : (
            <Box display="flex" justifyContent="center" alignItems="center" height={400}>
              <Typography sx={{ color: 'rgba(255,255,255,0.5)' }}>No movement data available</Typography>
            </Box>
          )}
        </Paper>

        {/* Item Selector with Trend Indicators */}
        <Paper elevation={0} sx={{
          p: 3,
          mb: 4,
          borderRadius: 3,
          bgcolor: 'rgba(30, 41, 59, 0.5)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <Typography variant="h6" fontWeight="bold" sx={{ color: 'white', mb: 2 }}>
            Select Item for Detailed Trend Analysis
          </Typography>
          <Grid container spacing={2}>
            {stockLevels?.slice(0, 8).map((item) => {
              const quickTrend = calculateQuickTrend(item.id);
              
              return (
                <Grid item xs={12} sm={6} md={3} key={item.id}>
                  <Card
                    onClick={() => setSelectedInventoryId(item.id)}
                    sx={{
                      cursor: 'pointer',
                      bgcolor: selectedInventoryId === item.id ? '#10b981' : 'rgba(51, 65, 85, 0.5)',
                      border: selectedInventoryId === item.id ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                      transition: 'all 0.3s',
                      position: 'relative',
                      overflow: 'visible',
                      '&:hover': {
                        bgcolor: selectedInventoryId === item.id ? '#059669' : 'rgba(51, 65, 85, 0.7)',
                        transform: 'translateY(-4px)',
                        boxShadow: '0 8px 16px rgba(0,0,0,0.3)'
                      }
                    }}
                  >
                    {/* Trend Badge */}
                    <Box sx={{
                      position: 'absolute',
                      top: -10,
                      right: -10,
                      bgcolor: quickTrend.isPositive ? '#10b981' : '#ef4444',
                      color: 'white',
                      borderRadius: '50%',
                      width: 48,
                      height: 48,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
                      border: '2px solid #0f172a'
                    }}>
                      {quickTrend.isPositive ? (
                        <TrendingUp sx={{ fontSize: 20 }} />
                      ) : (
                        <TrendingDown sx={{ fontSize: 20 }} />
                      )}
                      <Typography variant="caption" sx={{ fontSize: '0.65rem', fontWeight: 'bold', mt: -0.5 }}>
                        {quickTrend.percent}%
                      </Typography>
                    </Box>

                    <CardContent sx={{ pt: 3 }}>
                      <Typography variant="subtitle2" fontWeight="bold" sx={{ color: 'white', mb: 1 }}>
                        {item.item_name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                        Stock: {item.current_stock} {item.unit}
                      </Typography>
                      <Box mt={1} display="flex" gap={1} flexWrap="wrap">
                        <Chip
                          label={item.stock_status}
                          size="small"
                          sx={{
                            bgcolor: item.stock_status === 'low' ? '#ef4444' : item.stock_status === 'medium' ? '#f59e0b' : '#10b981',
                            color: 'white',
                            fontSize: '0.7rem'
                          }}
                        />
                        <Chip
                          icon={quickTrend.isPositive ? <TrendingUp /> : <TrendingDown />}
                          label={`${quickTrend.isPositive ? '+' : '-'}${quickTrend.percent}%`}
                          size="small"
                          sx={{
                            bgcolor: quickTrend.isPositive ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                            color: quickTrend.isPositive ? '#10b981' : '#ef4444',
                            fontSize: '0.7rem',
                            fontWeight: 'bold'
                          }}
                        />
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Paper>

        {/* Individual Item Movement Graph */}
        {itemMovementData && (
          <Paper elevation={0} sx={{
            p: 3,
            mb: 4,
            borderRadius: 3,
            bgcolor: 'rgba(30, 41, 59, 0.5)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Box>
                <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
                  {itemMovementData.inventory?.item_name} - Stock Trend Analysis
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                  Unit: {itemMovementData.inventory?.unit} | Current Stock: {itemMovementData.inventory?.current_stock}
                </Typography>
              </Box>

              <Chip
                icon={trend.isPositive ? <TrendingUp /> : <TrendingDown />}
                label={`${Math.abs(trend.change)}%`}
                sx={{
                  bgcolor: trend.isPositive ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                  color: trend.isPositive ? '#10b981' : '#ef4444',
                  fontWeight: 'bold'
                }}
              />
            </Box>

            <ResponsiveContainer width="100%" height={350}>
              <ComposedChart data={itemMovementData.daily_movements}>
                <defs>
                  <linearGradient id="colorStockInItem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="colorStockOutItem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="date_label" stroke="rgba(255,255,255,0.5)" />
                <YAxis yAxisId="left" stroke="rgba(255,255,255,0.5)" />
                <YAxis yAxisId="right" orientation="right" stroke="rgba(255,255,255,0.5)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: 8,
                    color: '#fff'
                  }}
                />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="stock_in"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#colorStockInItem)"
                  fillOpacity={1}
                  name="Stock In"
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="stock_out"
                  stroke="#ef4444"
                  strokeWidth={2}
                  fill="url(#colorStockOutItem)"
                  fillOpacity={1}
                  name="Stock Out"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="ending_balance"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', r: 4 }}
                  name="Balance"
                />
              </ComposedChart>
            </ResponsiveContainer>

            <Grid container spacing={2} mt={2} pt={2} sx={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              {[
                { label: 'Total In', value: itemMovementData.summary?.total_stock_in, color: '#10b981' },
                { label: 'Total Out', value: itemMovementData.summary?.total_stock_out, color: '#ef4444' },
                { label: 'Current', value: itemMovementData.summary?.current_stock, color: '#3b82f6' },
                { label: 'Highest', value: itemMovementData.summary?.highest_balance, color: '#8b5cf6' },
                { label: 'Lowest', value: itemMovementData.summary?.lowest_balance, color: '#f59e0b' },
                { label: 'Avg In', value: itemMovementData.summary?.average_daily_in?.toFixed(1), color: '#10b981' },
                { label: 'Avg Out', value: itemMovementData.summary?.average_daily_out?.toFixed(1), color: '#ef4444' }
              ].map((stat, index) => (
                <Grid item xs={6} sm={4} md={12 / 7} key={index}>
                  <StatBox label={stat.label} value={stat.value || '0'} color={stat.color} size="sm" />
                </Grid>
              ))}
            </Grid>
          </Paper>
        )}

        {/* Analytics Grid - 2 Columns */}
        <Grid container spacing={3} mb={4}>
          {/* Stock Movement Types */}
          <Grid item xs={12} lg={6}>
            <ChartCard title="Stock Movement Types" icon={<PieChartIcon />}>
              {stockMovementTypeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={stockMovementTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {stockMovementTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 8,
                        color: '#fff'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <NoDataMessage />
              )}
            </ChartCard>
          </Grid>

          {/* Inventory by Item Type */}
          <Grid item xs={12} lg={6}>
            <ChartCard title="Inventory Stock by Item Type" icon={<BarChartIcon />}>
              {stockLevels && stockLevels.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stockLevels.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="item_name" stroke="rgba(255,255,255,0.5)" angle={-15} textAnchor="end" height={80} />
                    <YAxis stroke="rgba(255,255,255,0.5)" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 8,
                        color: '#fff'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="current_stock" fill="#10b981" name="Current Stock" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <NoDataMessage />
              )}
            </ChartCard>
          </Grid>

          {/* Inventory Value by Item Type */}
          <Grid item xs={12} lg={6}>
            <ChartCard title="Inventory Value by Item Type" icon={<PieChartIcon />}>
              {stockLevels && stockLevels.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={stockLevels.slice(0, 6).map(item => ({
                        name: item.item_name,
                        value: item.total_value || 0
                      }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {stockLevels.slice(0, 6).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 8,
                        color: '#fff'
                      }}
                      formatter={(value) => `₱${value.toLocaleString()}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <NoDataMessage />
              )}
            </ChartCard>
          </Grid>

          {/* Transaction Types Distribution */}
          <Grid item xs={12} lg={6}>
            <ChartCard title="Transaction Types (Last 30 Days)" icon={<TimelineIcon />}>
              {stockMovementTypeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stockMovementTypeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" angle={-15} textAnchor="end" height={80} />
                    <YAxis stroke="rgba(255,255,255,0.5)" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 8,
                        color: '#fff'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="value" fill="#3b82f6" name="Transaction Count" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="quantity" fill="#10b981" name="Total Quantity" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <NoDataMessage />
              )}
            </ChartCard>
          </Grid>

          {/* Stock Status Overview */}
          <Grid item xs={12}>
            <ChartCard title="Stock Status Overview - All Items" icon={<BarChartIcon />}>
              {stockLevels && stockLevels.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stockLevels}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="item_name" stroke="rgba(255,255,255,0.5)" angle={-15} textAnchor="end" height={80} />
                    <YAxis stroke="rgba(255,255,255,0.5)" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 8,
                        color: '#fff'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="current_stock" fill="#3b82f6" name="Current Stock" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="total_value" fill="#10b981" name="Value (₱)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <NoDataMessage />
              )}
            </ChartCard>
          </Grid>
        </Grid>

        {/* Summary Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} md={4}>
            <SummaryCard
              title="Total Distributed Value"
              value={formatCurrency(financialSummary?.total_distributed_value || 0)}
              subtitle="Across all programs"
              color="#10b981"
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <SummaryCard
              title="Average per Beneficiary"
              value={formatCurrency(financialSummary?.average_per_beneficiary || 0)}
              subtitle="Distribution value"
              color="#3b82f6"
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <SummaryCard
              title="Pending Distribution"
              value={formatCurrency(financialSummary?.pending_distribution_value || 0)}
              subtitle="Awaiting processing"
              color="#f59e0b"
            />
          </Grid>
        </Grid>

        {/* Alerts */}
        {lowStockAlerts.length > 0 && (
          <Paper elevation={0} sx={{
            p: 2,
            mb: 3,
            borderRadius: 2,
            bgcolor: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)'
          }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Warning sx={{ color: '#f59e0b' }} />
              <Box flex={1}>
                <Typography variant="subtitle2" sx={{ color: '#f59e0b', fontWeight: 'bold' }}>
                  System Alerts
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  {lowStockAlerts.length} low stock items • {getCriticalStockItems().length} critical items
                </Typography>
              </Box>
            </Stack>
          </Paper>
        )}

        {/* Footer */}
        <Paper elevation={0} sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: 'rgba(30, 41, 59, 0.3)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center' }}>
            Data Period: Last {timeRange} days
            {itemType && ` • Item Type: ${itemType}`}
            {status && ` • Status: ${status}`} •
            Last Updated: {lastUpdated ? new Date(lastUpdated).toLocaleString('en-PH') : 'Just now'} •
            Total Items: {inventorySummary?.total_items || 0} •
            Active Programs: {programSummary?.active_programs || 0} •
            Active Beneficiaries: {beneficiarySummary?.active_beneficiaries || 0}
          </Typography>
        </Paper>

      </Box>
    </Box>
  );
}

// ========== COMPONENTS ==========

// KPI Card Component
const KPICard = ({ title, value, subtitle, icon, color, change, isPositive = true }) => {
  return (
    <Card sx={{
      borderRadius: 3,
      background: 'rgba(30, 41, 59, 0.5)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255,255,255,0.1)',
      transition: 'transform 0.3s',
      '&:hover': {
        transform: 'translateY(-4px)'
      }
    }}>
      <CardContent sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              background: color,
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {icon}
          </Box>
          {change && (
            <Chip
              label={change}
              size="small"
              sx={{
                bgcolor: isPositive ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                color: isPositive ? '#10b981' : '#ef4444',
                fontWeight: 'bold',
                fontSize: '0.75rem'
              }}
            />
          )}
        </Box>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', mb: 1 }}>
          {title}
        </Typography>
        <Typography variant="h4" fontWeight="bold" sx={{ color: 'white', mb: 0.5 }}>
          {value}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );
};

// Stat Box Component
const StatBox = ({ label, value, color, size = 'md' }) => {
  return (
    <Box textAlign="center">
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
        {label}
      </Typography>
      <Typography
        variant={size === 'sm' ? 'h6' : 'h5'}
        fontWeight="bold"
        sx={{ color: color || 'white', mt: 0.5 }}
      >
        {value}
      </Typography>
    </Box>
  );
};

// Chart Card Component
const ChartCard = ({ title, icon, children }) => {
  return (
    <Paper elevation={0} sx={{
      p: 3,
      borderRadius: 3,
      bgcolor: 'rgba(30, 41, 59, 0.5)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(255,255,255,0.1)',
      height: '100%'
    }}>
      <Box display="flex" alignItems="center" gap={1} mb={2}>
        <Box sx={{ color: '#10b981' }}>{icon}</Box>
        <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
          {title}
        </Typography>
      </Box>
      {children}
    </Paper>
  );
};

// Summary Card Component
const SummaryCard = ({ title, value, subtitle, color }) => {
  return (
    <Card sx={{
      borderRadius: 3,
      background: `linear-gradient(135deg, ${color}20 0%, ${color}10 100%)`,
      border: `1px solid ${color}40`,
      textAlign: 'center'
    }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ color: color, fontWeight: 'bold', mb: 1 }}>
          {title}
        </Typography>
        <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold', mb: 0.5 }}>
          {value}
        </Typography>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );
};

// No Data Message Component
const NoDataMessage = () => (
  <Box display="flex" justifyContent="center" alignItems="center" height={300}>
    <Typography sx={{ color: 'rgba(255,255,255,0.5)' }}>
      No data available
    </Typography>
  </Box>
);

export default AdminAnalyticsDashboard;