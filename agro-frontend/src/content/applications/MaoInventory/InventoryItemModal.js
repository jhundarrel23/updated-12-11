/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Chip,
  Button,
  Divider,
  CircularProgress,
  Alert,
  Stack,
  TextField,
  InputAdornment,
  Collapse,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress
} from '@mui/material';
import {
  Close,
  Inventory,
  LocationOn,
  CalendarToday,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  ExpandMore,
  ExpandLess,
  Search,
  AttachFile,
  TrendingUp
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

function InventoryItemModal({ open, onClose, item, onRefresh }) {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedBatch, setExpandedBatch] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  useEffect(() => {
    if (open && item?.id) {
      fetchBatches();
    } else {
      setBatches([]);
      setSearchQuery('');
      setExpandedBatch(null);
    }
  }, [open, item?.id]);

  const fetchBatches = async () => {
    if (!item?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams();
      params.append('inventory_id', item.id);
      params.append('per_page', '1000');
      
      const response = await axiosInstance.get(`/api/inventory/batches?${params.toString()}`);
      const batchData = response.data?.data || response.data || [];
      
      if (Array.isArray(batchData)) {
        // Sort: expired first, then by expiry date
        const sortedBatches = batchData.sort((a, b) => {
          if (a.is_expired && !b.is_expired) return -1;
          if (!a.is_expired && b.is_expired) return 1;
          const dateA = new Date(a.expiry_date || 0);
          const dateB = new Date(b.expiry_date || 0);
          return dateA - dateB;
        });
        setBatches(sortedBatches);
      } else {
        setBatches([]);
      }
    } catch (err) {
      console.error('Error fetching batches:', err);
      setError(err.response?.data?.message || err.message || 'Failed to fetch batches');
      setBatches([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredBatches = batches.filter(batch => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      batch.batch_number?.toLowerCase().includes(query) ||
      batch.location?.name?.toLowerCase().includes(query) ||
      batch.source?.toLowerCase().includes(query)
    );
  });

  const handleViewBatchDetails = (batch) => {
    setSelectedBatch(batch);
    setBatchModalOpen(true);
  };

  const handleCloseBatchModal = () => {
    setBatchModalOpen(false);
    setSelectedBatch(null);
    fetchBatches(); // Refresh batches after closing
  };

  const toggleBatchExpand = (batchId) => {
    setExpandedBatch(expandedBatch === batchId ? null : batchId);
  };

  if (!item) return null;

  const stats = {
    totalBatches: batches.length,
    activeBatches: batches.filter(b => !b.is_expired).length,
    expiredBatches: batches.filter(b => b.is_expired).length,
    totalQuantity: batches.reduce((sum, b) => sum + parseFloat(b.current_balance || 0), 0),
    totalValue: batches.reduce((sum, b) => 
      sum + (parseFloat(b.current_balance || 0) * parseFloat(b.unit_cost || 0)), 0
    )
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: { maxHeight: '90vh' }
        }}
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" alignItems="center" gap={2}>
              <Inventory color="primary" />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {item.item_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {item.item_code && `Code: ${item.item_code}`} • {item.unit_of_measure || 'units'}
                </Typography>
              </Box>
            </Box>
            <IconButton onClick={onClose} size="small">
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent dividers>
          {/* Item Summary Stats */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent sx={{ p: 2 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Total Batches
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {stats.totalBatches}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent sx={{ p: 2 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Active Batches
                  </Typography>
                  <Typography variant="h6" color="success.main" sx={{ fontWeight: 600 }}>
                    {stats.activeBatches}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent sx={{ p: 2 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Total Quantity
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {formatQuantity(stats.totalQuantity)} {item.unit_of_measure || 'units'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent sx={{ p: 2 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Total Value
                  </Typography>
                  <Typography variant="h6" color="primary.main" sx={{ fontWeight: 600 }}>
                    {formatCurrency(stats.totalValue)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Search */}
          <Box sx={{ mb: 2 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search batches by number, location, or source..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                )
              }}
            />
          </Box>

          {/* Batches List */}
          {loading ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          ) : filteredBatches.length === 0 ? (
            <Alert severity="info">
              {batches.length === 0 
                ? 'No batches found for this inventory item.'
                : 'No batches match your search criteria.'}
            </Alert>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, width: 50 }} />
                    <TableCell sx={{ fontWeight: 600 }}>Batch Number</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Location</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>Balance</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>Unit Cost</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>Total Value</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Expiry Date</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 600 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredBatches.map((batch) => {
                    const expiryStatus = getExpiryStatus(batch.expiry_date, batch.is_expired);
                    const isExpanded = expandedBatch === batch.id;
                    const stockLevel = batch.initial_balance
                      ? Math.min((batch.current_balance / batch.initial_balance) * 100, 100)
                      : 100;
                    
                    return (
                      <React.Fragment key={batch.id}>
                        <TableRow hover>
                          <TableCell>
                            <IconButton
                              size="small"
                              onClick={() => toggleBatchExpand(batch.id)}
                            >
                              {isExpanded ? <ExpandLess /> : <ExpandMore />}
                            </IconButton>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                              {batch.batch_number}
                            </Typography>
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
                            <Stack spacing={0.5} alignItems="flex-end">
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {formatQuantity(batch.current_balance)} {item.unit_of_measure || 'pcs'}
                              </Typography>
                              <Box sx={{ width: 60 }}>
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
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => handleViewBatchDetails(batch)}
                            >
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                        
                        {/* Expanded Row Details */}
                        <TableRow>
                          <TableCell colSpan={9} sx={{ py: 0, bgcolor: 'grey.50' }}>
                            <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                              <Box sx={{ p: 2 }}>
                                <Grid container spacing={2}>
                                  <Grid item xs={12} md={6}>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                      Batch Information
                                    </Typography>
                                    <Stack spacing={1}>
                                      {batch.source && (
                                        <Typography variant="body2">
                                          <strong>Source:</strong> {batch.source}
                                        </Typography>
                                      )}
                                      {batch.date_received && (
                                        <Typography variant="body2">
                                          <strong>Date Received:</strong> {formatDate(batch.date_received)}
                                        </Typography>
                                      )}
                                      {batch.remarks && (
                                        <Typography variant="body2">
                                          <strong>Remarks:</strong> {batch.remarks}
                                        </Typography>
                                      )}
                                      {batch.initial_balance && (
                                        <Typography variant="body2">
                                          <strong>Initial Balance:</strong> {formatQuantity(batch.initial_balance)} {item.unit_of_measure || 'pcs'}
                                        </Typography>
                                      )}
                                    </Stack>
                                  </Grid>
                                  <Grid item xs={12} md={6}>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                      Stock Information
                                    </Typography>
                                    <Stack spacing={1}>
                                      <Typography variant="body2">
                                        <strong>Current Balance:</strong> {formatQuantity(batch.current_balance)} {item.unit_of_measure || 'pcs'}
                                      </Typography>
                                      <Typography variant="body2">
                                        <strong>Unit Cost:</strong> {formatCurrency(batch.unit_cost)}
                                      </Typography>
                                      <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600 }}>
                                        <strong>Total Value:</strong> {formatCurrency(parseFloat(batch.current_balance || 0) * parseFloat(batch.unit_cost || 0))}
                                      </Typography>
                                    </Stack>
                                  </Grid>
                                  {batch.attachments && batch.attachments.length > 0 && (
                                    <Grid item xs={12}>
                                      <Divider sx={{ my: 1 }} />
                                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                        Attachments ({batch.attachments.length})
                                      </Typography>
                                      <Box display="flex" gap={1} flexWrap="wrap">
                                        {batch.attachments.slice(0, 5).map((att, idx) => (
                                          <Chip
                                            key={idx}
                                            icon={<AttachFile />}
                                            label={att.file_name || 'Attachment'}
                                            size="small"
                                            variant="outlined"
                                          />
                                        ))}
                                        {batch.attachments.length > 5 && (
                                          <Chip
                                            label={`+${batch.attachments.length - 5} more`}
                                            size="small"
                                            variant="outlined"
                                          />
                                        )}
                                      </Box>
                                    </Grid>
                                  )}
                                </Grid>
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
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} variant="contained">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Batch Detail Modal */}
      {selectedBatch && (
        <BatchDetailModal
          open={batchModalOpen}
          onClose={handleCloseBatchModal}
          batch={selectedBatch}
          onRefresh={fetchBatches}
        />
      )}
    </>
  );
}

InventoryItemModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  item: PropTypes.object,
  onRefresh: PropTypes.func
};

InventoryItemModal.defaultProps = {
  item: null,
  onRefresh: null
};

export default InventoryItemModal;

