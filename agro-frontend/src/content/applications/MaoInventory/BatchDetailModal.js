/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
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
  Paper,
  Stack,
  LinearProgress,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar
} from '@mui/material';
import {
  Close,
  LocationOn,
  CalendarToday,
  Person,
  Person as PersonIcon,
  AttachFile,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  Inventory,
  PhotoLibrary
} from '@mui/icons-material';
import axiosInstance from '../../../api/axiosInstance';

const resolveUrl = (pathOrUrl = '') => {
  if (!pathOrUrl) return '';
  if (typeof pathOrUrl === 'object') {
    pathOrUrl = pathOrUrl.url || pathOrUrl.file_path || '';
  }
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const baseUrl = process.env.REACT_APP_API_URL || window.location.origin;
  const cleaned = pathOrUrl.replace(/^\/+/, '');
  const prefixed = cleaned.startsWith('storage/') ? cleaned : `storage/${cleaned}`;
  return `${baseUrl}/${prefixed}`;
};

const isImageAttachment = (attachment = {}) => {
  const mimeType = (attachment.file_type || attachment.mime_type || '').toString().trim().toLowerCase();
  if (mimeType.startsWith('image/')) {
    return true;
  }
  const filename = (attachment.file_name || attachment.file_path || attachment.url || '').toString().toLowerCase();
  return /\.(png|jpe?g|jpeg|gif|bmp|webp|svg)$/i.test(filename);
};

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
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return '—';
  }
};

const formatDateTime = (dateString) => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    return date.toLocaleString('en-PH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '—';
  }
};

function BatchDetailModal({ open, onClose, batch, onRefresh }) {
  const [stockHistory, setStockHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageViewerOpen, setImageViewerOpen] = useState(false);

  useEffect(() => {
    if (open && batch?.id) {
      fetchStockHistory();
    }
  }, [open, batch?.id]);

  const fetchStockHistory = async () => {
    if (!batch?.id) return;
    
    setLoadingHistory(true);
    try {
      const response = await axiosInstance.get(`/api/inventory/stocks/history`, {
        params: {
          batch_id: batch.id,
          per_page: 100
        }
      });
      const historyData = response.data?.data || response.data || [];
      setStockHistory(Array.isArray(historyData) ? historyData : []);
    } catch (err) {
      console.error('Error fetching stock history:', err);
      setStockHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  if (!batch) return null;

  const expiryStatus = batch.is_expired
    ? { color: 'error', label: 'Expired', icon: <ErrorIcon /> }
    : !batch.expiry_date
    ? { color: 'default', label: 'No Expiry', icon: null }
    : (() => {
        const expiry = new Date(batch.expiry_date);
        const today = new Date();
        const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
        if (daysUntilExpiry <= 0) {
          return { color: 'error', label: 'Expired', icon: <ErrorIcon /> };
        } if (daysUntilExpiry <= 30) {
          return { color: 'warning', label: `Expires in ${daysUntilExpiry} days`, icon: <Warning /> };
        } 
          return { color: 'success', label: 'Active', icon: <CheckCircle /> };
        
      })();

  const stockLevel = batch.initial_balance
    ? Math.min((batch.current_balance / batch.initial_balance) * 100, 100)
    : 100;

  const attachments = Array.isArray(batch.attachments) ? batch.attachments : [];
  const imageAttachments = attachments.filter(isImageAttachment);
  const documentAttachments = attachments.filter(att => !isImageAttachment(att));

  const handleImageClick = (attachment) => {
    setSelectedImage(attachment);
    setImageViewerOpen(true);
  };

  const handleCloseImageViewer = () => {
    setImageViewerOpen(false);
    setSelectedImage(null);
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
        <DialogTitle sx={{ pb: 1.5 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" alignItems="center" gap={1.5}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
                <Inventory />
              </Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                  Batch Details
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                  {batch.batch_number}
                </Typography>
              </Box>
            </Box>
            <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent dividers sx={{ px: 3, py: 2 }}>
          {/* Overview Section - Compact Grid */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {/* Item Information */}
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ fontWeight: 600, mb: 1.5 }}>
                  Item Information
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>
                  {batch.inventory?.item_name || 'Unknown Item'}
                </Typography>
                <Stack spacing={1}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <LocationOn fontSize="small" color="action" />
                    <Typography variant="body2">
                      <strong>Location:</strong> {batch.location?.name || 'Unknown'}
                    </Typography>
                  </Box>
                  {batch.source && (
                    <Typography variant="body2">
                      <strong>Source:</strong> {batch.source}
                    </Typography>
                  )}
                  {batch.remarks && (
                    <Typography variant="body2" color="text.secondary">
                      <strong>Remarks:</strong> {batch.remarks}
                    </Typography>
                  )}
                </Stack>
              </Paper>
            </Grid>

            {/* Stock Information */}
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ fontWeight: 600, mb: 1.5 }}>
                  Stock Information
                </Typography>
                <Stack spacing={1.5}>
                  <Box>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                      <Typography variant="body2" color="text.secondary">
                        Current Balance
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatQuantity(batch.current_balance)} {batch.inventory?.unit_of_measure || 'pcs'}
                      </Typography>
                    </Box>
                    {batch.initial_balance && (
                      <>
                        <LinearProgress
                          variant="determinate"
                          value={stockLevel}
                          color={stockLevel > 50 ? 'success' : stockLevel > 20 ? 'warning' : 'error'}
                          sx={{ height: 6, borderRadius: 1, mb: 0.5 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          Initial: {formatQuantity(batch.initial_balance)} {batch.inventory?.unit_of_measure || 'pcs'}
                        </Typography>
                      </>
                    )}
                  </Box>
                  <Divider />
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Unit Cost:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {formatCurrency(batch.unit_cost)}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Total Value:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'primary.main' }}>
                      {formatCurrency(parseFloat(batch.current_balance || 0) * parseFloat(batch.unit_cost || 0))}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            </Grid>

            {/* Dates & Status */}
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ fontWeight: 600, mb: 1.5 }}>
                  Dates & Status
                </Typography>
                <Stack spacing={1.5}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <CalendarToday fontSize="small" color="action" />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Date Received
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatDate(batch.date_received)}
                      </Typography>
                    </Box>
                  </Box>
                  {batch.expiry_date && (
                    <Box display="flex" alignItems="center" gap={1}>
                      <CalendarToday fontSize="small" color="action" />
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Expiry Date
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {formatDate(batch.expiry_date)}
                        </Typography>
                      </Box>
                    </Box>
                  )}
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                      Status
                    </Typography>
                    <Chip
                      icon={expiryStatus.icon}
                      label={expiryStatus.label}
                      color={expiryStatus.color}
                      size="small"
                      variant="outlined"
                      sx={{ fontWeight: 500 }}
                    />
                  </Box>
                </Stack>
              </Paper>
            </Grid>

            {/* Creator Information */}
            {batch.creator_info && (
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ fontWeight: 600, mb: 1.5 }}>
                    Created By
                  </Typography>
                  <Stack spacing={1}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Person fontSize="small" color="action" />
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {batch.creator_info.name || 'Unknown'}
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      Role: {batch.creator_info.role || 'Unknown'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Created: {formatDateTime(batch.created_at)}
                    </Typography>
                  </Stack>
                </Paper>
              </Grid>
            )}

            {/* Attachments - Inline in Overview */}
            {attachments.length > 0 && (
              <Grid item xs={12}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                    <PhotoLibrary fontSize="small" color="action" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      Attachments ({attachments.length})
                    </Typography>
                  </Box>
                  {imageAttachments.length > 0 && (
                    <Box mb={documentAttachments.length > 0 ? 2 : 0}>
                      <Grid container spacing={1.5}>
                        {imageAttachments.slice(0, 6).map((attachment, idx) => (
                          <Grid item xs={6} sm={4} md={2} key={idx}>
                            <Box
                              sx={{
                                position: 'relative',
                                cursor: 'pointer',
                                borderRadius: 1,
                                overflow: 'hidden',
                                border: '1px solid',
                                borderColor: 'divider',
                                '&:hover': {
                                  opacity: 0.8,
                                  borderColor: 'primary.main'
                                }
                              }}
                              onClick={() => handleImageClick(attachment)}
                            >
                              <Box
                                component="img"
                                src={resolveUrl(attachment)}
                                alt={attachment.file_name || 'Attachment'}
                                sx={{
                                  width: '100%',
                                  height: 100,
                                  objectFit: 'cover',
                                  display: 'block'
                                }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                              <Box sx={{ p: 0.5, bgcolor: 'background.paper' }}>
                                <Typography variant="caption" display="block" noWrap sx={{ fontSize: '0.65rem' }}>
                                  {attachment.file_name || 'Image'}
                                </Typography>
                              </Box>
                            </Box>
                          </Grid>
                        ))}
                      </Grid>
                      {imageAttachments.length > 6 && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                          +{imageAttachments.length - 6} more images
                        </Typography>
                      )}
                    </Box>
                  )}
                  {documentAttachments.length > 0 && (
                    <Stack spacing={0.5}>
                      {documentAttachments.map((attachment, idx) => (
                        <Paper
                          key={idx}
                          variant="outlined"
                          sx={{
                            p: 1,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            cursor: 'pointer',
                            '&:hover': {
                              bgcolor: 'action.hover'
                            }
                          }}
                          onClick={() => window.open(resolveUrl(attachment), '_blank')}
                        >
                          <AttachFile fontSize="small" color="action" />
                          <Box flex={1}>
                            <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.875rem' }}>
                              {attachment.file_name || 'Document'}
                            </Typography>
                            {attachment.file_size_formatted && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                                {attachment.file_size_formatted}
                              </Typography>
                            )}
                          </Box>
                        </Paper>
                      ))}
                    </Stack>
                  )}
                </Paper>
              </Grid>
            )}
          </Grid>

          {/* Stock History Section - Directly Below Overview */}
          <Box>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <Inventory fontSize="small" color="action" />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Stock Transactions
              </Typography>
              <Chip 
                label={stockHistory.length} 
                size="small" 
                sx={{ ml: 'auto', fontWeight: 600 }}
              />
            </Box>

            {loadingHistory ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : stockHistory.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 1 }}>
                No stock history available for this batch.
              </Alert>
            ) : (
              <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 400 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#fafafa' }}>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Date & Time</TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Type</TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Movement</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Quantity</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Value</TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Reference</TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Transacted By</TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Program</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600, fontSize: '0.75rem', py: 1 }}>Beneficiaries</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {stockHistory.map((transaction, idx) => {
                      const isStockIn = transaction.movement_type === 'stock_in';
                      const quantity = parseFloat(transaction.quantity || 0);
                      const displayQuantity = isStockIn 
                        ? `+${formatQuantity(Math.abs(quantity))}` 
                        : `-${formatQuantity(Math.abs(quantity))}`;
                      
                      const transactionType = typeof transaction.transaction_type === 'object' 
                        ? (transaction.transaction_type?.label || transaction.transaction_type?.code || 'N/A')
                        : (transaction.transaction_type || 'N/A');
                      
                      const statusValue = transaction.status || transaction.movement_status;
                      const statusLabel = typeof statusValue === 'object'
                        ? (statusValue?.label || statusValue?.code || 'N/A')
                        : (statusValue || 'N/A');
                      
                      const statusString = typeof statusValue === 'object'
                        ? (statusValue?.code || '')
                        : (statusValue || '');
                      
                      return (
                        <TableRow key={transaction.id || idx} hover>
                          <TableCell sx={{ py: 1 }}>
                            <Typography variant="body2" fontWeight="500" sx={{ fontSize: '0.875rem' }}>
                              {formatDate(transaction.transaction_date || transaction.occurred_at || transaction.created_at)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                              {formatDateTime(transaction.occurred_at || transaction.created_at || transaction.transaction_date).split(' ').slice(1).join(' ') || ''}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ py: 1 }}>
                            <Chip
                              label={transactionType}
                              size="small"
                              sx={{
                                fontWeight: 600,
                                fontSize: '0.7rem',
                                height: 20,
                                bgcolor: isStockIn ? '#d1fae5' : '#fee2e2',
                                color: isStockIn ? '#065f46' : '#991b1b'
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ py: 1 }}>
                            <Chip
                              label={isStockIn ? 'Stock In' : 'Stock Out'}
                              size="small"
                              color={isStockIn ? 'success' : 'error'}
                              variant="outlined"
                              sx={{ fontWeight: 600, fontSize: '0.7rem', height: 20 }}
                            />
                          </TableCell>
                          <TableCell align="right" sx={{ py: 1 }}>
                            <Typography 
                              variant="body2" 
                              fontWeight="600"
                              sx={{ color: isStockIn ? '#059669' : '#dc2626', fontSize: '0.875rem' }}
                            >
                              {displayQuantity} {batch.inventory?.unit_of_measure || batch.inventory?.unit || 'pcs'}
                            </Typography>
                          </TableCell>
                          <TableCell align="right" sx={{ py: 1 }}>
                            <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.875rem' }}>
                              {formatCurrency(transaction.total_value || 0)}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ py: 1 }}>
                            <Chip
                              label={statusLabel}
                              size="small"
                              sx={{
                                fontWeight: 600,
                                fontSize: '0.7rem',
                                height: 20,
                                bgcolor: statusString === 'completed' 
                                  ? '#dbeafe' 
                                  : statusString === 'pending'
                                  ? '#fef3c7'
                                  : '#f3f4f6',
                                color: statusString === 'completed'
                                  ? '#1e40af'
                                  : statusString === 'pending'
                                  ? '#92400e'
                                  : '#374151'
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ py: 1 }}>
                            <Typography variant="body2" noWrap sx={{ fontSize: '0.875rem' }}>
                              {transaction.reference_number || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ py: 1 }}>
                            <Box display="flex" alignItems="center" gap={0.5}>
                              <PersonIcon sx={{ fontSize: '0.75rem', color: 'text.secondary' }} />
                              <Box>
                                <Typography variant="body2" noWrap sx={{ fontSize: '0.875rem' }}>
                                  {transaction.transacted_by?.name || 'System'}
                                </Typography>
                                {transaction.transacted_by?.role && (
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.7rem' }}>
                                    {transaction.transacted_by.role}
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                          </TableCell>
                          <TableCell sx={{ py: 1 }}>
                            {transaction.distribution_summary?.program_title ? (
                              <>
                                <Typography variant="body2" fontWeight="500" noWrap sx={{ fontSize: '0.875rem' }}>
                                  {transaction.distribution_summary.program_title}
                                </Typography>
                                {transaction.distribution_summary.program_barangay && (
                                  <Typography variant="caption" color="text.secondary" display="block" noWrap sx={{ fontSize: '0.7rem' }}>
                                    {transaction.distribution_summary.program_barangay}
                                  </Typography>
                                )}
                              </>
                            ) : (
                              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                                —
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell align="center" sx={{ py: 1 }}>
                            {transaction.distribution_summary?.total_beneficiaries ? (
                              <Chip
                                label={transaction.distribution_summary.total_beneficiaries}
                                size="small"
                                sx={{
                                  fontWeight: 600,
                                  fontSize: '0.7rem',
                                  height: 20,
                                  bgcolor: '#eff6ff',
                                  color: '#1e40af'
                                }}
                              />
                            ) : (
                              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                                —
                              </Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} variant="contained" size="small">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Image Viewer Modal */}
      {selectedImage && (
        <Dialog
          open={imageViewerOpen}
          onClose={handleCloseImageViewer}
          maxWidth="md"
          fullWidth
          PaperProps={{
            sx: { bgcolor: 'rgba(0,0,0,0.9)' }
          }}
        >
          <DialogTitle>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="h6" sx={{ color: 'white' }}>
                {selectedImage.file_name || 'Image'}
              </Typography>
              <IconButton onClick={handleCloseImageViewer} sx={{ color: 'white' }}>
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent>
            <Box
              component="img"
              src={resolveUrl(selectedImage)}
              alt={selectedImage.file_name || 'Image'}
              sx={{
                width: '100%',
                height: 'auto',
                maxHeight: '70vh',
                objectFit: 'contain'
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

BatchDetailModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  batch: PropTypes.object,
  onRefresh: PropTypes.func
};

BatchDetailModal.defaultProps = {
  batch: null,
  onRefresh: null
};

export default BatchDetailModal;
