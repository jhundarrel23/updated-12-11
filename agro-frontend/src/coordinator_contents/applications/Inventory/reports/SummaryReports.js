/* eslint-disable no-unused-vars */
/* eslint-disable no-await-in-loop */
/* eslint-disable no-alert */

import React, { useState, useMemo, useCallback } from 'react';
import ReactDOMServer from 'react-dom/server';  
import {
  Box,
  Card,
  CardContent,
  Grid,
  Typography,
  Button,
  CircularProgress,
  Chip,
  Stack,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Collapse,
  IconButton,
  InputAdornment,
  Tooltip,
  useTheme,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TablePagination,
  Checkbox,
  FormControlLabel
} from '@mui/material';
import {
  Refresh,
  Print,
  KeyboardArrowDown,
  KeyboardArrowUp,
  LocationOn,
  Download,
  Search,
  Warehouse,
  AttachMoney,
  Inventory2,
  CheckCircle,
  Warning,
  Error as ErrorIcon,
  TrendingUp,
  TrendingDown,
  History,
  FilterList
} from '@mui/icons-material';
import useSummaryReports from './useSummaryReports';
import InventoryAnalyticsPrintReport from './InventoryAnalyticsPrintReport';
import useProgramDamagedItems from '../stock-room-verification/useProgramDamagedItems';

function SummaryReports() {
  const theme = useTheme();
  
  const [expandedItems, setExpandedItems] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [batchHistoryOpen, setBatchHistoryOpen] = useState(false);
  const [batchHistory, setBatchHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Filter States
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [expiryFilter, setExpiryFilter] = useState('all');

  // Damaged items report state
  const [programIdInput, setProgramIdInput] = useState('');
  const [beneficiarySearch, setBeneficiarySearch] = useState('');
  const [rsbsaSearch, setRsbsaSearch] = useState('');
  const [onlyPendingReturn, setOnlyPendingReturn] = useState(true);

  // Pagination States
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const {
    isLoading,
    error,
    stockLevels,
    recentMovements,
    summary,
    graphData,
    stockStatus,
    refresh,
    fetchBatchHistory,
    formatCurrency,
    formatNumber,
    lastUpdated,
    timeRange,
    updateTimeRange
  } = useSummaryReports();

  const {
    items: damagedItems,
    loading: damagedLoading,
    error: damagedError,
    fetchDamagedItems
  } = useProgramDamagedItems();

 const handlePrint = () => {
  const printWindow = window.open('', '_blank', 'width=1200,height=800');
  
  if (!printWindow) {
    alert('Please allow popups to print the report');
    return;
  }

  const reportContent = ReactDOMServer.renderToString(
    <InventoryAnalyticsPrintReport 
      stockLevels={stockLevels}
      metrics={metrics}
      summary={summary}
      recentMovements={recentMovements}
      damagedItems={damagedItems}
    />
  );
  
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Inventory Analytics Report - ${new Date().toLocaleDateString('en-PH')}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: "Times New Roman", Times, serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @media print { @page { size: landscape; margin: 0.5in; } }
        </style>
      </head>
      <body>${reportContent}</body>
    </html>
  `);
  
  printWindow.document.close();
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 250);
  };
};
  const toggleExpand = (itemName) => {
    setExpandedItems(prev => ({
      ...prev,
      [itemName]: !prev[itemName]
    }));
  };

  const handleViewBatchHistory = async (batch) => {
    setSelectedBatch(batch);
    setBatchHistoryOpen(true);
    setLoadingHistory(true);
    
    const result = await fetchBatchHistory(batch.batch_id);
    if (result.success) {
      setBatchHistory(result.data.movement_history || []);
    }
    setLoadingHistory(false);
  };

  const handleDateRangeChange = (range) => {
    setDateRange(range);
    
    const rangeMap = {
      'all': null,
      'today': 1,
      '7days': 7,
      '30days': 30,
      '90days': 90,
      '180days': 180,
      '365days': 365
    };
    
    const days = rangeMap[range];
    if (days) {
      updateTimeRange(days);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleLoadDamagedItems = async () => {
    if (!programIdInput) {
      alert('Please enter a Program ID to load damaged items.');
      return;
    }

    await fetchDamagedItems(programIdInput, {
      only_pending_return: onlyPendingReturn,
      beneficiary_name: beneficiarySearch || undefined,
      rsbsa_number: rsbsaSearch || undefined
    });
  };

  // Helper functions for expiry
  const isExpiringSoon = (expiryDateStr, days) => {
    if (!expiryDateStr || expiryDateStr === 'N/A') return false;
    
    try {
      const expiryDate = new Date(expiryDateStr);
      const today = new Date();
      const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
      
      return daysUntilExpiry >= 0 && daysUntilExpiry <= days;
    } catch {
      return false;
    }
  };

  const isExpired = (expiryDateStr) => {
    if (!expiryDateStr || expiryDateStr === 'N/A') return false;
    
    try {
      const expiryDate = new Date(expiryDateStr);
      const today = new Date();
      return expiryDate < today;
    } catch {
      return false;
    }
  };

  // Group stock levels by item
  const groupedStockLevels = useMemo(() => {
    const groups = [];
    let currentItem = null;
    let currentBatches = [];

    stockLevels.forEach(row => {
      if (row.is_item_header) {
        if (currentItem) {
          groups.push({
            header: currentItem,
            batches: currentBatches
          });
        }
        currentItem = row;
        currentBatches = [];
      } else if (row.is_batch_row) {
        currentBatches.push(row);
      } else if (row.is_item_total_row) {
        currentBatches.push(row);
      }
    });

    if (currentItem) {
      groups.push({
        header: currentItem,
        batches: currentBatches
      });
    }

    return groups;
  }, [stockLevels]);

  // Get unique categories and locations for filters
  const { categories, locations } = useMemo(() => {
    const cats = new Set();
    const locs = new Set();
    
    groupedStockLevels.forEach(group => {
      if (group.header.category) cats.add(group.header.category);
      group.batches.filter(b => b.is_batch_row).forEach(batch => {
        if (batch.location) locs.add(batch.location);
      });
    });
    
    return {
      categories: Array.from(cats).sort(),
      locations: Array.from(locs).sort()
    };
  }, [groupedStockLevels]);

  // Filter groups based on all filters
  const filteredGroups = useMemo(() => {
    return groupedStockLevels.filter(group => {
      // Search filter
      const matchesSearch = !searchTerm || 
        group.header.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        group.header.item_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        group.batches.some(batch => 
          batch.batch_number?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      
      if (!matchesSearch) return false;

      // Category filter
      const matchesCategory = categoryFilter === 'all' || 
        group.header.category === categoryFilter;
      
      if (!matchesCategory) return false;

      // Status filter
      if (statusFilter !== 'all') {
        const hasBatchWithStatus = group.batches.some(batch => 
          batch.is_batch_row && batch.status === statusFilter
        );
        if (!hasBatchWithStatus) return false;
      }

      // Location filter
      if (locationFilter !== 'all') {
        const hasBatchInLocation = group.batches.some(batch => 
          batch.is_batch_row && batch.location === locationFilter
        );
        if (!hasBatchInLocation) return false;
      }

      // Expiry filter
      if (expiryFilter !== 'all') {
        const hasBatchMatchingExpiry = group.batches.some(batch => {
          if (!batch.is_batch_row) return false;
          
          switch (expiryFilter) {
            case 'expired':
              return isExpired(batch.expiry_date);
            case 'expiring_7days':
              return isExpiringSoon(batch.expiry_date, 7);
            case 'expiring_30days':
              return isExpiringSoon(batch.expiry_date, 30);
            case 'expiring_90days':
              return isExpiringSoon(batch.expiry_date, 90);
            case 'valid':
              return !isExpired(batch.expiry_date) && !isExpiringSoon(batch.expiry_date, 90);
            default:
              return true;
          }
        });
        
        if (!hasBatchMatchingExpiry) return false;
      }

      return true;
    });
  }, [groupedStockLevels, searchTerm, statusFilter, categoryFilter, locationFilter, expiryFilter]);

  // Paginated groups
  const paginatedGroups = useMemo(() => {
    const start = page * rowsPerPage;
    const end = start + rowsPerPage;
    return filteredGroups.slice(start, end);
  }, [filteredGroups, page, rowsPerPage]);

  const getStatusColor = (status) => {
    const statusMap = {
      'in_stock': 'success',
      'low_stock': 'warning',
      'out_of_stock': 'error'
    };
    return statusMap[status] || 'default';
  };

  const getStatusLabel = (status) => {
    const labelMap = {
      'in_stock': 'In Stock',
      'low_stock': 'Low Stock',
      'out_of_stock': 'Out of Stock'
    };
    return labelMap[status] || status;
  };

  // Calculate damage summary for each item group
  const calculateDamageSummary = useCallback((itemId, itemName) => {
    // Calculate damage from recent movements
    const damageMovements = recentMovements.filter(movement => 
      movement.item === itemName && 
      movement.transaction_type === 'damage'
    );
    
    const totalDamaged = damageMovements.reduce((sum, movement) => {
      // Extract quantity from movement
      const qty = parseFloat(movement.quantity || 0);
      return sum + qty;
    }, 0);
    
    return {
      totalDamaged,
      count: damageMovements.length
    };
  }, [recentMovements]);

  // Calculate damage summary for a specific batch
  const calculateBatchDamage = useCallback((batchNumber, itemName) => {
    // Calculate damage from recent movements for this specific batch
    const damageMovements = recentMovements.filter(movement => 
      movement.item === itemName && 
      movement.batch === batchNumber &&
      movement.transaction_type === 'damage'
    );
    
    const totalDamaged = damageMovements.reduce((sum, movement) => {
      const qty = parseFloat(movement.quantity || 0);
      return sum + qty;
    }, 0);
    
    return {
      totalDamaged,
      count: damageMovements.length,
      hasDamage: totalDamaged > 0 || damageMovements.length > 0
    };
  }, [recentMovements]);

  // Calculate metrics
  const metrics = useMemo(() => {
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

    const totalInventoryValue = stockLevels
      .filter(row => row.is_item_total_row)
      .reduce((sum, row) => sum + (row.total_value || 0), 0);

    // Calculate total damage across all items
    const totalDamaged = recentMovements
      .filter(movement => movement.transaction_type === 'damage')
      .reduce((sum, movement) => sum + parseFloat(movement.quantity || 0), 0);

    return {
      totalBatches,
      activeBatches,
      lowStockBatches,
      outOfStockBatches,
      totalInventoryValue,
      totalItems: groupedStockLevels.length,
      totalDamaged,
      damageCount: recentMovements.filter(m => m.transaction_type === 'damage').length
    };
  }, [stockLevels, groupedStockLevels, recentMovements]);

  const StatCard = ({ title, value, subtitle, icon, color = 'primary' }) => (
    <Card 
      elevation={0}
      sx={{ 
        height: '100%',
        border: `1px solid ${theme.palette.divider}`,
        borderRadius: 2,
        transition: 'all 0.2s',
        '&:hover': {
          boxShadow: `0 4px 12px ${theme.palette[color].main}20`,
          borderColor: theme.palette[color].main
        }
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Stack direction="row" spacing={2} alignItems="flex-start">
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: `${theme.palette[color].main}15`,
              color: theme.palette[color].main
            }}
          >
            {icon}
          </Box>
          <Box flex={1}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {title}
            </Typography>
            <Typography variant="h4" fontWeight="700" gutterBottom>
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setLocationFilter('all');
    setDateRange('all');
    setExpiryFilter('all');
    setPage(0);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchTerm) count++;
    if (statusFilter !== 'all') count++;
    if (categoryFilter !== 'all') count++;
    if (locationFilter !== 'all') count++;
    if (dateRange !== 'all') count++;
    if (expiryFilter !== 'all') count++;
    return count;
  }, [searchTerm, statusFilter, categoryFilter, locationFilter, dateRange, expiryFilter]);

  if (isLoading && stockLevels.length === 0) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '80vh',
        flexDirection: 'column',
        gap: 2
      }}>
        <CircularProgress size={50} />
        <Typography variant="h6" color="text.secondary">
          Loading inventory data...
        </Typography>
      </Box>
    );
  }

  if (error && stockLevels.length === 0) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert 
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={refresh} startIcon={<Refresh />}>
              Retry
            </Button>
          }
        >
          <Typography fontWeight="600">Failed to load data</Typography>
          <Typography variant="body2">{error}</Typography>
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#fafbfc', minHeight: '100vh', pb: 4 }}>
      {/* Header */}
      <Box sx={{ 
        bgcolor: 'white', 
        borderBottom: `1px solid ${theme.palette.divider}`,
        '@media print': { display: 'none' }
      }}>
        <Box sx={{ width: '100%', mx: 'auto', px: 3, py: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
            <Box>
              <Typography variant="h4" fontWeight="700" gutterBottom>
                Inventory Movement Analytics
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Track stock levels, movements, and batch details across all locations
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5}>
              <Button 
                variant="outlined" 
                startIcon={<Refresh />}
                onClick={refresh}
                disabled={isLoading}
              >
                Refresh
              </Button>
              <Button 
                variant="outlined" 
                startIcon={<Download />}
                onClick={handlePrint}
              >
                Save as PDF
              </Button>
              <Button 
                variant="contained" 
                startIcon={<Print />} 
                onClick={handlePrint}
              >
                Print Report
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Box>

      <Box sx={{ width: '100%', mx: 'auto', px: 3, pt: 4, '@media print': { display: 'none' } }}>
        
        {/* Summary Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Total Inventory Value"
              value={formatCurrency(metrics.totalInventoryValue)}
              subtitle={`Across ${metrics.totalItems} items`}
              icon={<AttachMoney />}
              color="primary"
            />
          </Grid>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Active Stock"
              value={metrics.activeBatches}
              subtitle={`${metrics.totalBatches} total batches`}
              icon={<CheckCircle />}
              color="success"
            />
          </Grid>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Low Stock Alert"
              value={metrics.lowStockBatches}
              subtitle="Needs attention"
              icon={<Warning />}
              color="warning"
            />
          </Grid>
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              title="Out of Stock"
              value={metrics.outOfStockBatches}
              subtitle="Requires restocking"
              icon={<ErrorIcon />}
              color="error"
            />
          </Grid>
          {metrics.totalDamaged > 0 && (
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Damaged"
                value={formatNumber(metrics.totalDamaged)}
                subtitle={`${metrics.damageCount} record${metrics.damageCount !== 1 ? 's' : ''}`}
                icon={<ErrorIcon />}
                color="error"
              />
            </Grid>
          )}
        </Grid>

        {/* Filters */}
        <Card elevation={0} sx={{ mb: 3, border: `1px solid ${theme.palette.divider}`, borderRadius: 2 }}>
          <CardContent>
            <Stack direction="row" alignItems="center" spacing={2} mb={2}>
              <FilterList color="primary" />
              <Typography variant="h6" fontWeight="600">
                Filters
              </Typography>
              {activeFiltersCount > 0 && (
                <>
                  <Chip 
                    label={`${activeFiltersCount} active`} 
                    size="small" 
                    color="primary"
                  />
                  <Button 
                    size="small" 
                    onClick={clearFilters}
                    sx={{ ml: 'auto' }}
                  >
                    Clear All
                  </Button>
                </>
              )}
            </Stack>

            <Grid container spacing={2} alignItems="flex-end">
              {/* Search */}
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search items, codes, batches..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search color="action" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              {/* Date Range */}
              <Grid item xs={6} sm={3} md={1.8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Date Range</InputLabel>
                  <Select
                    value={dateRange}
                    label="Date Range"
                    onChange={(e) => handleDateRangeChange(e.target.value)}
                  >
                    <MenuItem value="all">All Time</MenuItem>
                    <MenuItem value="today">Today</MenuItem>
                    <MenuItem value="7days">Last 7 Days</MenuItem>
                    <MenuItem value="30days">Last 30 Days</MenuItem>
                    <MenuItem value="90days">Last 90 Days</MenuItem>
                    <MenuItem value="180days">Last 6 Months</MenuItem>
                    <MenuItem value="365days">Last Year</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Status Filter */}
              <Grid item xs={6} sm={3} md={1.8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status"
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Status</MenuItem>
                    <MenuItem value="in_stock">In Stock</MenuItem>
                    <MenuItem value="low_stock">Low Stock</MenuItem>
                    <MenuItem value="out_of_stock">Out of Stock</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Expiry Filter */}
              <Grid item xs={6} sm={3} md={1.8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Expiry</InputLabel>
                  <Select
                    value={expiryFilter}
                    label="Expiry"
                    onChange={(e) => setExpiryFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Items</MenuItem>
                    <MenuItem value="expired">Expired</MenuItem>
                    <MenuItem value="expiring_7days">Expiring in 7 Days</MenuItem>
                    <MenuItem value="expiring_30days">Expiring in 30 Days</MenuItem>
                    <MenuItem value="expiring_90days">Expiring in 90 Days</MenuItem>
                    <MenuItem value="valid">Valid (Not Expiring Soon)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Category Filter */}
              <Grid item xs={6} sm={3} md={1.8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={categoryFilter}
                    label="Category"
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Categories</MenuItem>
                    {categories.map(cat => (
                      <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Location Filter */}
              <Grid item xs={6} sm={3} md={1.8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Location</InputLabel>
                  <Select
                    value={locationFilter}
                    label="Location"
                    onChange={(e) => setLocationFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Locations</MenuItem>
                    {locations.map(loc => (
                      <MenuItem key={loc} value={loc}>{loc}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="body2" color="text.secondary">
                Showing <strong>{filteredGroups.length}</strong> of <strong>{groupedStockLevels.length}</strong> items
              </Typography>
            </Box>
          </CardContent>
        </Card>

        {/* Stock Levels Table */}
        <Card elevation={0} sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 2, mb: 4, width: '100%' }}>
          <CardContent sx={{ p: 0 }}>
            <Box sx={{ p: 3, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Inventory2 color="primary" />
                <Typography variant="h6" fontWeight="600">
                  Stock Levels by Item & Batch
                </Typography>
                <Chip 
                  label={`${filteredGroups.length} items`} 
                  size="small" 
                  color="primary" 
                  variant="outlined"
                />
              </Stack>
            </Box>

            <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
              <Table sx={{ width: '100%', tableLayout: 'auto' }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f8f9fa' }}>
                    <TableCell sx={{ fontWeight: 700, width: 50, minWidth: 50, verticalAlign: 'middle' }} />
                    <TableCell sx={{ fontWeight: 700, minWidth: 200, verticalAlign: 'middle' }}>Batch / Item</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 130, verticalAlign: 'middle' }}>Location</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 160, verticalAlign: 'middle' }}>Source</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 120, verticalAlign: 'middle' }}>Received</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 120, verticalAlign: 'middle' }}>Expiry</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right', minWidth: 120, verticalAlign: 'middle' }}>Stock In</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right', minWidth: 120, verticalAlign: 'middle' }}>Stock Out</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right', minWidth: 120, verticalAlign: 'middle' }}>Balance</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right', minWidth: 120, verticalAlign: 'middle' }}>Damage</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 110, verticalAlign: 'middle' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700, width: 100, minWidth: 100, textAlign: 'center', verticalAlign: 'middle' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedGroups.map((group, groupIndex) => {
                    const isExpanded = expandedItems[group.header.item_name];
                    const totalRow = group.batches.find(b => b.is_item_total_row);
                    const batchRows = group.batches.filter(b => b.is_batch_row);

                    return (
                      <React.Fragment key={groupIndex}>
                        {/* Item Header Row */}
                        <TableRow 
                          sx={{ 
                            bgcolor: '#f8f9fa',
                            '&:hover': { bgcolor: '#f1f3f5' },
                            cursor: 'pointer'
                          }}
                          onClick={() => toggleExpand(group.header.item_name)}
                        >
                          <TableCell>
                            <IconButton size="small">
                              {isExpanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                            </IconButton>
                          </TableCell>
                          <TableCell colSpan={11}>
                            <Stack direction="row" alignItems="center" spacing={2}>
                              <Box
                                sx={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  bgcolor: 'primary.main'
                                }}
                              />
                              <Box>
                                <Typography variant="body1" fontWeight="700">
                                  {group.header.item_name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Code: {group.header.item_code} • Category: {group.header.category} • {group.header.batch_count} batches
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                        </TableRow>

                        {/* Batch Rows */}
                        <TableRow>
                          <TableCell colSpan={12} sx={{ p: 0, border: 0 }}>
                            <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                              <Box sx={{ bgcolor: 'white' }}>
                                {batchRows.map((batch, batchIndex) => {
                                  // Get damage from backend data
                                  const damageQty = parseFloat(batch.damage_quantity || 0);
                                  const hasDamage = damageQty > 0;
                                  
                                  return (
                                    <TableRow 
                                      key={batchIndex}
                                      sx={{ 
                                        '&:hover': { bgcolor: '#fafbfc' },
                                        borderLeft: `3px solid ${theme.palette[getStatusColor(batch.status)].main}`,
                                        ...(hasDamage && {
                                          bgcolor: '#fef2f2',
                                          '&:hover': { bgcolor: '#fee2e2' }
                                        })
                                      }}
                                    >
                                      <TableCell sx={{ verticalAlign: 'middle' }} />
                                      <TableCell sx={{ verticalAlign: 'middle', minWidth: 200 }}>
                                        <Typography variant="body2" fontWeight="600">
                                          {batch.batch_number}
                                        </Typography>
                                      </TableCell>
                                    <TableCell sx={{ verticalAlign: 'middle', minWidth: 130 }}>
                                      <Stack direction="row" alignItems="center" spacing={0.5}>
                                        <LocationOn sx={{ fontSize: 16, color: 'text.secondary', verticalAlign: 'middle' }} />
                                        <Typography variant="body2">
                                          {batch.location}
                                        </Typography>
                                      </Stack>
                                    </TableCell>
                                    <TableCell sx={{ verticalAlign: 'middle', minWidth: 160 }}>
                                      <Typography variant="body2" color="text.secondary">
                                        {batch.source}
                                      </Typography>
                                    </TableCell>
                                    <TableCell sx={{ verticalAlign: 'middle', minWidth: 120 }}>
                                      <Typography variant="body2">
                                        {batch.date_received}
                                      </Typography>
                                    </TableCell>
                                    <TableCell sx={{ verticalAlign: 'middle', minWidth: 120 }}>
                                      <Typography variant="body2">
                                        {batch.expiry_date}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                      <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={0.5}>
                                        <TrendingUp sx={{ fontSize: 16, color: 'success.main' }} />
                                        <Typography variant="body2" fontWeight="600" color="success.main">
                                          {batch.stock_in}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                          {batch.unit}
                                        </Typography>
                                      </Stack>
                                    </TableCell>
                                    <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                      <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={0.5}>
                                        <TrendingDown sx={{ fontSize: 16, color: 'error.main' }} />
                                        <Typography variant="body2" fontWeight="600" color="error.main">
                                          {batch.stock_out}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                          {batch.unit}
                                        </Typography>
                                      </Stack>
                                    </TableCell>
                                    <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                      <Typography variant="body2" fontWeight="700">
                                        {batch.current_balance}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary">
                                        {batch.unit}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                      <Typography variant="body2" fontWeight={hasDamage ? 600 : 400} color={hasDamage ? 'error.main' : 'text.secondary'}>
                                        {formatNumber(damageQty, 2)}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary">
                                        {batch.unit}
                                      </Typography>
                                    </TableCell>
                                    <TableCell sx={{ minWidth: 110, verticalAlign: 'middle' }}>
                                      <Chip 
                                        label={getStatusLabel(batch.status)}
                                        size="small"
                                        color={getStatusColor(batch.status)}
                                        sx={{ fontWeight: 600 }}
                                      />
                                    </TableCell>
                                    <TableCell sx={{ width: 100, minWidth: 100, textAlign: 'center', verticalAlign: 'middle' }}>
                                      <Tooltip title="View History">
                                        <IconButton 
                                          size="small" 
                                          onClick={() => handleViewBatchHistory(batch)}
                                          color="primary"
                                        >
                                          <History fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    </TableCell>
                                  </TableRow>
                                  );
                                })}

                                {/* Total Row */}
                                {totalRow && (() => {
                                  // Get total damage from backend data
                                  const totalDamage = parseFloat(totalRow.damage_quantity || 0);
                                  
                                  return (
                                    <TableRow sx={{ bgcolor: '#fff9e6', borderTop: `2px solid ${theme.palette.warning.main}` }}>
                                      <TableCell sx={{ verticalAlign: 'middle' }} />
                                      <TableCell sx={{ verticalAlign: 'middle' }}>
                                        <Typography variant="body2" fontWeight="700">
                                          {totalRow.batch_number}
                                        </Typography>
                                      </TableCell>
                                      <TableCell colSpan={4} sx={{ verticalAlign: 'middle' }} />
                                      <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                        <Typography variant="body2" fontWeight="700" color="success.main">
                                          {totalRow.stock_in}
                                        </Typography>
                                      </TableCell>
                                      <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                        <Typography variant="body2" fontWeight="700" color="error.main">
                                          {totalRow.stock_out}
                                        </Typography>
                                      </TableCell>
                                      <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                        <Typography variant="body1" fontWeight="700">
                                          {totalRow.current_balance}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                          {totalRow.unit}
                                        </Typography>
                                      </TableCell>
                                      <TableCell align="right" sx={{ minWidth: 120, verticalAlign: 'middle' }}>
                                        <Typography variant="body2" fontWeight="700" color={totalDamage > 0 ? 'error.main' : 'text.secondary'}>
                                          {formatNumber(totalDamage, 2)}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                          {totalRow.unit}
                                        </Typography>
                                      </TableCell>
                                      <TableCell sx={{ minWidth: 110, verticalAlign: 'middle' }}>
                                        <Typography variant="body2" fontWeight="700">
                                          Value: {formatCurrency(totalRow.total_value)}
                                        </Typography>
                                      </TableCell>
                                      <TableCell sx={{ width: 100, minWidth: 100, verticalAlign: 'middle' }} />
                                    </TableRow>
                                  );
                                })()}

                                {/* Damage Summary Row */}
                                {(() => {
                                  const damageSummary = calculateDamageSummary(group.header.item_id, group.header.item_name);
                                  if (damageSummary.totalDamaged > 0 || damageSummary.count > 0) {
                                    return (
                                      <TableRow sx={{ bgcolor: '#fee2e2', borderTop: `2px solid ${theme.palette.error.main}` }}>
                                        <TableCell sx={{ verticalAlign: 'middle' }} />
                                        <TableCell sx={{ verticalAlign: 'middle' }}>
                                          <Stack direction="row" alignItems="center" spacing={1}>
                                            <ErrorIcon sx={{ fontSize: 16, color: 'error.main' }} />
                                            <Typography variant="body2" fontWeight="700" color="error.main">
                                              Damage Summary
                                            </Typography>
                                          </Stack>
                                        </TableCell>
                                        <TableCell colSpan={4} sx={{ verticalAlign: 'middle' }}>
                                          <Typography variant="caption" color="text.secondary">
                                            {damageSummary.count} damage record{damageSummary.count !== 1 ? 's' : ''}
                                          </Typography>
                                        </TableCell>
                                        <TableCell colSpan={2} sx={{ verticalAlign: 'middle' }} />
                                        <TableCell sx={{ verticalAlign: 'middle' }} />
                                        <TableCell align="right" sx={{ verticalAlign: 'middle' }}>
                                          <Typography variant="body2" fontWeight="700" color="error.main">
                                            {formatNumber(damageSummary.totalDamaged)} {totalRow?.unit || group.header.unit || ''}
                                          </Typography>
                                          <Typography variant="caption" color="text.secondary">
                                            (Not restored)
                                          </Typography>
                                        </TableCell>
                                        <TableCell sx={{ minWidth: 110, verticalAlign: 'middle' }} />
                                        <TableCell sx={{ width: 100, minWidth: 100, verticalAlign: 'middle' }} />
                                      </TableRow>
                                    );
                                  }
                                  return null;
                                })()}
                              </Box>
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {filteredGroups.length > 0 && (
              <TablePagination
                rowsPerPageOptions={[5, 10, 25, 50, 100]}
                component="div"
                count={filteredGroups.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                sx={{ borderTop: `1px solid ${theme.palette.divider}` }}
              />
            )}

            {filteredGroups.length === 0 && (
              <Box sx={{ p: 8, textAlign: 'center' }}>
                <Search sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No items found
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Try adjusting your filters
                </Typography>
                <Button 
                  variant="outlined" 
                  onClick={clearFilters}
                  sx={{ mt: 2 }}
                >
                  Clear Filters
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Recent Movements */}
        <Card elevation={0} sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 2 }}>
          <CardContent sx={{ p: 0 }}>
            <Box sx={{ p: 3, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <History color="primary" />
                <Typography variant="h6" fontWeight="600">
                  Recent Stock Movements
                </Typography>
                <Chip 
                  label={`Last ${recentMovements.length} transactions`} 
                  size="small" 
                  color="primary" 
                  variant="outlined"
                />
              </Stack>
            </Box>

            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f8f9fa' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Quantity</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Value</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Destination</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentMovements.map((movement, index) => (
                    <TableRow key={index} sx={{ '&:hover': { bgcolor: '#fafbfc' } }}>
                      <TableCell>
                        <Typography variant="body2">
                          {movement.date}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="600">
                          {movement.item}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {movement.batch}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={movement.transaction_type}
                          size="small"
                          color={movement.transaction_type === 'stock_in' ? 'success' : 'primary'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight="600">
                          {movement.quantity}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">
                          {movement.value}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <LocationOn sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="body2">
                            {movement.destination}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={movement.status}
                          size="small"
                          color="success"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {recentMovements.length === 0 && (
              <Box sx={{ p: 6, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No recent movements to display
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Damaged Items Report */}
        <Card
          elevation={0}
          sx={{
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 2,
            mt: 4,
            mb: 6
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={1.5} mb={2}>
              <ErrorIcon color="error" />
              <Typography variant="h6" fontWeight="600">
                Damaged Items Report (By Program)
              </Typography>
              {damagedItems.length > 0 && (
                <Chip
                  label={`${damagedItems.length} record(s)`}
                  size="small"
                  color="error"
                  variant="outlined"
                />
              )}
            </Stack>

            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  label="Program ID"
                  value={programIdInput}
                  onChange={(e) => setProgramIdInput(e.target.value)}
                  placeholder="e.g. 12"
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  label="Beneficiary name"
                  value={beneficiarySearch}
                  onChange={(e) => setBeneficiarySearch(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  label="RSBSA number"
                  value={rsbsaSearch}
                  onChange={(e) => setRsbsaSearch(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <Stack direction="row" spacing={1} alignItems="center" justifyContent="flex-end">
                  <FormControlLabel
                    control={(
                      <Checkbox
                        checked={onlyPendingReturn}
                        onChange={(e) => setOnlyPendingReturn(e.target.checked)}
                        size="small"
                        color="primary"
                      />
                    )}
                    label="Only pending return"
                  />
                  <Button
                    variant="contained"
                    onClick={handleLoadDamagedItems}
                    disabled={damagedLoading}
                  >
                    {damagedLoading ? 'Loading…' : 'Load'}
                  </Button>
                </Stack>
              </Grid>
            </Grid>

            {damagedError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {damagedError}
              </Alert>
            )}

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f8f9fa' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Program</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Beneficiary</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>RSBSA</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Barangay</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Qty</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Unit</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Pending Return</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Damage Reason</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Reported At</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {damagedItems.map((row) => (
                    <TableRow key={row.item_id}>
                      <TableCell>
                        <Typography variant="body2" fontWeight="600">
                          {row.program?.title || '—'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          ID: {row.program?.id ?? '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {row.beneficiary?.name || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>{row.beneficiary?.rsbsa_number || '—'}</TableCell>
                      <TableCell>{row.beneficiary?.barangay || '—'}</TableCell>
                      <TableCell>{row.item_name}</TableCell>
                      <TableCell align="right">{row.quantity}</TableCell>
                      <TableCell>{row.unit}</TableCell>
                      <TableCell>
                        <Chip
                          label={row.item_status || 'damaged'}
                          size="small"
                          color="error"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        {row.has_pending_return ? (
                          <Chip label="Yes" size="small" color="warning" />
                        ) : (
                          <Chip label="No" size="small" variant="outlined" />
                        )}
                      </TableCell>
                      <TableCell sx={{ maxWidth: 260 }}>
                        <Typography variant="body2" noWrap title={row.damage?.reason}>
                          {row.damage?.reason || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {row.damage?.reported_at || '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}

                  {!damagedLoading && damagedItems.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={11}>
                        <Box sx={{ p: 3, textAlign: 'center' }}>
                          <Typography variant="body2" color="text.secondary">
                            No damaged items found for the current filters.
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </Box>

      {/* Batch History Dialog */}
      <Dialog 
        open={batchHistoryOpen} 
        onClose={() => setBatchHistoryOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <History color="primary" />
            <Box>
              <Typography variant="h6" fontWeight="600">
                Batch Movement History
              </Typography>
              {selectedBatch && (
                <Typography variant="caption" color="text.secondary">
                  {selectedBatch.batch_number} • {selectedBatch.location}
                </Typography>
              )}
            </Box>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          {loadingHistory ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Quantity</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Destination</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Reference</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {batchHistory.map((record, index) => {
                    // Check if this is a damage transaction
                    const isDamageTransaction = record.transaction_type === 'damage' || 
                                                record.type === 'damage' ||
                                                (record.reference && record.reference.includes('DAMAGE'));
                    
                    // Extract damaged quantity from remarks if available
                    let displayQuantity = record.quantity || '0';
                    if (isDamageTransaction && record.remarks) {
                      const damageMatch = (record.remarks || '').match(/Quantity Damaged:\s*([\d.,]+)/i);
                      if (damageMatch) {
                        displayQuantity = `${parseFloat(damageMatch[1].replace(/,/g, '')) || 0} (damaged)`;
                      } else {
                        displayQuantity = `${record.quantity || 0} (damaged)`;
                      }
                    }
                    
                    // Determine movement type display
                    const movementTypeDisplay = isDamageTransaction ? 'Damage' : 
                                               (record.type === 'stock_in' ? 'Stock In' : 
                                                record.type === 'stock_out' ? 'Stock Out' : 
                                                record.type || 'N/A');
                    const movementTypeColor = isDamageTransaction ? 'error' : 
                                             (record.type === 'stock_in' ? 'success' : 'primary');
                    
                    return (
                      <TableRow key={index}>
                        <TableCell>{record.date}</TableCell>
                        <TableCell>
                          <Chip 
                            label={movementTypeDisplay} 
                            size="small"
                            color={movementTypeColor}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography 
                            variant="body2" 
                            color={isDamageTransaction ? 'error.main' : 'inherit'}
                            fontWeight={isDamageTransaction ? 600 : 400}
                          >
                            {displayQuantity}
                          </Typography>
                        </TableCell>
                        <TableCell>{record.destination}</TableCell>
                        <TableCell>{record.reference}</TableCell>
                        <TableCell>
                          <Chip 
                            label={record.status} 
                            size="small"
                            color="success"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBatchHistoryOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Hidden Print Component - Only shows when printing */}
      <Box 
        sx={{ 
          display: 'none',
          '@media print': {
            display: 'block'
          }
        }}
      >
        <InventoryAnalyticsPrintReport
          stockLevels={stockLevels}
          recentMovements={recentMovements}
          summary={summary}
          metrics={metrics}
          filters={{
            search: searchTerm,
            status: statusFilter,
            category: categoryFilter,
            location: locationFilter,
            dateRange: dateRange,
            expiry: expiryFilter
          }}
          damagedItems={damagedItems}
        />
      </Box>
    </Box>
  );
}

export default SummaryReports;