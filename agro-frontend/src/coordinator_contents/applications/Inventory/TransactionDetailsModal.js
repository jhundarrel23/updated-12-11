/* eslint-disable no-restricted-globals */
/* eslint-disable no-restricted-syntax */
import { useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  Box,
  Typography,
  Stack,
  Chip,
  Divider,
  IconButton
} from '@mui/material';

import PersonIcon from '@mui/icons-material/Person';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CloseIcon from '@mui/icons-material/Close';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import UndoIcon from '@mui/icons-material/Undo';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';

// ============================================================================
// CONSTANTS & CONFIGURATIONS
// ============================================================================

const MOVEMENT_CONFIG = {
  stock_in: { label: 'Stock In', color: 'success', icon: ArrowDownwardIcon },
  stock_out: { label: 'Stock Out', color: 'error', icon: ArrowUpwardIcon },
  distribution: { label: 'Distribution', color: 'primary', icon: LocalShippingIcon },
  return: { label: 'Return', color: 'warning', icon: UndoIcon },
  damage: { label: 'Damage', color: 'error', icon: RemoveIcon }
};

const STATUS_CONFIG = {
  allocated: { label: 'Allocated', color: 'default' },
  out_for_delivery: { label: 'Out for Delivery', color: 'warning' },
  delivered: { label: 'Delivered', color: 'success' },
  unclaimed: { label: 'Unclaimed', color: 'warning' },
  returned: { label: 'Returned', color: 'default' },
  returning_to_stock_room: { label: 'Pending Verification', color: 'warning' },
  stock_room_verified: { label: 'Verified', color: 'success' },
  cancelled: { label: 'Cancelled', color: 'error' }
};

const DAMAGE_TYPE_LABELS = {
  transit: 'Transit Damage',
  handling: 'Handling Damage',
  weather: 'Weather Damage',
  accident: 'Accident',
  defective: 'Defective Item'
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Formats currency amount to Philippine Peso format
 */
const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '–';
  return `₱${parseFloat(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * Formats date string to readable format
 */
const formatDate = (dateString) => {
  if (!dateString) return '–';
  try {
    return new Date(dateString).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '–';
  }
};

/**
 * Formats time from date string
 */
const formatTime = (dateString) => {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
};

/**
 * Formats quantity with proper number formatting
 * Ensures clean numeric display without "00" or invalid values
 */
const formatQuantity = (value) => {
  if (value == null || value === '') return '0';
  
  const numStr = String(value).trim();
  const cleaned = numStr.replace(/[^\d.-]/g, '');
  const num = parseFloat(cleaned);
  
  if (!Number.isFinite(num)) return '0';
  
  const formatted = num.toLocaleString(undefined, { 
    minimumFractionDigits: 0,
    maximumFractionDigits: 2 
  });
  
  // Prevent "00" display - return "0" instead
  return formatted === '00' ? '0' : formatted;
};

/**
 * Gets unit display from inventory object
 */
const getUnitDisplay = (inventory) => {
  return inventory?.unit || inventory?.unit_of_measure || '';
};

// ============================================================================
// DAMAGE PARSING UTILITIES
// ============================================================================

/**
 * Parses single-line damage reports
 */
const parseInlineDamageDetails = (text) => {
  if (!text) return null;
  
  const typeMatch = text.match(/Type:\s*([A-Za-z]+)/i);
  const reasonMatch = text.match(/Reason:\s*([^|]+?)(?:\s+Reported by:|$)/i);
  const notesMatch = text.match(/Additional Notes:\s*([^\n\r]+)$/i);
  const qtyMatch = text.match(/Quantity Damaged:\s*([^\s|]+)/i);

  const damageType = typeMatch?.[1]?.trim() || null;
  const reason = reasonMatch?.[1]?.trim() || null;
  const notes = notesMatch?.[1]?.trim() || null;
  const damagedQty = qtyMatch?.[1]?.trim() || null;

  if (damageType || reason || notes || damagedQty) {
    return { damageType, reason, notes, damagedQty, raw: text };
  }
  return null;
};

/**
 * Strips verification boilerplate from damage remarks
 */
const sanitizeDamageDescription = (text) => {
  if (!text) return text;
  
  return text
    .split('\n')
    .map(line => line.trim())
    .filter(line => {
      const lowered = line.toLowerCase();
      return !(
        lowered.startsWith('condition:') ||
        lowered.startsWith('status:') ||
        lowered.startsWith('verified by:') ||
        lowered.startsWith('stock room verification - damaged items') ||
        lowered.startsWith('quantity damaged:') ||
        lowered.includes('| batch:') ||
        lowered.includes('not restored to inventory')
      );
    })
    .join('\n')
    .trim();
};

/**
 * Cleans and formats verification remarks - removes boilerplate, keeps only user notes
 */
const cleanVerificationRemarks = (text) => {
  if (!text) return null;
  
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const cleanedLines = [];
  
  lines.forEach((line) => {
    const lowered = line.toLowerCase();
    
    // Skip boilerplate lines
    const isBoilerplate = (
      lowered.startsWith('stock room verification') ||
      lowered.startsWith('condition:') ||
      lowered.startsWith('quantity damaged:') ||
      lowered.startsWith('status:') ||
      lowered.startsWith('verified by:') ||
      lowered.startsWith('batch:') ||
      lowered.startsWith('original damage report:') ||
      lowered.startsWith('damage report') ||
      lowered.startsWith('type:') ||
      lowered.startsWith('reason:') ||
      lowered.startsWith('reported by:') ||
      lowered.startsWith('attempt #:') ||
      lowered.startsWith('additional notes:') ||
      lowered.includes('not restored to inventory')
    );
    
    if (isBoilerplate) {
      return;
    }
    
    // Extract "Notes:" content
    if (lowered.startsWith('notes:')) {
      const notesContent = line.substring(6).trim();
      if (notesContent) {
        cleanedLines.push(notesContent);
      }
      return;
    }
    
    // Keep other meaningful content
    if (line.length > 0 && !line.match(/^[|•-]+$/)) {
      cleanedLines.push(line);
    }
  });
  
  const cleaned = cleanedLines.join('\n').trim();
  return cleaned || null;
};

/**
 * Extracts embedded "Original Damage Report:" block
 */
const extractOriginalDamageReport = (text) => {
  if (!text) return null;
  
  const marker = 'Original Damage Report:';
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  
  const extracted = text.slice(idx + marker.length).trim();
  return extracted || null;
};

/**
 * Parses damage report text into structured fields
 */
const parseDamageDetails = (text) => {
  if (!text) return null;
  
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const typeLine = lines.find(l => l.toLowerCase().startsWith('type:'));
  const reasonLine = lines.find(l => l.toLowerCase().startsWith('reason:'));
  const notesLine = lines.find(l => l.toLowerCase().startsWith('additional notes:'));
  const qtyLine = lines.find(l => l.toLowerCase().startsWith('quantity damaged:'));

  const extractValue = (line, label) => line?.slice(label.length).trim() || null;

  const damageType = extractValue(typeLine, 'Type:');
  const reason = extractValue(reasonLine, 'Reason:');
  const notes = extractValue(notesLine, 'Additional Notes:');
  const damagedQty = extractValue(qtyLine, 'Quantity Damaged:');

  if (!damageType && !reason && !notes && !damagedQty && text) {
    return { raw: text };
  }

  return { damageType, reason, notes, damagedQty, raw: text };
};

/**
 * Extracts numeric "Quantity Damaged" from remarks text
 */
const extractDamagedQuantity = (remarks) => {
  if (!remarks) return null;
  
  const match = remarks.match(/Quantity Damaged:\s*([\d.,]+)/i);
  if (!match) return null;
  
  const num = parseFloat(match[1].replace(/,/g, ''));
  if (Number.isNaN(num)) return null;
  
  return num;
};

/**
 * Formats damage details into readable text
 */
const formatDamageDescription = (damageDescription, mobileDamageDescription, cancellationDamageReport) => {
  if (!damageDescription) return null;
  
  const cleanedDamageDescription = sanitizeDamageDescription(damageDescription);
  if (!cleanedDamageDescription) return null;

  const originalBlock =
    extractOriginalDamageReport(cleanedDamageDescription) ||
    extractOriginalDamageReport(mobileDamageDescription) ||
    extractOriginalDamageReport(cancellationDamageReport);

  const parsedOriginal = parseDamageDetails(originalBlock) || parseInlineDamageDetails(originalBlock);
  const parsed = parseDamageDetails(cleanedDamageDescription) || parseInlineDamageDetails(cleanedDamageDescription);
  const parsedMobile = parseDamageDetails(mobileDamageDescription) || parseInlineDamageDetails(mobileDamageDescription);
  const parsedCancellation = parseDamageDetails(cancellationDamageReport) || parseInlineDamageDetails(cancellationDamageReport);

  const pickParsed = (candidate) => {
    if (!candidate) return null;
    const { damageType, reason, notes, damagedQty } = candidate;
    if (damageType || reason || damagedQty || notes) return candidate;
    return null;
  };

  const best = pickParsed(parsedOriginal) || 
               pickParsed(parsed) || 
               pickParsed(parsedMobile) || 
               pickParsed(parsedCancellation);
  
  const sourceText = best
    ? best.raw
    : (originalBlock || cleanedDamageDescription || mobileDamageDescription || cancellationDamageReport);

  if (best) {
    const { damageType, reason, notes, damagedQty } = best;
    const typeLabel = damageType
      ? (DAMAGE_TYPE_LABELS[damageType.toLowerCase?.()] || damageType)
      : null;

    const summaryLines = [];
    if (typeLabel) summaryLines.push(`Type: ${typeLabel}`);
    if (reason) summaryLines.push(`Reason: ${reason}`);
    if (damagedQty) summaryLines.push(`Quantity Damaged: ${damagedQty}`);
    if (notes) summaryLines.push(`Notes: ${notes}`);

    if (summaryLines.length > 0) {
      return summaryLines.join('\n');
    }
  }

  return sourceText;
};

// ============================================================================
// TRANSACTION DETAILS MODAL COMPONENT
// ============================================================================

const TransactionDetailsModal = ({ open, onClose, group }) => {
  if (!group) return null;

  const stock = group.primary;
  const beneficiaries = group.beneficiaries || [];

  // ========================================================================
  // TRANSACTION TYPE DETECTION
  // ========================================================================

  const isDamageTransaction = stock.transaction_type === 'damage' && 
                              stock.movement_status === 'stock_room_verified';
  
  const isStockRoomVerification = stock.movement_status === 'stock_room_verified' &&
                                  (stock.transaction_type === 'damage' || 
                                   (stock.transaction_type === 'return' && stock.movement_type === 'stock_in'));

  const hasReturnRecord = group.items?.some(item => 
    item.transaction_type === 'return' && 
    (item.movement_type === 'stock_in' || item.movement_type === 'return') &&
    item.movement_status === 'stock_room_verified'
  ) || false;
  
  const hasDamageRecord = group.items?.some(item => 
    item.transaction_type === 'damage' && 
    item.movement_status === 'stock_room_verified'
  ) || false;
  
  const isPartialVerification = hasReturnRecord && hasDamageRecord;

  // ========================================================================
  // QUANTITY CALCULATIONS
  // ========================================================================

  let goodQuantity = 0;
  let damagedQuantity = 0;
  
  if (isStockRoomVerification && group.items) {
    group.items.forEach(item => {
      if (item.transaction_type === 'return' && 
          (item.movement_type === 'stock_in' || item.movement_type === 'return') && 
          item.movement_status === 'stock_room_verified') {
        goodQuantity += Math.abs(Number(item.quantity || 0));
      }
      
      if (item.transaction_type === 'damage' && item.movement_status === 'stock_room_verified') {
        const qty = extractDamagedQuantity(item.remarks || '');
        if (qty !== null) {
          damagedQuantity += qty;
        }
      }
    });
  }

  let displayTransactionQuantity = group.quantityDelta || 0;
  if (isStockRoomVerification) {
    displayTransactionQuantity = goodQuantity;
  }

  // ========================================================================
  // MOVEMENT TYPE DETERMINATION
  // ========================================================================

  const movementTypeKey = isDamageTransaction 
    ? 'damage' 
    : (isStockRoomVerification && !isDamageTransaction) 
      ? 'return' 
      : stock.movement_type;

  const MovementIcon = MOVEMENT_CONFIG[movementTypeKey]?.icon;

  // ========================================================================
  // DAMAGE RECORD RESOLUTION
  // ========================================================================

  const damageRecord = group.items?.find(item => 
    item.transaction_type === 'damage' && item.movement_status === 'stock_room_verified'
  ) || group.items?.find(item => item.transaction_type === 'damage');
  
  const pendingDamageRecord = group.items?.find(item => 
    item.transaction_type === 'damage' && item.movement_status === 'returning_to_stock_room'
  );
  
  const hasPendingDamageRecord = Boolean(pendingDamageRecord);
  const shouldShowDamageDetails = movementTypeKey === 'damage' || hasDamageRecord || hasPendingDamageRecord;

  // ========================================================================
  // DAMAGE DESCRIPTION MEMOIZATION
  // ========================================================================

  const mobileDamageDescription = useMemo(() => {
    return stock?.distribution?.item?.remarks || null;
  }, [stock?.distribution?.item?.remarks]);

  const cancellationDamageReport = useMemo(() => {
    return stock?.cancellation?.reason || null;
  }, [stock?.cancellation?.reason]);

  const damageDescription = useMemo(() => {
    if (!shouldShowDamageDetails) return null;
    
    const raw =
      pendingDamageRecord?.remarks ||
      damageRecord?.remarks ||
      stock?.remarks ||
      stock?.cancellation?.reason ||
      mobileDamageDescription ||
      stock?.distribution_summary?.remarks ||
      null;
    
    if (raw) {
      return sanitizeDamageDescription(raw);
    }
    
    return null;
  }, [
    shouldShowDamageDetails,
    pendingDamageRecord?.remarks,
    damageRecord?.remarks,
    stock?.remarks,
    stock?.cancellation?.reason,
    mobileDamageDescription,
    cancellationDamageReport,
    stock?.distribution_summary?.remarks
  ]);

  const formattedDamageDescription = useMemo(() => {
    if (!damageDescription) return null;
    return formatDamageDescription(damageDescription, mobileDamageDescription, cancellationDamageReport);
  }, [damageDescription, mobileDamageDescription, cancellationDamageReport]);

  // Extract damage report metadata
  const damageReportMetadata = useMemo(() => {
    if (!shouldShowDamageDetails) return null;
    
    // Get the original damage record (from mobile report - earliest one)
    // Priority: pending return record > returning_to_stock_room > stock_room_verified
    const originalDamageRecord = pendingDamageRecord || 
      group.items?.find(item => 
        item.transaction_type === 'damage' && 
        item.movement_status === 'returning_to_stock_room'
      ) ||
      group.items?.find(item => 
        item.transaction_type === 'damage' && 
        item.movement_status === 'stock_room_verified'
      ) ||
      damageRecord ||
      stock;
    
    // Extract date/time from original damage report
    let reportedDate = null;
    let reportedTime = null;
    
    if (originalDamageRecord) {
      // Try multiple date sources - prioritize occurred_at (actual event time)
      const dateSource = originalDamageRecord.occurred_at || 
                        originalDamageRecord.created_at || 
                        originalDamageRecord.transaction_date ||
                        stock.occurred_at ||
                        stock.created_at ||
                        stock.transaction_date;
      
      if (dateSource) {
        reportedDate = formatDate(dateSource);
        reportedTime = formatTime(dateSource);
      }
      
      // Also try to extract date from remarks if available
      if (!reportedDate && originalDamageRecord.remarks) {
        const dateMatch = originalDamageRecord.remarks.match(/at\s+(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})/i);
        if (dateMatch) {
          try {
            const extractedDate = new Date(dateMatch[1]);
            if (!isNaN(extractedDate.getTime())) {
              reportedDate = formatDate(extractedDate);
              reportedTime = formatTime(extractedDate);
            }
          } catch (e) {
            // Ignore parsing errors
          }
        }
      }
    }
    
    // Extract location/barangay - prioritize beneficiary barangay, then program barangay
    const locationBarangay = 
      beneficiaries?.[0]?.barangay || 
      stock.distribution_summary?.beneficiaries?.[0]?.barangay ||
      program?.barangay || 
      stock.distribution_summary?.program_barangay ||
      stock.source?.replace(/Damage Report\s*-\s*/i, '') ||
      stock.destination ||
      null;
    
    return {
      reportedDate,
      reportedTime,
      locationBarangay,
      hasMetadata: reportedDate || locationBarangay
    };
  }, [
    shouldShowDamageDetails,
    pendingDamageRecord,
    damageRecord,
    group.items,
    beneficiaries,
    program,
    stock.distribution_summary,
    stock.occurred_at,
    stock.created_at,
    stock.transaction_date,
    stock.destination,
    stock.source
  ]);

  // ========================================================================
  // PROGRAM DATA RESOLUTION
  // ========================================================================

  const program = stock.distribution_summary
    ? {
        id: stock.distribution_summary.program_id,
        title: stock.distribution_summary.program_title,
        barangay: stock.distribution_summary.program_barangay,
        status: stock.distribution_summary.program_status
      }
    : stock.distribution?.program;

  // ========================================================================
  // QUANTITY DISPLAY HELPERS
  // ========================================================================

  const getQuantityDisplay = () => {
    if (isStockRoomVerification && hasDamageRecord && !hasReturnRecord) {
      return (
        <>
          {formatQuantity(damagedQuantity)}{' '}
          <span style={{ fontSize: '0.85em', opacity: 0.8 }}>(damaged)</span>
        </>
      );
    }
    
    if (stock.movement_type === 'return' && stock.transaction_type === 'return') {
      const prefix = (stock.movement_type === 'stock_in' || isStockRoomVerification) 
        ? '+' 
        : <ArrowBackIcon sx={{ fontSize: '0.875rem', verticalAlign: 'middle' }} />;
      return (
        <>
          {prefix} {formatQuantity(displayTransactionQuantity)}
        </>
      );
    }
    
    const prefix = stock.movement_type === 'stock_in' || isStockRoomVerification
      ? <AddIcon sx={{ fontSize: '0.875rem', verticalAlign: 'middle' }} />
      : stock.movement_type === 'return'
        ? <ArrowBackIcon sx={{ fontSize: '0.875rem', verticalAlign: 'middle' }} />
        : <RemoveIcon sx={{ fontSize: '0.875rem', verticalAlign: 'middle' }} />;
    
    return (
      <>
        {prefix} {formatQuantity(displayTransactionQuantity)}
      </>
    );
  };

  const getQuantityColor = () => {
    if (isStockRoomVerification && hasDamageRecord && !hasReturnRecord) {
      return 'error.main';
    }
    if (stock.movement_type === 'stock_in') {
      return 'success.main';
    }
    if (stock.movement_type === 'return') {
      return 'warning.main';
    }
    return 'error.main';
  };

  // ========================================================================
  // RENDER COMPONENT
  // ========================================================================

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2
        }
      }}
    >
      {/* ==================================================================== */}
      {/* HEADER */}
      {/* ==================================================================== */}
      
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1.5
        }}
      >
        <Typography variant="h6" fontWeight="600">
          Transaction Details
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* ==================================================================== */}
      {/* CONTENT */}
      {/* ==================================================================== */}

      <DialogContent dividers sx={{ bgcolor: '#fafafa' }}>
        <Box sx={{ py: 2 }}>
          <Grid container spacing={3}>
            {/* ============================================================ */}
            {/* TRANSACTION DETAILS SECTION */}
            {/* ============================================================ */}
            
            <Grid item xs={12} md={4}>
              <Typography
                variant="overline"
                color="text.secondary"
                fontWeight="600"
                sx={{ letterSpacing: 1 }}
              >
                Transaction
              </Typography>
              <Stack spacing={1.5} mt={1.5}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Date & Time
                  </Typography>
                  <Typography variant="body2" fontWeight="500" mt={0.3}>
                    {formatDate(stock.transaction_date)} •{' '}
                    {formatTime(stock.occurred_at || stock.created_at || stock.transaction_date)}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Movement Type
                  </Typography>
                  <Box mt={0.5}>
                    <Chip
                      label={MOVEMENT_CONFIG[movementTypeKey]?.label || movementTypeKey}
                      color={MOVEMENT_CONFIG[movementTypeKey]?.color || 'default'}
                      size="small"
                      icon={MovementIcon ? <MovementIcon sx={{ fontSize: '0.875rem' }} /> : null}
                    />
                  </Box>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Transacted By
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1} mt={0.3}>
                    <PersonIcon sx={{ fontSize: '1rem', color: 'text.secondary' }} />
                    <Typography variant="body2" fontWeight="500">
                      {stock.transacted_by?.name || 'System'}
                    </Typography>
                    {stock.transacted_by?.role && (
                      <Chip
                        label={stock.transacted_by.role}
                        size="small"
                        sx={{ height: 18, fontSize: '0.65rem' }}
                      />
                    )}
                  </Box>
                </Box>

                {stock.approved_by && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Approved By
                    </Typography>
                    <Typography variant="body2" fontWeight="500" mt={0.3}>
                      {stock.approved_by.name}
                    </Typography>
                  </Box>
                )}
              </Stack>
            </Grid>

            {/* ============================================================ */}
            {/* BATCH & LOCATION SECTION */}
            {/* ============================================================ */}
            
            <Grid item xs={12} md={4}>
              <Typography
                variant="overline"
                color="text.secondary"
                fontWeight="600"
                sx={{ letterSpacing: 1 }}
              >
                Batch & Location
              </Typography>
              <Stack spacing={1.5} mt={1.5}>
                {stock.batch && (
                  <>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Batch Number
                      </Typography>
                      <Typography variant="body2" fontWeight="600" color="primary" mt={0.3}>
                        {stock.batch.number}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Warehouse
                      </Typography>
                      <Typography variant="body2" fontWeight="500" mt={0.3}>
                        {stock.batch.location?.name || 'Unknown'}
                      </Typography>
                    </Box>
                  </>
                )}

                {stock.source && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Source
                    </Typography>
                    <Typography variant="body2" fontWeight="500" mt={0.3}>
                      {stock.source}
                    </Typography>
                  </Box>
                )}

                {stock.destination && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Destination
                    </Typography>
                    <Typography variant="body2" fontWeight="500" mt={0.3}>
                      {stock.destination}
                    </Typography>
                  </Box>
                )}
              </Stack>
            </Grid>

            {/* ============================================================ */}
            {/* STOCK INFORMATION SECTION */}
            {/* ============================================================ */}
            
            <Grid item xs={12} md={4}>
              <Typography
                variant="overline"
                color="text.secondary"
                fontWeight="600"
                sx={{ letterSpacing: 1 }}
              >
                Stock Information
              </Typography>
              <Stack spacing={1.5} mt={1.5}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Running Balance
                  </Typography>
                  <Typography variant="h5" fontWeight="700" color="success.main" mt={0.3}>
                    {(() => {
                      // For stock room verification, prioritize return record balance (after restoration)
                      let balance = group.runningBalance ?? stock.running_balance;
                      
                      if (isStockRoomVerification && group.items && group.items.length > 0) {
                        const returnRecord = group.items.find(item => 
                          item.transaction_type === 'return' && 
                          item.movement_status === 'stock_room_verified' &&
                          item.quantity > 0
                        );
                        if (returnRecord?.running_balance != null) {
                          balance = returnRecord.running_balance;
                        } else {
                          const damageRecord = group.items.find(item => 
                            item.transaction_type === 'damage' && 
                            item.movement_status === 'stock_room_verified'
                          );
                          if (damageRecord?.running_balance != null) {
                            balance = damageRecord.running_balance;
                          }
                        }
                      }
                      
                      // Backend now handles parsing, but add safety checks
                      if (balance == null || balance === '') {
                        return 'N/A';
                      }
                      
                      // Convert to number (backend should send numeric, but handle edge cases)
                      const num = typeof balance === 'string' 
                        ? parseFloat(balance.replace(/[^\d.-]/g, ''))
                        : Number(balance);
                      
                      // Validate and format
                      if (!Number.isFinite(num) || num <= 0) {
                        return 'N/A';
                      }
                      
                      const formatted = formatQuantity(num);
                      return formatted && formatted !== '0' && formatted !== '00' ? formatted : 'N/A';
                    })()}
                  </Typography>
                </Box>

                {stock.unit_cost && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Unit Cost
                    </Typography>
                    <Typography variant="body2" fontWeight="500" mt={0.3}>
                      {formatCurrency(stock.unit_cost)}
                    </Typography>
                  </Box>
                )}

                {/* Show total value restored for partial verification */}
                {isStockRoomVerification && isPartialVerification && goodQuantity > 0 && stock.unit_cost && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Total Value Restored
                    </Typography>
                    <Typography variant="body2" fontWeight="600" mt={0.3} color="success.main">
                      {formatCurrency(goodQuantity * stock.unit_cost)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', mt: 0.3, display: 'block' }}>
                      {formatQuantity(goodQuantity)} × {formatCurrency(stock.unit_cost)}
                    </Typography>
                  </Box>
                )}

                {/* Show verification condition for stock room verifications */}
                {isStockRoomVerification && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Verification Condition
                    </Typography>
                    <Box mt={0.5}>
                      <Chip
                        label={
                          isPartialVerification 
                            ? 'Partial (Good + Damaged)'
                            : hasDamageRecord && !hasReturnRecord
                            ? 'All Damaged'
                            : 'All Good'
                        }
                        color={
                          isPartialVerification
                            ? 'warning'
                            : hasDamageRecord && !hasReturnRecord
                            ? 'error'
                            : 'success'
                        }
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </Box>
                  </Box>
                )}

                {/* For stock room verification, show breakdown instead of single transaction quantity */}
                {isStockRoomVerification && isPartialVerification ? (
                  <>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Total Quantity Verified
                      </Typography>
                      <Typography variant="body2" fontWeight="600" mt={0.3}>
                        {formatQuantity(goodQuantity + damagedQuantity)} {getUnitDisplay(stock.inventory)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Good Quantity Restored
                      </Typography>
                      <Typography variant="body2" fontWeight="600" mt={0.3} color="success.main">
                        +{formatQuantity(goodQuantity)} {getUnitDisplay(stock.inventory)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', mt: 0.3, display: 'block' }}>
                        Restored to inventory
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Damaged Quantity (Not Restored)
                      </Typography>
                      <Typography variant="body2" fontWeight="600" mt={0.3} color="error.main">
                        {formatQuantity(damagedQuantity)} {getUnitDisplay(stock.inventory)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', mt: 0.3, display: 'block' }}>
                        Audited but not restored
                      </Typography>
                    </Box>
                  </>
                ) : isStockRoomVerification && hasDamageRecord && !hasReturnRecord ? (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Transaction Quantity
                    </Typography>
                    <Typography variant="body2" fontWeight="600" mt={0.3} color="error.main">
                      {formatQuantity(damagedQuantity)} {getUnitDisplay(stock.inventory)} (damaged)
                    </Typography>
                  </Box>
                ) : (
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Transaction Quantity
                    </Typography>
                    <Typography variant="body2" fontWeight="600" mt={0.3} color={getQuantityColor()}>
                      {getQuantityDisplay()}
                    </Typography>
                  </Box>
                )}
              </Stack>
            </Grid>

            {/* ============================================================ */}
            {/* DAMAGE DESCRIPTION SECTION */}
            {/* ============================================================ */}
            
            {shouldShowDamageDetails && formattedDamageDescription && (
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Typography
                  variant="overline"
                  color="text.secondary"
                  fontWeight="600"
                  sx={{ letterSpacing: 1 }}
                >
                  Damage Description
                </Typography>
                
                {/* Damage Report Metadata */}
                {damageReportMetadata?.hasMetadata && (
                  <Box
                    sx={{
                      mt: 1.5,
                      mb: 1.5,
                      p: 1.5,
                      bgcolor: 'grey.50',
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: 'divider'
                    }}
                  >
                    <Grid container spacing={2}>
                      {damageReportMetadata.reportedDate && (
                        <Grid item xs={12} sm={6}>
                          <Typography variant="caption" color="text.secondary">
                            Reported Date & Time
                          </Typography>
                          <Typography variant="body2" fontWeight="500" mt={0.3}>
                            {damageReportMetadata.reportedDate}
                            {damageReportMetadata.reportedTime && ` • ${damageReportMetadata.reportedTime}`}
                          </Typography>
                        </Grid>
                      )}
                      {damageReportMetadata.locationBarangay && (
                        <Grid item xs={12} sm={6}>
                          <Typography variant="caption" color="text.secondary">
                            Location / Barangay
                          </Typography>
                          <Typography variant="body2" fontWeight="500" mt={0.3}>
                            {damageReportMetadata.locationBarangay}
                          </Typography>
                        </Grid>
                      )}
                    </Grid>
                  </Box>
                )}
                
                {/* Damage Description Content */}
                <Box
                  sx={{
                    mt: damageReportMetadata?.hasMetadata ? 0 : 1,
                    p: 2,
                    bgcolor: 'error.50',
                    borderRadius: 1.5,
                    border: '1px solid',
                    borderColor: 'error.200'
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ 
                      color: 'text.secondary', 
                      whiteSpace: 'pre-line',
                      lineHeight: 1.6
                    }}
                  >
                    {formattedDamageDescription}
                  </Typography>
                </Box>
              </Grid>
            )}

            {/* ============================================================ */}
            {/* DISTRIBUTION DETAILS SECTION */}
            {/* ============================================================ */}
            
            {(beneficiaries.length > 0 || stock.distribution_summary) && (
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Typography
                  variant="overline"
                  color="text.secondary"
                  fontWeight="600"
                  sx={{ letterSpacing: 1 }}
                >
                  Distribution Details
                </Typography>

                {/* Grouped Summary */}
                {stock.distribution_summary && beneficiaries.length === 0 && (
                  <>
                    <Box
                      sx={{
                        mt: 1.5,
                        p: 2,
                        borderRadius: 1.5,
                        border: '1px solid',
                        borderColor: 'rgba(0,0,0,0.08)',
                        backgroundColor: 'white'
                      }}
                    >
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="caption" color="text.secondary">
                            Program
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {stock.distribution_summary.program_title || 'N/A'}
                          </Typography>
                        </Grid>

                        <Grid item xs={12} sm={6}>
                          <Typography variant="caption" color="text.secondary">
                            Barangay
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {stock.distribution_summary.program_barangay || '–'}
                          </Typography>
                        </Grid>

                        <Grid item xs={12} sm={6}>
                          <Typography variant="caption" color="text.secondary">
                            Total Beneficiaries
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {stock.distribution_summary.total_beneficiaries || 0}
                          </Typography>
                        </Grid>

                        <Grid item xs={12} sm={6}>
                          <Typography variant="caption" color="text.secondary">
                            Total Quantity
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {formatQuantity(stock.distribution_summary.total_quantity || 0)}{' '}
                            {getUnitDisplay(stock.inventory)}
                          </Typography>
                        </Grid>

                        {stock.distribution_summary.distribution_status && (
                          <Grid item xs={12}>
                            <Typography variant="caption" color="text.secondary">
                              Status
                            </Typography>
                            <Box mt={0.5}>
                              <Chip
                                label={
                                  typeof stock.distribution_summary.distribution_status === 'object'
                                    ? stock.distribution_summary.distribution_status.label
                                    : stock.distribution_summary.distribution_status
                                }
                                color={
                                  typeof stock.distribution_summary.distribution_status === 'object'
                                    ? stock.distribution_summary.distribution_status.code === 'completed' ||
                                      stock.distribution_summary.distribution_status.code === 'all_delivered'
                                      ? 'success'
                                      : stock.distribution_summary.distribution_status.code === 'partially_delivered' ||
                                        stock.distribution_summary.distribution_status.code === 'in_transit'
                                      ? 'warning'
                                      : stock.distribution_summary.distribution_status.code === 'cancelled'
                                      ? 'error'
                                      : 'default'
                                    : 'default'
                                }
                                size="small"
                              />
                            </Box>
                          </Grid>
                        )}

                        {stock.distribution_summary.progress_percentage !== undefined && (
                          <Grid item xs={12}>
                            <Typography variant="caption" color="text.secondary">
                              Progress
                            </Typography>
                            <Typography variant="body2" fontWeight="600">
                              {stock.distribution_summary.progress_percentage}%
                            </Typography>
                          </Grid>
                        )}
                      </Grid>
                    </Box>

                    {stock.distribution_summary.beneficiaries?.length > 0 && (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" fontWeight={600} color="text.secondary" gutterBottom>
                          Beneficiaries ({stock.distribution_summary.beneficiaries.length})
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {stock.distribution_summary.beneficiaries.map((beneficiary, idx) => (
                            <Box
                              key={beneficiary.id || idx}
                              sx={{
                                p: 1.5,
                                borderRadius: 1,
                                border: '1px solid',
                                borderColor: 'rgba(0,0,0,0.08)',
                                backgroundColor: '#fafafa'
                              }}
                            >
                              <Box
                                display="flex"
                                alignItems="center"
                                justifyContent="space-between"
                                flexWrap="wrap"
                                gap={1}
                              >
                                <Box>
                                  <Typography variant="body2" fontWeight={600}>
                                    {beneficiary.name || 'Unknown'}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    RSBSA: {beneficiary.rsbsa_number || 'N/A'}
                                    {beneficiary.barangay && ` • ${beneficiary.barangay}`}
                                    {beneficiary.contact_number && ` • ${beneficiary.contact_number}`}
                                  </Typography>
                                </Box>
                                <Chip
                                  label={
                                    STATUS_CONFIG[beneficiary.status]?.label ||
                                    beneficiary.status ||
                                    'Pending'
                                  }
                                  color={STATUS_CONFIG[beneficiary.status]?.color || 'default'}
                                  size="small"
                                  sx={{ fontSize: '0.7rem', height: 20 }}
                                />
                              </Box>

                              {beneficiary.quantity > 0 && (
                                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                  Quantity: {formatQuantity(beneficiary.quantity)} {getUnitDisplay(stock.inventory)}
                                </Typography>
                              )}
                            </Box>
                          ))}
                        </Box>
                      </Box>
                    )}
                  </>
                )}

                {/* Individual Beneficiaries */}
                {beneficiaries.length > 0 && (
                  <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {beneficiaries.map((beneficiary) => (
                      <Box
                        key={beneficiary.id}
                        sx={{
                          p: 2,
                          borderRadius: 1.5,
                          border: '1px solid',
                          borderColor: 'rgba(0,0,0,0.08)',
                          backgroundColor: 'white'
                        }}
                      >
                        <Box
                          display="flex"
                          alignItems="center"
                          justifyContent="space-between"
                          flexWrap="wrap"
                          gap={1}
                        >
                          <Box>
                            <Typography variant="subtitle2" fontWeight={700}>
                              {beneficiary.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              RSBSA: {beneficiary.rsbsa}
                            </Typography>
                          </Box>

                          <Chip
                            label={
                              STATUS_CONFIG[beneficiary.status]?.label ||
                              beneficiary.status ||
                              'Pending'
                            }
                            color={STATUS_CONFIG[beneficiary.status]?.color || 'default'}
                            size="small"
                            sx={{ fontWeight: 600 }}
                          />
                        </Box>

                        <Grid container spacing={1.5} mt={0.5}>
                          <Grid item xs={12} sm={4}>
                            <Typography variant="caption" color="text.secondary">
                              Quantity
                            </Typography>
                            <Typography variant="body2" fontWeight="600">
                              {isStockRoomVerification && hasDamageRecord && beneficiary.quantity === 0 && damagedQuantity !== null ? (
                                <>
                                  {formatQuantity(damagedQuantity)}{' '}
                                  <span style={{ fontSize: '0.85em', opacity: 0.8 }}>(damaged)</span>
                                </>
                              ) : (
                                <>
                                  {formatQuantity(beneficiary.quantity)} {getUnitDisplay(stock.inventory)}
                                </>
                              )}
                            </Typography>
                          </Grid>

                          <Grid item xs={12} sm={4}>
                            <Typography variant="caption" color="text.secondary">
                              Barangay
                            </Typography>
                            <Typography variant="body2" fontWeight="600">
                              {beneficiary.barangay || program?.barangay || '–'}
                            </Typography>
                          </Grid>

                          <Grid item xs={12} sm={4}>
                            <Typography variant="caption" color="text.secondary">
                              Program
                            </Typography>
                            <Typography variant="body2" fontWeight="600">
                              {program?.title || 'N/A'}
                            </Typography>
                          </Grid>

                          {beneficiary.batchNumbers?.length > 0 && (
                            <Grid item xs={12} sm={4}>
                              <Typography variant="caption" color="text.secondary">
                                Batches
                              </Typography>
                              <Typography variant="body2" fontWeight="600">
                                {beneficiary.batchNumbers.join(', ')}
                              </Typography>
                            </Grid>
                          )}
                        </Grid>

                        {beneficiary.remarks && (() => {
                          const cleaned = cleanVerificationRemarks(beneficiary.remarks);
                          if (!cleaned) return null;
                          return (
                            <Typography 
                              variant="body2" 
                              color="text.secondary" 
                              mt={1}
                              sx={{
                                p: 1,
                                bgcolor: 'grey.50',
                                borderRadius: 0.5,
                                fontSize: '0.875rem'
                              }}
                            >
                              {cleaned}
                            </Typography>
                          );
                        })()}

                        {beneficiary.photo && (
                          <Box
                            component="img"
                            src={beneficiary.photo}
                            alt={`Proof for ${beneficiary.name}`}
                            sx={{
                              mt: 1.5,
                              maxWidth: 300,
                              maxHeight: 200,
                              borderRadius: 1,
                              border: '1px solid',
                              borderColor: 'divider'
                            }}
                          />
                        )}
                      </Box>
                    ))}
                  </Box>
                )}
              </Grid>
            )}

            {/* ============================================================ */}
            {/* REMARKS SECTION */}
            {/* ============================================================ */}
            
            {(() => {
              // Don't show raw remarks if damage description is already shown
              if (shouldShowDamageDetails && damageDescription) return null;
              
              // For stock room verification, clean up the remarks
              let remarksToShow = stock.remarks;
              if (isStockRoomVerification && remarksToShow) {
                const cleaned = cleanVerificationRemarks(remarksToShow);
                if (!cleaned) return null; // Don't show if nothing meaningful remains
                remarksToShow = cleaned;
              }
              
              // Only show if there are meaningful remarks
              if (!remarksToShow || !remarksToShow.trim()) return null;
              
              return (
                <Grid item xs={12}>
                  <Divider sx={{ my: 1 }} />
                  <Typography
                    variant="overline"
                    color="text.secondary"
                    fontWeight="600"
                    sx={{ letterSpacing: 1 }}
                  >
                    Additional Notes
                  </Typography>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      mt: 1, 
                      color: 'text.secondary',
                      whiteSpace: 'pre-line',
                      p: 1.5,
                      bgcolor: 'grey.50',
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: 'divider'
                    }}
                  >
                    {remarksToShow}
                  </Typography>
                </Grid>
              );
            })()}

            {/* ============================================================ */}
            {/* VERIFICATION PHOTO SECTION (for stock room verifications) */}
            {/* ============================================================ */}
            
            {isStockRoomVerification && stock.photo_url && (
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Typography
                  variant="overline"
                  color="text.secondary"
                  fontWeight="600"
                  sx={{
                    letterSpacing: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5
                  }}
                >
                  <AttachFileIcon sx={{ fontSize: '0.875rem' }} />
                  Stock Room Verification Photo
                </Typography>
                <Box
                  component="img"
                  src={stock.photo_url}
                  alt="Stock room verification proof"
                  sx={{
                    mt: 1.5,
                    maxWidth: '400px',
                    maxHeight: '300px',
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                    objectFit: 'contain',
                    boxShadow: 1
                  }}
                />
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                  Photo taken during stock room verification
                </Typography>
              </Grid>
            )}

            {/* ============================================================ */}
            {/* ATTACHMENT SECTION */}
            {/* ============================================================ */}
            
            {stock.photo_url && !isStockRoomVerification && (
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Typography
                  variant="overline"
                  color="text.secondary"
                  fontWeight="600"
                  sx={{
                    letterSpacing: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5
                  }}
                >
                  <AttachFileIcon sx={{ fontSize: '0.875rem' }} />
                  Attachment
                </Typography>
                <Box
                  component="img"
                  src={stock.photo_url}
                  alt="Transaction proof"
                  sx={{
                    mt: 1.5,
                    maxWidth: '300px',
                    maxHeight: '200px',
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                    objectFit: 'contain'
                  }}
                />
              </Grid>
            )}
          </Grid>
        </Box>
      </DialogContent>

      {/* ==================================================================== */}
      {/* FOOTER */}
      {/* ==================================================================== */}

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="contained" color="primary">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default TransactionDetailsModal;

