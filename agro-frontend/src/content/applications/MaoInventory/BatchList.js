/* eslint-disable no-unused-vars */
import { useState, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import {
  Card,
  CardContent,
  Box,
  Typography,
  Alert,
  Button,
  CircularProgress,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Tooltip,
  Paper,
  Stack,
  LinearProgress,
  alpha,
  useTheme
} from '@mui/material';
import {
  Search,
  Refresh,
  FilterList,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  Visibility,
  Inventory,
  CalendarToday,
  LocationOn,
  AttachFile,
  TrendingUp,
  TrendingDown
} from '@mui/icons-material';
import axiosInstance from '../../../api/axiosInstance';
import BatchDetailModal from './BatchDetailModal';

const formatCurrency = (value) => {
  if (!value || value === 0) return '₱0.00';
  return `₱${parseFloat(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const formatQuantity = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 100) / 100;
  return rounded.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '—';
  }
};

const getExpiryStatus = (expiryDate, isExpired) => {
  if (isExpired) return { color: 'error', label: 'Expired', icon: <ErrorIcon fontSize="small" /> };
  
  if (!expiryDate) return { color: 'default', label: 'No Expiry', icon: null };
  
  const expiry = new Date(expiryDate);
  const today = new Date();
  const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry <= 0) {
    return { color: 'error', label: 'Expired', icon: <ErrorIcon fontSize="small" /> };
  } if (daysUntilExpiry <= 30) {
    return { color: 'warning', label: `Expires in ${daysUntilExpiry} days`, icon: <Warning fontSize="small" /> };
  } 
    return { color: 'success', label: 'Active', icon: <CheckCircle fontSize="small" /> };
  
};

const getStockLevel = (currentBalance, initialBalance) => {
  if (!initialBalance || initialBalance === 0) return 0;
  return Math.min((currentBalance / initialBalance) * 100, 100);
};

function BatchList({ onViewBatch }) {
  const theme = useTheme();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  
  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [inventoryOptions, setInventoryOptions] = useState([]);
  const [locationOptions, setLocationOptions] = useState([]);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchBatches = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params = new URLSearchParams();
      if (inventoryFilter) params.append('inventory_id', inventoryFilter);
      if (locationFilter) params.append('location_id', locationFilter);
      if (statusFilter === 'expired') params.append('is_expired', 'true');
      if (statusFilter === 'active') params.append('is_expired', 'false');
      if (statusFilter === 'near_expiry') params.append('near_expiry', 'true');
      params.append('per_page', '1000'); // Get all batches for admin view
      
      const response = await axiosInstance.get(`/api/inventory/batches?${params.toString()}`);
      const batchData = response.data?.data || response.data || [];
      
      if (Array.isArray(batchData)) {
        // Sort by expiry date (expired first, then by date)
        const sortedBatches = batchData.sort((a, b) => {
          if (a.is_expired && !b.is_expired) return -1;
          if (!a.is_expired && b.is_expired) return 1;
          const dateA = new Date(a.expiry_date || 0);
          const dateB = new Date(b.expiry_date || 0);
          return dateA - dateB;
        });
        setBatches(sortedBatches);
      } else {
        throw new Error('Invalid data structure received');
      }
    } catch (err) {
      console.error('Error fetching batches:', err);
      let errorMessage = 'Failed to load batch data';
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const [invRes, locRes] = await Promise.all([
        axiosInstance.get('/api/inventory/items'),
        axiosInstance.get('/api/inventory/locations')
      ]);
      const invData = Array.isArray(invRes.data) ? invRes.data : invRes.data?.data || [];
      const locData = Array.isArray(locRes.data) ? locRes.data : locRes.data?.data || [];
      setInventoryOptions(invData);
      setLocationOptions(locData);
    } catch (e) {
      console.error('Error fetching options:', e);
    }
  };

  useEffect(() => {
    fetchOptions();
    fetchBatches();
  }, [inventoryFilter, locationFilter, statusFilter]);

  // Filtered batches
  const filteredBatches = useMemo(() => {
    return batches.filter(batch => {
      const matchesSearch = !searchTerm || 
        batch.batch_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        batch.inventory?.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        batch.location?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        batch.source?.toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchesSearch;
    });
  }, [batches, searchTerm]);

  // Stats calculation
  const stats = useMemo(() => {
    const total = filteredBatches.length;
    const expired = filteredBatches.filter(b => b.is_expired).length;
    const nearExpiry = filteredBatches.filter(b => {
      if (b.is_expired || !b.expiry_date) return false;
      const expiry = new Date(b.expiry_date);
      const today = new Date();
      const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
      return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
    }).length;
    const totalValue = filteredBatches.reduce((sum, batch) => 
      sum + (parseFloat(batch.current_balance || 0) * parseFloat(batch.unit_cost || 0)), 0
    );
    const totalQuantity = filteredBatches.reduce((sum, batch) => 
      sum + parseFloat(batch.current_balance || 0), 0
    );
    
    return { total, expired, nearExpiry, totalValue, totalQuantity };
  }, [filteredBatches]);

  const handleViewBatch = (batch) => {
    setSelectedBatch(batch);
    setModalOpen(true);
    if (onViewBatch) onViewBatch(batch);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedBatch(null);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedBatches = filteredBatches.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Box display="flex" flexDirection="column" alignItems="center" gap={2} py={4}>
            <CircularProgress size={40} />
            <Typography variant="body2" color="text.secondary">
              Loading batch data...
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={fetchBatches}>
                <Refresh sx={{ mr: 1 }} />
                Retry
              </Button>
            }
          >
            <Typography variant="body2">
              <strong>Error loading batches:</strong>
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              {error}
            </Typography>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Box sx={{ p: 3 }}>
        {/* Quick Stats */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1,
                      bgcolor: 'primary.light',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Inventory sx={{ color: 'primary.main' }} />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Total Batches
                    </Typography>
                    <Typography variant="h6">
                      {stats.total}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1,
                      bgcolor: 'error.light',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <ErrorIcon color="error" />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Expired
                    </Typography>
                    <Typography variant="h6" color="error.main">
                      {stats.expired}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1,
                      bgcolor: 'warning.light',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Warning color="warning" />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Near Expiry
                    </Typography>
                    <Typography variant="h6" color="warning.main">
                      {stats.nearExpiry}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1,
                      bgcolor: 'success.light',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <TrendingUp color="success" />
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Total Value
                    </Typography>
                    <Typography variant="h6" color="success.main">
                      {formatCurrency(stats.totalValue)}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters */}
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search by batch number, item name, location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search />
                      </InputAdornment>
                    )
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Inventory</InputLabel>
                  <Select
                    value={inventoryFilter}
                    onChange={(e) => setInventoryFilter(e.target.value)}
                    label="Inventory"
                  >
                    <MenuItem value="">All Items</MenuItem>
                    {inventoryOptions.map((item) => (
                      <MenuItem key={item.id} value={item.id}>
                        {item.item_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Location</InputLabel>
                  <Select
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    label="Location"
                  >
                    <MenuItem value="">All Locations</MenuItem>
                    {locationOptions.map((loc) => (
                      <MenuItem key={loc.id} value={loc.id}>
                        {loc.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    label="Status"
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="expired">Expired</MenuItem>
                    <MenuItem value="near_expiry">Near Expiry</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={2}>
                <Box display="flex" gap={1}>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<FilterList />}
                    onClick={() => {
                      setInventoryFilter('');
                      setLocationFilter('');
                      setStatusFilter('');
                      setSearchTerm('');
                    }}
                    fullWidth
                  >
                    Clear
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={fetchBatches}
                  >
                    <Refresh />
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Batches Table */}
        <Card elevation={1} sx={{ borderRadius: 2 }}>
          <TableContainer>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Batch Number
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Item
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Location
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Current Balance
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Unit Cost
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Total Value
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Expiry Date
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Status
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 600, bgcolor: 'grey.50' }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedBatches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
                        <Inventory sx={{ fontSize: 48, color: 'grey.400' }} />
                        <Typography variant="h6" color="text.secondary">
                          No batches found
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Try adjusting your filters or add a new batch
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedBatches.map((batch) => {
                    const expiryStatus = getExpiryStatus(batch.expiry_date, batch.is_expired);
                    const stockLevel = getStockLevel(batch.current_balance, batch.initial_balance || batch.current_balance);
                    const unit = batch.inventory?.unit_of_measure || 'pcs';
                    
                    return (
                      <TableRow
                        key={batch.id}
                        hover
                        sx={{
                          '&:hover': {
                            backgroundColor: 'action.hover'
                          }
                        }}
                      >
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                            {batch.batch_number}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.5}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {batch.inventory?.item_name || 'Unknown Item'}
                            </Typography>
                            {batch.source && (
                              <Typography variant="caption" color="text.secondary">
                                Source: {batch.source}
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={0.5}>
                            <LocationOn fontSize="small" color="action" />
                            <Typography variant="body2">
                              {batch.location?.name || 'Unknown'}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          <Stack spacing={1} alignItems="flex-end">
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {formatQuantity(batch.current_balance)} {unit}
                            </Typography>
                            <Box sx={{ width: 80 }}>
                              <LinearProgress
                                variant="determinate"
                                value={stockLevel}
                                color={stockLevel > 50 ? 'success' : stockLevel > 20 ? 'warning' : 'error'}
                                sx={{ height: 4, borderRadius: 2 }}
                              />
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {formatCurrency(batch.unit_cost)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {formatCurrency(parseFloat(batch.current_balance || 0) * parseFloat(batch.unit_cost || 0))}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={0.5}>
                            <CalendarToday fontSize="small" color="action" />
                            <Typography variant="body2">
                              {formatDate(batch.expiry_date)}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            icon={expiryStatus.icon}
                            label={expiryStatus.label}
                            color={expiryStatus.color}
                            size="small"
                            variant="outlined"
                            sx={{ fontWeight: 500 }}
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleViewBatch(batch)}
                            >
                              <Visibility />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={filteredBatches.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            showFirstButton
            showLastButton
            sx={{
              borderTop: '1px solid',
              borderColor: 'divider',
              bgcolor: 'grey.50'
            }}
          />
        </Card>
      </Box>

      {/* Batch Detail Modal */}
      {selectedBatch && (
        <BatchDetailModal
          open={modalOpen}
          onClose={handleCloseModal}
          batch={selectedBatch}
          onRefresh={fetchBatches}
        />
      )}
    </>
  );
}

BatchList.propTypes = {
  onViewBatch: PropTypes.func
};

BatchList.defaultProps = {
  onViewBatch: null
};

export default BatchList;

