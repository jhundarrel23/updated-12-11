/* eslint-disable no-alert */
/* eslint-disable eqeqeq */
/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Grid,
  Card,
  Chip,
  Button,
  CircularProgress,
  Divider,
  TextField,
  InputAdornment,
  Collapse,
  Select,
  MenuItem,
  FormControl,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Paper,
  Snackbar,
  Alert,
  Drawer,
  Stack
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import PersonIcon from '@mui/icons-material/Person';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PhoneIcon from '@mui/icons-material/Phone';
import BadgeIcon from '@mui/icons-material/Badge';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import DownloadIcon from '@mui/icons-material/Download';
import CategoryIcon from '@mui/icons-material/Category';
import QrCodeIcon from '@mui/icons-material/QrCode';
import HistoryIcon from '@mui/icons-material/History';
import { useItemOverviewModal } from './useItemOverviewModal';
import axiosInstance from '../../../../api/axiosInstance';
import ProgramDetailsModal from '../../Program/ProgramDetailsModal';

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

// ✅ SEPARATE RESERVATIONS MODAL COMPONENT
function ReservationsModal({ open, onClose, batch, item, getUnitDisplay, formatDateTime, getItemStatusColor }) {
  if (!batch || !open) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: { maxHeight: '90vh' }
      }}
    >
      {/* Header */}
      <Box sx={{ p: 2.5, borderBottom: '1px solid #e5e7eb' }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h6" fontWeight="600" display="flex" alignItems="center" gap={1}>
              <AssignmentIcon sx={{ color: '#2563eb' }} />
              Reservations: {batch.batch_number}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {batch.location} • {batch.programs?.length || 0} Program{batch.programs?.length !== 1 ? 's' : ''}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Content */}
      <DialogContent sx={{ p: 3 }}>

        {/* Programs */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {batch.programs?.map((program, index) => (
            <Card key={program.program_id} variant="outlined">
              <Box sx={{ p: 2.5 }}>
                {/* Program Header */}
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Box>
                    <Typography variant="subtitle1" fontWeight="600" display="flex" alignItems="center" gap={1}>
                      📋 {program.program_title}
                    </Typography>
                    <Box display="flex" gap={1} mt={1}>
                      <Chip 
                        icon={<LocationOnIcon sx={{ fontSize: '0.875rem !important' }} />}
                        label={program.program_barangay} 
                        size="small" 
                      />
                      <Chip 
                        label={program.program_status} 
                        size="small" 
                        color={program.program_status === 'ongoing' ? 'success' : 'default'}
                      />
                      <Chip 
                        label={`${program.beneficiaries?.length || 0} Beneficiaries`}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="caption" color="text.secondary" fontWeight="600">TOTAL ALLOCATED</Typography>
                    <Typography variant="h5" fontWeight="bold" color="primary">
                      {program.total_quantity} {getUnitDisplay(item?.unit_of_measure)}
                    </Typography>
                  </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Beneficiaries Table */}
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#f3f4f6' }}>
                        <TableCell sx={{ fontWeight: 600, width: '25%' }}>Beneficiary</TableCell>
                        <TableCell sx={{ fontWeight: 600, width: '15%' }}>RSBSA</TableCell>
                        <TableCell sx={{ fontWeight: 600, width: '15%' }}>Location</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, width: '10%' }}>Quantity</TableCell>
                        <TableCell sx={{ fontWeight: 600, width: '15%' }}>Status</TableCell>
                        <TableCell sx={{ fontWeight: 600, width: '20%' }}>Timeline</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {program.beneficiaries?.map((beneficiary) => {
                        const statusInfo = getItemStatusColor(beneficiary.status);
                        return (
                          <TableRow key={beneficiary.item_id} hover>
                            <TableCell>
                              <Box display="flex" alignItems="center" gap={1}>
                                <PersonIcon sx={{ fontSize: '1.2rem', color: 'text.secondary' }} />
                                <Box>
                                  <Typography variant="body2" fontWeight="600">
                                    {beneficiary.beneficiary_name}
                                  </Typography>
                                  {beneficiary.contact_number && (
                                    <Typography variant="caption" color="text.secondary" display="flex" alignItems="center" gap={0.5}>
                                      <PhoneIcon sx={{ fontSize: '0.75rem' }} />
                                      {beneficiary.contact_number}
                                    </Typography>
                                  )}
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Box display="flex" alignItems="center" gap={0.5}>
                                <BadgeIcon sx={{ fontSize: '0.875rem', color: 'text.secondary' }} />
                                <Typography variant="body2">
                                  {beneficiary.rsbsa_number}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {beneficiary.barangay || '—'}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight="600">
                                {beneficiary.quantity}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={statusInfo.label}
                                size="small"
                                sx={{
                                  bgcolor: statusInfo.bgColor,
                                  color: statusInfo.color,
                                  fontWeight: 600,
                                  fontSize: '0.7rem'
                                }}
                              />
                              {beneficiary.attempt_count > 0 && (
                                <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
                                  {beneficiary.attempt_count} attempt{beneficiary.attempt_count !== 1 ? 's' : ''}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell>
                              <Typography variant="caption" color="text.secondary" display="block">
                                Allocated: {formatDateTime(beneficiary.allocated_at)}
                              </Typography>
                              {beneficiary.distributed_at && (
                                <Typography variant="caption" display="block" color="success.main" sx={{ mt: 0.5 }}>
                                  ✓ Delivered: {formatDateTime(beneficiary.distributed_at)}
                                </Typography>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            </Card>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
}

ReservationsModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  batch: PropTypes.object,
  item: PropTypes.object,
  getUnitDisplay: PropTypes.func.isRequired,
  formatDateTime: PropTypes.func.isRequired,
  getItemStatusColor: PropTypes.func.isRequired,
};

// ✅ BATCH HISTORY MODAL COMPONENT
function BatchHistoryModal({ open, onClose, batch, item, getUnitDisplay, formatDateTime, formatDate, onViewProgram }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && batch?.id) {
      fetchHistory();
    } else {
      setHistory([]);
      setError(null);
    }
  }, [open, batch?.id]);

  const fetchHistory = async () => {
    if (!batch?.id) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get('/api/inventory/stocks/history', {
        params: {
          batch_id: batch.id,
          per_page: 100
        }
      });
      const historyData = response.data?.data || response.data || [];
      const allHistory = Array.isArray(historyData) ? historyData : [];
      
      // Filter out updated pending records (DAMAGE-RETURN-*) that are just status updates
      // Only show the final verification records (STOCKROOM-VERIFY-*)
      const filteredHistory = allHistory.filter((stock) => {
        // Filter out updated pending records that are just status updates
        if (stock.reference_number?.startsWith('DAMAGE-RETURN-') && 
            stock.movement_status === 'stock_room_verified' &&
            stock.transaction_type === 'damage') {
          // Check if there's a corresponding STOCKROOM-VERIFY-DAMAGE record for this item
          const hasVerificationRecord = allHistory.some(s => 
            s.reference_number?.startsWith('STOCKROOM-VERIFY-DAMAGE-') &&
            s.transaction_type === 'damage' &&
            s.movement_status === 'stock_room_verified' &&
            s.program_item_batch_id === stock.program_item_batch_id &&
            s.inventory_batch_id === stock.inventory_batch_id
          );
          if (hasVerificationRecord) {
            // Skip this record - it's just a status update, the verification record will be shown instead
            return false;
          }
        }
        return true;
      });
      
      setHistory(filteredHistory);
    } catch (err) {
      console.error('Error fetching batch history:', err);
      setError(err.response?.data?.message || 'Failed to load transaction history');
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    if (value >= 1000) {
      return `₱${(value / 1000).toFixed(1)}K`;
    }
    return `₱${parseFloat(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatQuantity = (value) => {
    return parseFloat(value || 0).toLocaleString(undefined, { 
      minimumFractionDigits: 0, 
      maximumFractionDigits: 2 
    });
  };

  if (!batch || !open) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xl"
      fullWidth
      PaperProps={{
        sx: { maxHeight: '95vh', maxWidth: '95vw' }
      }}
    >
      {/* Header */}
      <Box sx={{ p: 2.5, borderBottom: '1px solid #e5e7eb' }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h6" fontWeight="600" display="flex" alignItems="center" gap={1}>
              <HistoryIcon sx={{ color: '#2563eb' }} />
              Transaction History: {batch.batch_number}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {batch.location?.name || 'No location'} • {history.length} Transaction{history.length !== 1 ? 's' : ''}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Content */}
      <DialogContent sx={{ p: 3 }}>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" flexDirection="column" py={6}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" mt={2}>
              Loading transaction history...
            </Typography>
          </Box>
        ) : error ? (
          <Box sx={{ p: 3, textAlign: 'center', bgcolor: '#fee2e2', borderRadius: 2, border: '1px solid #fecaca' }}>
            <WarningAmberIcon sx={{ fontSize: '3rem', color: '#dc2626', mb: 1 }} />
            <Typography variant="body2" fontWeight="600" color="#dc2626">
              Error Loading History
            </Typography>
            <Typography variant="caption" color="#dc2626">{error}</Typography>
          </Box>
        ) : history.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center', bgcolor: '#f9fafb', borderRadius: 2, border: '1px dashed #e5e7eb' }}>
            <HistoryIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary" fontWeight="600">
              No transaction history found
            </Typography>
            <Typography variant="caption" color="text.secondary">
              This batch has no recorded transactions yet.
            </Typography>
          </Box>
        ) : (
          <TableContainer 
            component={Paper} 
            variant="outlined"
            sx={{ 
              maxHeight: 'calc(95vh - 200px)',
              overflowX: 'auto'
            }}
          >
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow sx={{ bgcolor: '#f3f4f6' }}>
                  <TableCell sx={{ fontWeight: 600, minWidth: '160px', width: '14%' }}>Date & Time</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: '100px', width: '9%' }}>Type</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: '100px', width: '9%' }}>Movement</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, minWidth: '100px', width: '9%' }}>Quantity</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, minWidth: '100px', width: '9%' }}>Value</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: '110px', width: '10%' }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: '120px', width: '11%' }}>Reference</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: '140px', width: '13%' }}>Transacted By</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: '150px', width: '13%' }}>Program</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 600, minWidth: '80px', width: '7%' }}>Beneficiaries</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 600, minWidth: '120px' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map((transaction, idx) => {
                  // Check if this is a damage transaction
                  const isDamageTransaction = transaction.transaction_type === 'damage' && 
                                              transaction.movement_status === 'stock_room_verified';
                  
                  const isStockIn = transaction.movement_type === 'stock_in';
                  const quantity = parseFloat(transaction.quantity || 0);
                  
                  // For damage transactions, extract damaged quantity from remarks
                  let displayQuantity;
                  if (isDamageTransaction) {
                    // Extract damaged quantity from remarks
                    const damageMatch = (transaction.remarks || '').match(/Quantity Damaged:\s*([\d.,]+)/i);
                    if (damageMatch) {
                      const damagedQty = parseFloat(damageMatch[1].replace(/,/g, '')) || 0;
                      displayQuantity = `${formatQuantity(damagedQty)} (damaged)`;
                    } else {
                      displayQuantity = `0 (damaged)`;
                    }
                  } else {
                    displayQuantity = isStockIn ? `+${formatQuantity(Math.abs(quantity))}` : `-${formatQuantity(Math.abs(quantity))}`;
                  }
                  
                  // Handle transaction_type - could be string or object
                  const transactionType = typeof transaction.transaction_type === 'object' 
                    ? (transaction.transaction_type?.label || transaction.transaction_type?.code || 'N/A')
                    : (transaction.transaction_type || 'N/A');
                  
                  // Handle status - could be string or object
                  const statusValue = transaction.status || transaction.movement_status;
                  const statusLabel = typeof statusValue === 'object'
                    ? (statusValue?.label || statusValue?.code || 'N/A')
                    : (statusValue || 'N/A');
                  
                  const statusString = typeof statusValue === 'object'
                    ? (statusValue?.code || '')
                    : (statusValue || '');
                  
                  // Determine movement type display - show "Damage" for damage transactions
                  const movementTypeDisplay = isDamageTransaction ? 'Damage' : (isStockIn ? 'Stock In' : 'Stock Out');
                  const movementTypeColor = isDamageTransaction ? 'error' : (isStockIn ? 'success' : 'error');
                  
                  // Get unit from transaction inventory or fallback to item
                  const unit = transaction.inventory?.unit_of_measure || 
                              transaction.inventory?.unit || 
                              item?.unit_of_measure || 
                              'unit';
                  
                  // Calculate value: use total_value if available, otherwise calculate from quantity * unit_cost
                  let displayValue = transaction.total_value || 0;
                  if (displayValue === 0 && (isStockIn || transaction.transaction_type === 'return')) {
                    // For stock_in or return transactions, calculate value if total_value is 0
                    const qty = parseFloat(transaction.quantity || 0);
                    const unitCost = parseFloat(transaction.unit_cost || 0);
                    if (qty > 0 && unitCost > 0) {
                      displayValue = qty * unitCost;
                    }
                  }
                  
                  const programId = transaction.distribution_summary?.program_id;
                  
                  return (
                    <TableRow key={transaction.id || idx} hover>
                      <TableCell sx={{ minWidth: '160px' }}>
                        <Typography variant="body2" fontWeight="500" noWrap>
                          {formatDate(transaction.transaction_date)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block" noWrap>
                          {formatDateTime(transaction.transaction_date).split(' ').slice(1).join(' ') || formatDateTime(transaction.occurred_at || transaction.created_at).split(' ').slice(1).join(' ') || ''}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={transactionType}
                          size="small"
                          sx={{
                            fontWeight: 600,
                            fontSize: '0.7rem',
                            bgcolor: isStockIn ? '#d1fae5' : '#fee2e2',
                            color: isStockIn ? '#065f46' : '#991b1b'
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={movementTypeDisplay}
                          size="small"
                          color={movementTypeColor}
                          variant="outlined"
                          sx={{ fontWeight: 600, fontSize: '0.7rem' }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Typography 
                          variant="body2" 
                          fontWeight="600"
                          sx={{ 
                            color: isDamageTransaction ? '#dc2626' : (isStockIn ? '#059669' : '#dc2626')
                          }}
                        >
                          {displayQuantity} {getUnitDisplay(unit)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight="600">
                          {formatCurrency(displayValue)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={statusLabel}
                          size="small"
                          sx={{
                            fontWeight: 600,
                            fontSize: '0.7rem',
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
                      <TableCell>
                        <Typography variant="body2" noWrap>
                          {transaction.reference_number || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={0.5}>
                          <PersonIcon sx={{ fontSize: '0.875rem', color: 'text.secondary' }} />
                          <Box>
                            <Typography variant="body2" noWrap>
                              {transaction.transacted_by?.name || 'System'}
                            </Typography>
                            {transaction.transacted_by?.role && (
                              <Typography variant="caption" color="text.secondary" display="block">
                                {transaction.transacted_by.role}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        {transaction.distribution_summary?.program_title ? (
                          <>
                            <Typography variant="body2" fontWeight="500" noWrap>
                              {transaction.distribution_summary.program_title}
                            </Typography>
                            {transaction.distribution_summary.program_barangay && (
                              <Typography variant="caption" color="text.secondary" display="block" noWrap>
                                {transaction.distribution_summary.program_barangay}
                              </Typography>
                            )}
                          </>
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            —
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        {transaction.distribution_summary?.total_beneficiaries ? (
                          <Chip
                            label={transaction.distribution_summary.total_beneficiaries}
                            size="small"
                            sx={{
                              fontWeight: 600,
                              fontSize: '0.7rem',
                              bgcolor: '#eff6ff',
                              color: '#1e40af'
                            }}
                          />
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            —
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        {programId ? (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<VisibilityIcon fontSize="small" />}
                            onClick={() => onViewProgram && onViewProgram(programId)}
                            sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                          >
                            View Program
                          </Button>
                        ) : (
                          <Typography variant="body2" color="text.secondary">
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
      </DialogContent>
    </Dialog>
  );
}

BatchHistoryModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  batch: PropTypes.object,
  item: PropTypes.object,
  getUnitDisplay: PropTypes.func.isRequired,
  formatDateTime: PropTypes.func.isRequired,
  formatDate: PropTypes.func.isRequired,
  onViewProgram: PropTypes.func,
};

// ✅ IMAGE VIEWER MODAL COMPONENT
function ImageViewerModal({ open, onClose, images, currentIndex, onNext, onPrevious, zoom, onZoomIn, onZoomOut, onDownload }) {
  if (!open || !images || images.length === 0) return null;

  const currentImage = images[currentIndex];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      fullScreen
      PaperProps={{
        sx: { bgcolor: 'rgba(0, 0, 0, 0.95)' }
      }}
    >
      <Box sx={{ position: 'relative', height: '100%' }}>
        {/* Header */}
        <Box sx={{ 
          p: 2, 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          bgcolor: 'rgba(0, 0, 0, 0.8)',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10
        }}>
          <Typography variant="body2" sx={{ color: 'white' }}>
            {currentImage?.name} ({currentIndex + 1} / {images.length})
          </Typography>
          <Box display="flex" gap={1}>
            <IconButton onClick={onZoomOut} sx={{ color: 'white' }} size="small">
              <ZoomOutIcon />
            </IconButton>
            <Typography sx={{ color: 'white', px: 1, display: 'flex', alignItems: 'center' }}>
              {Math.round(zoom * 100)}%
            </Typography>
            <IconButton onClick={onZoomIn} sx={{ color: 'white' }} size="small">
              <ZoomInIcon />
            </IconButton>
            <IconButton onClick={onDownload} sx={{ color: 'white' }} size="small">
              <DownloadIcon />
            </IconButton>
            <IconButton onClick={onClose} sx={{ color: 'white' }} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>

        {/* Image Display */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', position: 'relative' }}>
          {images.length > 1 && (
            <IconButton
              onClick={onPrevious}
              sx={{
                position: 'absolute',
                left: 16,
                color: 'white',
                bgcolor: 'rgba(255, 255, 255, 0.1)',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.2)' }
              }}
            >
              <NavigateBeforeIcon />
            </IconButton>
          )}

          {currentImage && (
            <img
              src={currentImage.url}
              alt={currentImage.name}
              style={{
                maxWidth: '90%',
                maxHeight: '90%',
                objectFit: 'contain',
                transform: `scale(${zoom})`,
                transition: 'transform 0.2s'
              }}
            />
          )}

          {images.length > 1 && (
            <IconButton
              onClick={onNext}
              sx={{
                position: 'absolute',
                right: 16,
                color: 'white',
                bgcolor: 'rgba(255, 255, 255, 0.1)',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.2)' }
              }}
            >
              <NavigateNextIcon />
            </IconButton>
          )}
        </Box>
      </Box>
    </Dialog>
  );
}

ImageViewerModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  images: PropTypes.array,
  currentIndex: PropTypes.number.isRequired,
  onNext: PropTypes.func.isRequired,
  onPrevious: PropTypes.func.isRequired,
  zoom: PropTypes.number.isRequired,
  onZoomIn: PropTypes.func.isRequired,
  onZoomOut: PropTypes.func.isRequired,
  onDownload: PropTypes.func.isRequired,
};

// ✅ MAIN ITEM OVERVIEW MODAL
function ItemOverviewModal({ item, onClose }) {
  const {
    batches,
    reservations,
    reservationSummary,
    loading,
    loadingReservations,
    error,
    reservationError,
    totalQuantity,
    totalBatches,
    activeBatches,
    totalValue,
    totalAttachments,
    formatDate,
    formatDateTime,
    getUnitDisplay,
    getDaysUntilExpiry,
    getExpiryStatus,
    getItemStatusColor,
    getReservationForBatch,
    refreshBatches,
    refreshReservations
  } = useItemOverviewModal(item);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedBatch, setExpandedBatch] = useState(null);
  
  // Reservations modal state
  const [reservationsModalOpen, setReservationsModalOpen] = useState(false);
  const [selectedReservationBatch, setSelectedReservationBatch] = useState(null);
  
  // History modal state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedHistoryBatch, setSelectedHistoryBatch] = useState(null);
  
  // Image viewer state
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [currentImages, setCurrentImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageZoom, setImageZoom] = useState(1);
  const [actionFeedback, setActionFeedback] = useState({
    open: false,
    severity: 'success',
    message: ''
  });
  const [expireLoading, setExpireLoading] = useState(false);

  // Program drawer state
  const [programDrawerOpen, setProgramDrawerOpen] = useState(false);
  const [programDrawerProgram, setProgramDrawerProgram] = useState(null);
  const [programDrawerLoading, setProgramDrawerLoading] = useState(false);
  const [programDrawerError, setProgramDrawerError] = useState(null);

  // Program details/history modal state
  const [programDetailsOpen, setProgramDetailsOpen] = useState(false);
  const [programHistoryOpen, setProgramHistoryOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [programLoading, setProgramLoading] = useState(false);
  const [programError, setProgramError] = useState(null);

  if (!item) return null;

  const resolveBatchStatus = (batch) => {
    if (!batch) return 'active';
    if (batch.is_expired) return 'expired';
    const expiryStatus = getExpiryStatus(batch.expiry_date);
    return expiryStatus.status;
  };

  // Filter and search batches
  const filteredBatches = batches.filter(batch => {
    const matchesSearch = 
      batch.batch_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.source?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.location?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterStatus === 'all') return matchesSearch;
    
    const batchStatus = resolveBatchStatus(batch);
    if (filterStatus === 'active') return matchesSearch && batchStatus === 'active';
    if (filterStatus === 'expiring') return matchesSearch && batchStatus === 'warning';
    if (filterStatus === 'expired') return matchesSearch && batchStatus === 'expired';
    
    return matchesSearch;
  });

  // Count batches by status
  const statusCounts = {
    all: batches.length,
    active: batches.filter(b => resolveBatchStatus(b) === 'active').length,
    expiring: batches.filter(b => resolveBatchStatus(b) === 'warning').length,
    expired: batches.filter(b => resolveBatchStatus(b) === 'expired').length
  };

  // ✅ Handle opening reservations modal
  const handleViewReservations = (batch) => {
    const reservation = getReservationForBatch(batch.id);
    if (reservation) {
      setSelectedReservationBatch(reservation);
      setReservationsModalOpen(true);
    }
  };

  // ✅ Handle opening history modal
  const handleViewHistory = (batch) => {
    setSelectedHistoryBatch(batch);
    setHistoryModalOpen(true);
  };

  const handleConfirmExpiredWriteOff = async (batch) => {
    if (!batch?.id) return;
    const confirmation = window.confirm(
      `Mark batch "${batch.batch_number}" as expired? This will remove ${batch.current_balance} ${getUnitDisplay(item.unit_of_measure)} from stock.`
    );
    if (!confirmation) return;

    try {
      setExpireLoading(true);
      const response = await axiosInstance.post(`/api/inventory/batches/${batch.id}/expire`);
      setActionFeedback({
        open: true,
        severity: 'success',
        message: response.data?.message || 'Batch marked as expired.'
      });
      await refreshBatches();
      await refreshReservations();
    } catch (error) {
      setActionFeedback({
        open: true,
        severity: 'error',
        message: error.response?.data?.message || 'Failed to mark batch as expired.'
      });
    } finally {
      setExpireLoading(false);
    }
  };

  const handleCloseFeedback = () => {
    setActionFeedback((prev) => ({ ...prev, open: false }));
  };

  const handleViewProgramFromHistory = async (programId) => {
    if (!programId) return;

    try {
      setProgramLoading(true);
      setProgramError(null);

      const response = await axiosInstance.get(`/api/subsidy-programs/${programId}`);
      const fullProgram = response.data?.program || response.data;

      setSelectedProgram(fullProgram);
      setProgramDetailsOpen(true);
    } catch (error) {
      console.error('Error loading program details from batch history:', error);
      setProgramError(
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Failed to load program details.'
      );
      setSelectedProgram(null);
      setProgramDetailsOpen(true);
    } finally {
      setProgramLoading(false);
    }
  };

  // Image viewer functions
  const openImageViewer = (batch, attachmentToOpen = null) => {
    const imageAttachments = (batch.attachments || [])
      .filter(isImageAttachment);

    if (imageAttachments.length === 0) return;

    const images = imageAttachments
      .map(att => ({
        url: resolveUrl(att),
        name: att.file_name || att.file_path || 'Attachment',
        ...att
      }));

    let startIndex = 0;
    if (attachmentToOpen) {
      const targetId = attachmentToOpen.id ?? attachmentToOpen.file_path ?? attachmentToOpen.file_name;
      const foundIndex = images.findIndex(img => (img.id ?? img.file_path ?? img.file_name) === targetId);
      startIndex = foundIndex >= 0 ? foundIndex : 0;
    }

    setCurrentImages(images);
    setCurrentImageIndex(startIndex);
    setImageZoom(1);
    setImageViewerOpen(true);
  };

  const closeImageViewer = () => {
    setImageViewerOpen(false);
    setCurrentImages([]);
    setCurrentImageIndex(0);
    setImageZoom(1);
  };

  const handlePreviousImage = () => {
    setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : currentImages.length - 1));
    setImageZoom(1);
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev < currentImages.length - 1 ? prev + 1 : 0));
    setImageZoom(1);
  };

  const handleZoomIn = () => setImageZoom((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setImageZoom((prev) => Math.max(prev - 0.25, 0.5));

  const handleDownloadImage = () => {
    if (currentImages[currentImageIndex]) {
      const link = document.createElement('a');
      link.href = currentImages[currentImageIndex].url;
      link.download = currentImages[currentImageIndex].name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const formatCurrency = (value) => {
    if (value >= 1000) {
      return `₱${(value / 1000).toFixed(1)}K`;
    }
    return `₱${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <>
      <Dialog
        open={!!item}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{ sx: { maxHeight: '90vh' } }}
      >
        {/* Header */}
        <Box sx={{ p: 2, borderBottom: '1px solid #e5e7eb' }}>
          {/* Top Row: Title and Close Button */}
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box sx={{ 
                width: 36, 
                height: 36, 
                borderRadius: 1, 
                bgcolor: '#e0f2fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <CategoryIcon sx={{ color: '#0284c7', fontSize: '1.3rem' }} />
              </Box>
              <Box>
                <Typography variant="h6" fontWeight="700" color="#0f172a">
                  {item.item_name}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.2, display: 'block' }}>
                  Inventory Item Overview
                </Typography>
              </Box>
            </Box>
            <IconButton 
              onClick={onClose} 
              size="small"
              sx={{ 
                '&:hover': { bgcolor: '#f1f5f9' }
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* Item Information & Stock Summary */}
          <Grid container spacing={1.5}>
            {/* Basic Information Card */}
            <Grid item xs={12} md={7}>
              <Box sx={{ p: 1.5, border: '1px solid #e2e8f0', borderRadius: 2, bgcolor: '#fafafa' }}>
                <Typography 
                  variant="overline" 
                  fontWeight="600" 
                  color="text.secondary"
                  sx={{ mb: 1, letterSpacing: '0.5px' }}
                >
                  Basic information
                </Typography>

                <Grid container spacing={1.5}>
                  {/* Item Code */}
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight="500" display="block" mb={0.5}>
                      ITEM CODE
                    </Typography>
                    <Typography variant="body1" fontWeight="600" color="#1e293b">
                      {item.item_code || '—'}
                    </Typography>
                  </Grid>

                  {/* Category */}
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight="500" display="block" mb={0.5}>
                      CATEGORY
                    </Typography>
                    <Chip 
                      label={item.category || 'Uncategorized'} 
                      size="small"
                      sx={{ 
                        bgcolor: '#f3e8ff',
                        color: '#7c3aed',
                        fontWeight: 600,
                        fontSize: '0.75rem',
                        height: '24px'
                      }}
                    />
                  </Grid>

                  {/* Unit of Measure */}
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight="500" display="block" mb={0.5}>
                      UNIT OF MEASURE
                    </Typography>
                    <Typography variant="body1" fontWeight="600" color="#1e293b">
                      {getUnitDisplay(item.unit_of_measure)}
                    </Typography>
                  </Grid>

                  {/* Item Type */}
                  {item.item_type && (
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary" fontWeight="500" display="block" mb={0.5}>
                        ITEM TYPE
                      </Typography>
                      <Typography variant="body1" fontWeight="600" color="#1e293b">
                        {item.item_type}
                      </Typography>
                    </Grid>
                  )}
                </Grid>

                {/* Description */}
                {item.description && (
                  <Box mt={1.5} pt={1.5} borderTop="1px solid #e2e8f0">
                    <Typography variant="caption" color="text.secondary" fontWeight="500" display="block" mb={0.8}>
                      DESCRIPTION
                    </Typography>
                    <Typography
                      variant="body2"
                      color="#475569"
                      lineHeight={1.4}
                      sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                    >
                      {item.description}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Grid>

            {/* Stock & Tracking Summary */}
            <Grid item xs={12} md={5}>
              <Box sx={{ p: 1.5, border: '1px solid #e2e8f0', borderRadius: 2, bgcolor: '#fafafa', height: '100%' }}>
                <Typography 
                  variant="overline" 
                  fontWeight="600" 
                  color="text.secondary"
                  sx={{ mb: 1, letterSpacing: '0.5px' }}
                >
                  Stock overview
                </Typography>

                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight="500" display="block" mb={0.5}>
                    TOTAL VALUE
                  </Typography>
                  <Typography variant="h5" fontWeight="700" color="#0f172a">
                    {formatCurrency(totalValue)}
                  </Typography>
                </Box>

                {item.is_trackable_stock !== undefined && (
                  <Box mt={1.5}>
                    <Typography variant="caption" color="text.secondary" fontWeight="500" display="block" mb={0.5}>
                      STATUS
                    </Typography>
                    <Chip 
                      label={item.is_trackable_stock ? 'Tracked' : 'Not Tracked'} 
                      size="small"
                      color={item.is_trackable_stock ? 'success' : 'default'}
                      sx={{ fontWeight: 600, height: '24px' }}
                    />
                  </Box>
                )}
              </Box>
            </Grid>
          </Grid>

          {/* Summary Stats */}
          <Grid container spacing={1.5} sx={{ mt: 1.5 }}>
            <Grid item xs={6} sm={3}>
              <Box sx={{ 
                p: 1.5, 
                borderRadius: 2, 
                bgcolor: '#dbeafe',
                border: '1px solid #bfdbfe'
              }}>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                  <Typography variant="caption" color="#1e40af" fontWeight="600">
                    Total Stock
                  </Typography>
                  <CategoryIcon sx={{ fontSize: '1.2rem', color: '#2563eb' }} />
                </Box>
                <Typography variant="h5" fontWeight="700" color="#1e40af">
                  {totalQuantity.toLocaleString()}
                </Typography>
                <Typography variant="caption" color="#3b82f6" fontWeight="500">
                  {getUnitDisplay(item.unit_of_measure)}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Box sx={{ 
                p: 1.5, 
                borderRadius: 2, 
                bgcolor: '#f3e8ff',
                border: '1px solid #e9d5ff'
              }}>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                  <Typography variant="caption" color="#6b21a8" fontWeight="600">
                    Batches
                  </Typography>
                  <Box component="span" sx={{ fontSize: '1.2rem' }}>📦</Box>
                </Box>
                <Typography variant="h5" fontWeight="700" color="#6b21a8">
                  {activeBatches}/{totalBatches}
                </Typography>
                <Typography variant="caption" color="#9333ea" fontWeight="500">
                  Active/Total
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Box sx={{ 
                p: 1.5, 
                borderRadius: 2, 
                bgcolor: '#fef3c7',
                border: '1px solid #fde68a'
              }}>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                  <Typography variant="caption" color="#92400e" fontWeight="600">
                    Programs
                  </Typography>
                  <Box component="span" sx={{ fontSize: '1.2rem' }}>📁</Box>
                </Box>
                <Typography variant="h5" fontWeight="700" color="#92400e">
                  {reservationSummary?.total_programs || 0}
                </Typography>
                <Typography variant="caption" color="#b45309" fontWeight="500">
                  Active Programs
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Box sx={{ 
                p: 1.5, 
                borderRadius: 2, 
                bgcolor: '#d1fae5',
                border: '1px solid #a7f3d0'
              }}>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                  <Typography variant="caption" color="#065f46" fontWeight="600">
                    Beneficiaries
                  </Typography>
                  <PersonIcon sx={{ fontSize: '1.2rem', color: '#059669' }} />
                </Box>
                <Typography variant="h5" fontWeight="700" color="#065f46">
                  {reservationSummary?.total_beneficiaries || 0}
                </Typography>
                <Typography variant="caption" color="#047857" fontWeight="500">
                  Total Recipients
                </Typography>
              </Box>
            </Grid>
          </Grid>


        </Box>

        <DialogContent sx={{ p: 0 }}>
          {/* Search and Filter */}
          <Box sx={{ p: 2, borderBottom: '1px solid #e5e7eb', bgcolor: '#fafafa' }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={8}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Search by batch number, source, or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    )
                  }}
                  sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'white' } }}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl size="small" fullWidth>
                  <Select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    sx={{ bgcolor: 'white' }}
                  >
                    <MenuItem value="all">All Batches ({statusCounts.all})</MenuItem>
                    <MenuItem value="active">Active ({statusCounts.active})</MenuItem>
                    <MenuItem value="expiring">Expiring ({statusCounts.expiring})</MenuItem>
                    <MenuItem value="expired">Expired ({statusCounts.expired})</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>

          {/* Batch List */}
          <Box sx={{ p: 2 }}>
            {loading ? (
              <Box display="flex" justifyContent="center" alignItems="center" flexDirection="column" py={6}>
                <CircularProgress />
                <Typography variant="body2" color="text.secondary" mt={2}>Loading batches...</Typography>
              </Box>
            ) : error ? (
              <Box sx={{ p: 2, textAlign: 'center', bgcolor: '#fee2e2', borderRadius: 2, border: '1px solid #fecaca' }}>
                <WarningAmberIcon sx={{ fontSize: '3rem', color: '#dc2626', mb: 1 }} />
                <Typography variant="body2" fontWeight="600" color="#dc2626">Error Loading Batches</Typography>
                <Typography variant="caption" color="#dc2626">{error}</Typography>
              </Box>
            ) : filteredBatches.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center', bgcolor: '#f9fafb', borderRadius: 2, border: '1px dashed #e5e7eb' }}>
                <SearchIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary" fontWeight="600">No batches found</Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {filteredBatches.map((batch) => {
                  const isExpanded = expandedBatch === batch.id;
                  const expiryStatus = getExpiryStatus(batch.expiry_date);
                  const isBatchExpired = Boolean(batch.is_expired) || expiryStatus.status === 'expired';
                  const statusChip = isBatchExpired
                    ? {
                        label: 'Expired',
                        bgColor: '#fee2e2',
                        color: '#991b1b'
                      }
                    : expiryStatus;
                  const daysUntilExpiry = getDaysUntilExpiry(batch.expiry_date);
                  const batchValue = (parseFloat(batch.current_balance) || 0) * (parseFloat(batch.unit_cost) || 0);
                  const hasAttachments = Array.isArray(batch.attachments) && batch.attachments.length > 0;
                  const batchReservation = getReservationForBatch(batch.id);

                  return (
                    <Card
                      key={batch.id}
                      variant="outlined"
                      sx={{
                        borderColor: isExpanded ? '#2563eb' : 'divider',
                        transition: 'all 0.2s',
                        '&:hover': { boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }
                      }}
                    >
                      {/* Batch Header */}
                      <Box
                        sx={{ p: 2, cursor: 'pointer', '&:hover': { bgcolor: '#fafafa' } }}
                        onClick={() => setExpandedBatch(isExpanded ? null : batch.id)}
                      >
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={12} sm={3}>
                            <Typography variant="body2" fontWeight="600" color="primary">
                              {batch.batch_number}
                            </Typography>
                            <Box display="flex" alignItems="center" gap={0.5} mt={0.5}>
                              <LocationOnIcon sx={{ fontSize: '0.875rem', color: 'text.secondary' }} />
                              <Typography variant="caption" color="text.secondary">
                                {batch.location?.name || 'No location'}
                              </Typography>
                            </Box>
                          </Grid>

                          <Grid item xs={4} sm={2}>
                            <Typography variant="caption" color="text.secondary" fontWeight="600">BALANCE</Typography>
                            <Typography variant="body2" fontWeight="600" color="primary">
                              {parseFloat(batch.current_balance || 0).toLocaleString()} {getUnitDisplay(item.unit_of_measure)}
                            </Typography>
                          </Grid>

                          <Grid item xs={4} sm={2}>
                            <Typography variant="caption" color="text.secondary" fontWeight="600">VALUE</Typography>
                            <Typography variant="body2" fontWeight="600">
                              {formatCurrency(batchValue)}
                            </Typography>
                          </Grid>

                          <Grid item xs={4} sm={2}>
                            <Typography variant="caption" color="text.secondary" fontWeight="600">STATUS</Typography>
                            <Chip
                              label={statusChip.label}
                              size="small"
                              sx={{
                                bgcolor: statusChip.bgColor,
                                color: statusChip.color,
                                fontWeight: 600,
                                mt: 0.5
                              }}
                            />
                          </Grid>

                          <Grid item xs={12} sm={2} sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                            <Box display="flex" alignItems="center" justifyContent={{ xs: 'flex-start', sm: 'flex-end' }} gap={1}>
                              {hasAttachments && (
                                <Chip
                                  icon={<AttachFileIcon sx={{ fontSize: '0.875rem !important' }} />}
                                  label={batch.attachments.length}
                                  size="small"
                                  variant="outlined"
                                />
                              )}
                              {batchReservation && batchReservation.total_reserved > 0 && (
                                <Chip
                                  icon={<AssignmentIcon sx={{ fontSize: '0.875rem !important' }} />}
                                  label={batchReservation.total_reserved}
                                  size="small"
                                  sx={{ 
                                    bgcolor: '#fef3c7', 
                                    color: '#92400e',
                                    fontWeight: 600,
                                    border: '1px solid #fbbf24'
                                  }}
                                />
                              )}
                              <IconButton size="small">
                                {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                              </IconButton>
                            </Box>
                          </Grid>
                        </Grid>
                      </Box>

                      {/* Expanded Details */}
                      <Collapse in={isExpanded}>
                        <Divider />
                        <Box sx={{ p: 2, bgcolor: '#fafafa' }}>
                          <Grid container spacing={2}>
                            {/* Batch Details */}
                            <Grid item xs={6} sm={3}>
                              <Typography variant="caption" color="text.secondary" fontWeight="600">UNIT COST</Typography>
                              <Typography variant="body2" fontWeight="600">
                                ₱{parseFloat(batch.unit_cost || 0).toFixed(2)}
                              </Typography>
                            </Grid>

                            <Grid item xs={6} sm={3}>
                              <Typography variant="caption" color="text.secondary" fontWeight="600">CURRENT BALANCE</Typography>
                              <Typography variant="body2" fontWeight="600" color="primary">
                                {parseFloat(batch.current_balance || 0).toLocaleString()} {getUnitDisplay(item.unit_of_measure)}
                              </Typography>
                            </Grid>

                            <Grid item xs={6} sm={3}>
                              <Typography variant="caption" color="text.secondary" fontWeight="600">DATE RECEIVED</Typography>
                              <Box display="flex" alignItems="center" gap={0.5} mt={0.3}>
                                <CalendarTodayIcon sx={{ fontSize: '0.875rem', color: 'text.secondary' }} />
                                <Typography variant="body2" fontWeight="500">
                                  {formatDate(batch.date_received)}
                                </Typography>
                              </Box>
                            </Grid>

                            <Grid item xs={6} sm={3}>
                              <Typography variant="caption" color="text.secondary" fontWeight="600">EXPIRY DATE</Typography>
                              <Box display="flex" alignItems="center" gap={0.5} mt={0.3}>
                                <CalendarTodayIcon sx={{ fontSize: '0.875rem', color: 'text.secondary' }} />
                                <Typography variant="body2" fontWeight="500">
                                  {formatDate(batch.expiry_date)}
                                  {daysUntilExpiry !== null && (
                                    <Typography component="span" variant="caption" sx={{ ml: 0.5, color: daysUntilExpiry <= 30 ? '#dc2626' : 'text.secondary' }}>
                                      ({daysUntilExpiry > 0 ? `${daysUntilExpiry}d left` : 'Expired'})
                                    </Typography>
                                  )}
                                </Typography>
                              </Box>
                            </Grid>

                            <Grid item xs={6} sm={3}>
                              <Typography variant="caption" color="text.secondary" fontWeight="600">SOURCE</Typography>
                              <Typography variant="body2" fontWeight="500" noWrap>
                                {batch.source || '—'}
                              </Typography>
                            </Grid>

                            <Grid item xs={6} sm={3}>
                              <Typography variant="caption" color="text.secondary" fontWeight="600">REFERENCE NUMBER</Typography>
                              <Typography variant="body2" fontWeight="500" noWrap sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                                {batch.reference_number || batch.initial_reference_number || '—'}
                              </Typography>
                            </Grid>

                            {/* Attachments */}
                            {hasAttachments && (
                              <Grid item xs={12}>
                                <Divider sx={{ my: 2 }} />
                                <Typography variant="caption" color="text.secondary" fontWeight="600" display="block" mb={1.5}>
                                  📎 ATTACHMENTS ({batch.attachments.length})
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                                  {batch.attachments.map((attachment, idx) => {
                                    const isImage = isImageAttachment(attachment);
                                    
                                    return (
                                      <Box
                                        key={attachment.id || idx}
                                        sx={{
                                          width: 120,
                                          height: 120,
                                          borderRadius: 1,
                                          overflow: 'hidden',
                                          cursor: 'pointer',
                                          border: '2px solid #e5e7eb',
                                          bgcolor: isImage ? 'transparent' : '#f3f4f6',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          '&:hover': {
                                            borderColor: '#2563eb',
                                            transform: 'scale(1.05)',
                                            transition: 'all 0.2s'
                                          }
                                        }}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (isImage) {
                                            openImageViewer(batch, attachment);
                                          } else {
                                            window.open(resolveUrl(attachment), '_blank');
                                          }
                                        }}
                                      >
                                        {isImage ? (
                                          <img
                                            src={resolveUrl(attachment)}
                                            alt={attachment.file_name}
                                            style={{
                                              width: '100%',
                                              height: '100%',
                                              objectFit: 'cover'
                                            }}
                                          />
                                        ) : (
                                          <Box sx={{ textAlign: 'center', p: 1 }}>
                                            <AttachFileIcon sx={{ fontSize: '2rem', color: 'text.secondary', mb: 0.5 }} />
                                            <Typography variant="caption" sx={{ display: 'block', wordBreak: 'break-word', px: 1 }}>
                                              {attachment.file_name}
                                            </Typography>
                                          </Box>
                                        )}
                                      </Box>
                                    );
                                  })}
                                </Box>
                              </Grid>
                            )}

                            {/* Actions */}
                            <Grid item xs={12}>
                              <Divider sx={{ my: 2 }} />
                              <Box display="flex" gap={1.5}>
                                {(() => {
                                  const expiryStatus = getExpiryStatus(batch.expiry_date);
                                  const alreadyMarkedExpired = Boolean(batch.is_expired);
                                  const canMarkExpired = expiryStatus.status === 'expired' && !alreadyMarkedExpired && (parseFloat(batch.current_balance) || 0) > 0;
                                  if (!canMarkExpired) return null;
                                  return (
                                    <Button
                                      fullWidth
                                      variant="outlined"
                                      size="small"
                                      startIcon={<WarningAmberIcon />}
                                      disabled={expireLoading}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleConfirmExpiredWriteOff(batch);
                                      }}
                                      sx={{
                                        borderColor: '#fca5a5',
                                        color: '#dc2626',
                                        fontWeight: 600,
                                        '&:hover': {
                                          borderColor: '#f87171',
                                          bgcolor: '#fef2f2'
                                        }
                                      }}
                                    >
                                      Mark as Expired
                                    </Button>
                                  );
                                })()}
                                {/* View Reservations Button */}
                                {batchReservation && batchReservation.total_reserved > 0 && (
                                  <Button
                                    fullWidth
                                    variant="contained"
                                    size="small"
                                    startIcon={<VisibilityIcon />}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleViewReservations(batch);
                                    }}
                                    sx={{
                                      bgcolor: '#fbbf24',
                                      color: '#92400e',
                                      fontWeight: 600,
                                      '&:hover': {
                                        bgcolor: '#f59e0b'
                                      }
                                    }}
                                  >
                                    View Reservations ({batchReservation.total_reserved} {getUnitDisplay(item.unit_of_measure)})
                                  </Button>
                                )}

                                {/* View History Button */}
                                <Button
                                  fullWidth
                                  variant="outlined"
                                  size="small"
                                  startIcon={<HistoryIcon />}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewHistory(batch);
                                  }}
                                  sx={{
                                    borderColor: '#2563eb',
                                    color: '#2563eb',
                                    fontWeight: 600,
                                    '&:hover': {
                                      borderColor: '#1d4ed8',
                                      bgcolor: '#eff6ff'
                                    }
                                  }}
                                >
                                  View History
                                </Button>

                              </Box>
                            </Grid>
                          </Grid>
                        </Box>
                      </Collapse>
                    </Card>
                  );
                })}
              </Box>
            )}
          </Box>
        </DialogContent>
      </Dialog>

      {/* ✅ RESERVATIONS MODAL */}
      <ReservationsModal
        open={reservationsModalOpen}
        onClose={() => {
          setReservationsModalOpen(false);
          setSelectedReservationBatch(null);
        }}
        batch={selectedReservationBatch}
        item={item}
        getUnitDisplay={getUnitDisplay}
        formatDateTime={formatDateTime}
        getItemStatusColor={getItemStatusColor}
      />

      {/* ✅ BATCH HISTORY MODAL */}
      <BatchHistoryModal
        open={historyModalOpen}
        onClose={() => {
          setHistoryModalOpen(false);
          setSelectedHistoryBatch(null);
        }}
        batch={selectedHistoryBatch}
        item={item}
        getUnitDisplay={getUnitDisplay}
        formatDateTime={formatDateTime}
        formatDate={formatDate}
        onViewProgram={handleViewProgramFromHistory}
      />

      {/* ✅ IMAGE VIEWER MODAL */}
      <ImageViewerModal
        open={imageViewerOpen}
        onClose={closeImageViewer}
        images={currentImages}
        currentIndex={currentImageIndex}
        onNext={handleNextImage}
        onPrevious={handlePreviousImage}
        zoom={imageZoom}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onDownload={handleDownloadImage}
      />

      {/* Program Details Modal opened from batch history */}
      <ProgramDetailsModal
        open={programDetailsOpen}
        onClose={() => {
          setProgramDetailsOpen(false);
          setSelectedProgram(null);
          setProgramError(null);
        }}
        program={selectedProgram}
        loading={programLoading}
        error={programError}
      />

      <Snackbar
        open={actionFeedback.open}
        autoHideDuration={4000}
        onClose={handleCloseFeedback}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseFeedback}
          severity={actionFeedback.severity}
          sx={{ width: '100%' }}
        >
          {actionFeedback.message}
        </Alert>
      </Snackbar>
    </>
  );
}

ItemOverviewModal.propTypes = {
  item: PropTypes.object,
  onClose: PropTypes.func.isRequired
};

export default ItemOverviewModal;