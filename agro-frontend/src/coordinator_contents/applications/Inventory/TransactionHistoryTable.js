/* eslint-disable no-alert */
/* eslint-disable no-unused-vars */
import { useState, useMemo, Fragment, useRef } from 'react';
import {
  Box,
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  Chip,
  IconButton,
  TextField,
  MenuItem,
  Button,
  TablePagination,
  CircularProgress,
  Stack,
  Tooltip,
  InputAdornment
} from '@mui/material';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import InventoryIcon from '@mui/icons-material/Inventory';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import UndoIcon from '@mui/icons-material/Undo'; // ✅ Added for return movement

import TransactionDetailsModal from './TransactionDetailsModal';
import InventoryHistoryReport from './InventoryHistoryReport';

// Movement type configurations
const MOVEMENT_CONFIG = {
  stock_in: { label: 'Stock In', color: 'success', icon: ArrowDownwardIcon },
  stock_out: { label: 'Stock Out', color: 'error', icon: ArrowUpwardIcon },
  distribution: { label: 'Distribution', color: 'primary', icon: LocalShippingIcon },
  return: { label: 'Return', color: 'warning', icon: UndoIcon }, // ✅ Added return movement type
  damage: { label: 'Damage', color: 'error', icon: UndoIcon }
};

// Status configurations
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

// Helper functions
const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '–';
  return `₱${parseFloat(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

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

const formatQuantity = (value) => {
  const num = Number(value || 0);
  return num.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const STATUS_SUMMARY_ORDER = [
  'delivered',
  'out_for_delivery',
  'allocated',
  'pending',
  'unclaimed',
  'returned',
  'returning_to_stock_room',
  'stock_room_verified',
  'cancelled'
];

const normalizeStatusKey = (value) => (value || '').toLowerCase();

// Extract numeric "Received" quantity from standardized remarks text,
// e.g. "Received: 5.00 bag"
const extractDamageReceivedQuantity = (remarks) => {
  if (!remarks) return null;
  const match = remarks.match(/Received:\s*([\d.,]+)/i);
  if (!match) return null;
  const num = parseFloat(match[1].replace(/,/g, ''));
  if (Number.isNaN(num)) return null;
  return num;
};

const buildGroupKey = (stock) => {
  // Handle both distribution_summary (grouped) and distribution (individual)
  const programId = stock.distribution_summary?.program_id || 
                    stock.distribution?.program?.id || 
                    stock.program_id || '';
  
  // Check if this is a stock room verification (either return or damage)
  // Also include records that were updated from 'returning_to_stock_room' to 'stock_room_verified'
  const isStockRoomVerification = stock.movement_status === 'stock_room_verified' &&
                                  (stock.transaction_type === 'damage' || 
                                   (stock.transaction_type === 'return' && stock.movement_type === 'stock_in') ||
                                   stock.reference_number?.startsWith('DAMAGE-RETURN-') ||
                                   stock.reference_number?.startsWith('STOCKROOM-VERIFY-'));
  
  let reference;
  if (isStockRoomVerification) {
    // Extract program_beneficiary_item_id from programItemBatch relationship or reference
    // Group ALL verification records (both good and damaged) from the same verification together
    const itemId = stock.programItemBatch?.program_beneficiary_item_id ||
                   stock.program_item_batch?.program_beneficiary_item_id ||
                   stock.distribution?.item?.id ||
                   // Try to extract from reference number: STOCKROOM-VERIFY-DAMAGE-{itemId}, STOCKROOM-VERIFY-GOOD-{itemId}, or DAMAGE-RETURN-{itemId}
                   (stock.reference_number?.match(/(?:STOCKROOM-VERIFY-(?:DAMAGE|GOOD)-|DAMAGE-RETURN-)(\d+)-/)?.[1]) ||
                   stock.program_item_batch_id ||
                   'NO-ITEM';
    
    // Group ALL verifications for the same item together, regardless of time
    // This prevents duplicate entries if the same item was verified multiple times
    // Use the most recent verification date for sorting purposes
    reference = `STOCKROOM-VERIFY-ITEM-${itemId}`;
  } else {
    reference = stock.reference_number || 
                stock.distribution_summary?.reference_number ||
                (programId ? `PROGRAM-${programId}` : 'NO-REF');
  }
  
  const datePart = stock.transaction_date || stock.occurred_at || '';
  const batchPart = stock.batch?.id || stock.batch?.number || stock.inventory_batch_id || 'NO-BATCH';
  
  // For stock room verifications, DON'T include batchPart or transaction_type in the key
  // This groups ALL verification records (good + damaged) from the same verification together
  if (isStockRoomVerification) {
    return [
      reference,
      'stock_room_verification', // Common movement type for grouping
      datePart
    ].join('|');
  }
  
  // For other transactions, include batchPart to separate by batch
  // Include transaction_type in key to separate damaged items from good items
  return [
    reference,
    batchPart,
    stock.movement_type || 'movement',
    stock.transaction_type || 'transaction',
    datePart
  ].join('|');
};

const aggregateStocksByMovement = (stocks) => {
  const groups = new Map();

  stocks.forEach((stock) => {
    // Filter out updated pending records that are just status updates
    // These are records with reference_number starting with 'DAMAGE-RETURN-' that have been
    // updated to 'stock_room_verified' but are not the final verification records
    // We only want to show the final verification records (STOCKROOM-VERIFY-*)
    if (stock.reference_number?.startsWith('DAMAGE-RETURN-') && 
        stock.movement_status === 'stock_room_verified' &&
        stock.transaction_type === 'damage') {
      // Check if there's a corresponding STOCKROOM-VERIFY-DAMAGE record for this item
      // If yes, skip this updated record (it's just a status update, not a new transaction)
      // Match by program_item_batch_id and inventory_batch_id to find related records
      const hasVerificationRecord = stocks.some(s => 
        s.reference_number?.startsWith('STOCKROOM-VERIFY-DAMAGE-') &&
        s.transaction_type === 'damage' &&
        s.movement_status === 'stock_room_verified' &&
        s.program_item_batch_id === stock.program_item_batch_id &&
        s.inventory_batch_id === stock.inventory_batch_id
      );
      if (hasVerificationRecord) {
        // Skip this record - it's just a status update, the verification record will be shown instead
        return;
      }
    }

    const key = buildGroupKey(stock);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        primary: stock,
        items: [],
        quantityDelta: 0,
        totalValue: 0,
        runningBalance: stock.running_balance ?? null,
        movementTypes: new Set(),
        movementStatuses: new Set(),
        statusCounts: {},
        beneficiaryMap: new Map(),
        beneficiaryIds: new Set(),
        hasAttachments: Boolean(stock.photo_url || (stock.attachments?.length)),
      });
    }

    const group = groups.get(key);
    group.items.push(stock);
    
    // ✅ FIXED: Calculate quantity delta - distributions, stock_out, and returns should be negative
    const quantity = Number(stock.quantity || 0);
    const isOutgoing = stock.movement_type === 'distribution' || 
                       stock.movement_type === 'stock_out';
    
    group.quantityDelta += isOutgoing ? -Math.abs(quantity) : Math.abs(quantity);
    
    group.totalValue += Number(stock.total_value || 0);
    if ((group.runningBalance === null || group.runningBalance === undefined) &&
        stock.running_balance !== null &&
        stock.running_balance !== undefined) {
      group.runningBalance = stock.running_balance;
    }

    // Add movement_type to set, but for damage transactions, also track as 'damage'
    if (stock.movement_type) {
      group.movementTypes.add(stock.movement_type);
    }
    // Special handling: damage transactions should be filterable as 'damage' movement type
    if (stock.transaction_type === 'damage' && stock.movement_status === 'stock_room_verified') {
      group.movementTypes.add('damage');
    }

    if (stock.movement_status) {
      const normalizedStatus = normalizeStatusKey(stock.movement_status);
      group.movementStatuses.add(normalizedStatus);
      group.statusCounts[normalizedStatus] = (group.statusCounts[normalizedStatus] || 0) + 1;
    }

    // Handle individual distribution (not grouped)
    if (stock.distribution?.beneficiary) {
      const beneficiary = stock.distribution.beneficiary;
      const beneficiaryKey = beneficiary.id || `${stock.id}-beneficiary`;
      group.beneficiaryIds.add(beneficiaryKey);
      const normalizedStatus = normalizeStatusKey(
        stock.distribution.current_state?.movement_status || stock.movement_status
      );

      if (!group.beneficiaryMap.has(beneficiaryKey)) {
        group.beneficiaryMap.set(beneficiaryKey, {
          id: beneficiaryKey,
          name: beneficiary.name,
          rsbsa: beneficiary.rsbsa_number ?? 'N/A',
          barangay: beneficiary.barangay ?? stock.distribution.program?.barangay ?? '–',
          quantity: 0,
          status: normalizedStatus,
          remarks: stock.remarks || stock.distribution.item?.remarks || '',
          photo: stock.photo_url || stock.distribution.item?.photo_proof || null,
        });
      }

      const entry = group.beneficiaryMap.get(beneficiaryKey);
      entry.quantity += Math.abs(Number(stock.distribution.item?.quantity ?? stock.quantity ?? 0));
      entry.status = normalizedStatus || entry.status;
      if (!entry.remarks && (stock.remarks || stock.distribution.item?.remarks)) {
        entry.remarks = stock.remarks || stock.distribution.item?.remarks || '';
      }
      if (!entry.photo && (stock.photo_url || stock.distribution.item?.photo_proof)) {
        entry.photo = stock.photo_url || stock.distribution.item?.photo_proof || null;
      }
      entry.batchNumbers = entry.batchNumbers || new Set();
      if (stock.batch?.number) {
        entry.batchNumbers.add(stock.batch.number);
      }
    }
    
    // Handle grouped distribution summary
    if (stock.distribution_summary) {
      const summary = stock.distribution_summary;
      // For grouped distributions, we show summary info but don't have individual beneficiaries
      // The summary contains: total_beneficiaries, beneficiary_statuses, program_title, etc.
    }

    if (stock.photo_url || (stock.attachments && stock.attachments.length > 0)) {
      group.hasAttachments = true;
    }
  });

  return Array.from(groups.values()).map((group) => {
    const movementTypes = Array.from(group.movementTypes);
    const movementStatuses = Array.from(group.movementStatuses);

    const beneficiaries = Array.from(group.beneficiaryMap.values()).map((beneficiary) => ({
      ...beneficiary,
      batchNumbers: beneficiary.batchNumbers ? Array.from(beneficiary.batchNumbers) : []
    }));

    return {
      ...group,
      movementTypes,
      movementStatuses,
      movementTypeSet: new Set(movementTypes),
      movementStatusSet: new Set(movementStatuses),
      beneficiaries,
      beneficiaryCount: group.beneficiaryIds.size,
    };
  });
};

const getStatusSummaryChips = (statusCounts = {}) => {
  const entries = STATUS_SUMMARY_ORDER
    .filter((status) => statusCounts[status])
    .map((status) => ({
      status,
      label: STATUS_CONFIG[status]?.label || status.replace(/_/g, ' '),
      count: statusCounts[status],
      color: STATUS_CONFIG[status]?.color || 'default'
    }));

  if (entries.length === 0) {
    return Object.entries(statusCounts).map(([status, count]) => ({
      status,
      label: STATUS_CONFIG[status]?.label || status.replace(/_/g, ' '),
      count,
      color: STATUS_CONFIG[status]?.color || 'default'
    }));
  }

  return entries;
};

const TransactionHistoryTable = ({
  stocks = [],
  loading = false,
  onRefresh = () => {},
  error = null
}) => {
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [filters, setFilters] = useState({
    dateFrom: '',
    dateTo: '',
    movementType: '',
    movementStatus: '',
    search: ''
  });
  const reportRef = useRef(null);

  const stocksArray = Array.isArray(stocks) ? stocks : [];
  const groupedStocks = useMemo(
    () => aggregateStocksByMovement(stocksArray),
    [stocksArray]
  );

  // Apply filters on grouped data, then sort so newest transactions appear first
  const filteredStocks = useMemo(() => {
    const result = groupedStocks.filter((group) => {
      const stock = group.primary;

      if (filters.dateFrom && new Date(stock.transaction_date) < new Date(filters.dateFrom)) return false;
      if (filters.dateTo && new Date(stock.transaction_date) > new Date(filters.dateTo)) return false;

      if (filters.movementType) {
        // Check movement_type first
        if (!group.movementTypeSet.has(filters.movementType)) {
          // Special case: if filtering for 'damage', also check transaction_type
          if (filters.movementType === 'damage') {
            const hasDamageTransaction = group.items.some(item => 
              item.transaction_type === 'damage' && 
              item.movement_status === 'stock_room_verified'
            );
            if (!hasDamageTransaction) return false;
          } else {
            return false;
          }
        }
      }
      if (filters.movementStatus && !group.movementStatusSet.has(filters.movementStatus)) return false;

      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const beneficiaryNames = group.beneficiaries?.map((b) => b.name) || [];
        // Handle both distribution_summary and distribution
        const programTitle = stock.distribution_summary?.program_title ||
                            stock.distribution?.program?.title;

        const searchableText = [
          stock.inventory?.name,
          stock.inventory?.code,
          stock.batch?.number,
          stock.reference_number,
          stock.distribution_summary?.reference_number,
          programTitle,
          ...beneficiaryNames
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(searchLower)) return false;
      }

      return true;
    });

    // Sort by occurred_at / transaction_date / created_at descending (latest first)
    return result
      .slice()
      .sort((a, b) => {
        const sa = a.primary;
        const sb = b.primary;
        const da = new Date(sa.occurred_at || sa.transaction_date || sa.created_at || 0).getTime();
        const db = new Date(sb.occurred_at || sb.transaction_date || sb.created_at || 0).getTime();
        return db - da;
      });
  }, [groupedStocks, filters]);

  const paginatedStocks = filteredStocks.slice(page * limit, page * limit + limit);

  const reportSummary = useMemo(() => {
    let inflowQuantity = 0;
    let outflowQuantity = 0;
    let inflowValue = 0;
    let outflowValue = 0;

    filteredStocks.forEach((group) => {
      group.items.forEach((item) => {
        const qty = Math.abs(Number(item.quantity || 0));
        const value = Math.abs(Number(item.total_value || 0));

        if (item.movement_type === 'stock_in') {
          inflowQuantity += qty;
          inflowValue += value;
        } else {
          outflowQuantity += qty;
          outflowValue += value;
        }
      });
    });

    const filtersSummary = {
      dateRange: filters.dateFrom || filters.dateTo
        ? `${filters.dateFrom || 'Any'} → ${filters.dateTo || 'Any'}`
        : 'All Dates',
      movementType: filters.movementType
        ? (MOVEMENT_CONFIG[filters.movementType]?.label || filters.movementType)
        : 'All Types',
      movementStatus: filters.movementStatus
        ? (STATUS_CONFIG[filters.movementStatus]?.label || filters.movementStatus)
        : 'All Status',
      keyword: filters.search ? `Contains "${filters.search}"` : 'None'
    };

    return {
      generatedAt: new Date().toISOString(),
      totals: {
        transactions: filteredStocks.length,
        inflowQuantity,
        outflowQuantity,
        inflowValue,
        outflowValue
      },
      filters: filtersSummary
    };
  }, [filteredStocks, filters]);

  const handleDownloadReport = () => {
    if (filteredStocks.length === 0) {
      alert('No transactions to include in the report.');
      return;
    }

    if (!reportRef.current) {
      alert('Report template not ready yet. Please try again.');
      return;
    }

    setIsPrinting(true);
    const reportHTML = reportRef.current.innerHTML;
    const printWindow = window.open('', '', 'width=900,height=650');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Inventory Transaction History</title>
          <style>
            @page {
              size: letter;
              margin: 0.5in;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: "Times New Roman", Times, serif;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          </style>
        </head>
        <body>
          ${reportHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
      setIsPrinting(false);
    };
  };

  const handleOpenDetails = (group) => {
    setSelectedGroup(group);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedGroup(null);
  };

  const clearFilters = () => {
    setFilters({
      dateFrom: '',
      dateTo: '',
      movementType: '',
      movementStatus: '',
      search: ''
    });
    setPage(0);
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  if (error) {
    return (
      <Card sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="body2" gutterBottom>
          {error}
        </Typography>
        <Button
          startIcon={<RefreshIcon />}
          onClick={onRefresh}
          disabled={loading}
          sx={{ mt: 2 }}
        >
          Retry
        </Button>
      </Card>
    );
  }

  return (
    <>
      <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
        {/* Header */}
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1.5} mb={1.5}>
            <Box>
              <Typography variant="h6" fontWeight="600">
                Transaction History
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {filteredStocks.length.toLocaleString()} {filteredStocks.length === 1 ? 'transaction' : 'transactions'}
                {hasActiveFilters && ' (filtered)'}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1}>
              <IconButton
                size="small"
                onClick={onRefresh}
                disabled={loading}
                sx={{ border: '1px solid', borderColor: 'divider' }}
              >
                {loading ? <CircularProgress size={18} /> : <RefreshIcon fontSize="small" />}
              </IconButton>
             <IconButton
              size="small"
              disabled={loading || isPrinting}
              onClick={handleDownloadReport}
              sx={{ border: '1px solid', borderColor: 'divider' }}
              title="Download printable report"
            >
              <FileDownloadIcon fontSize="small" />
            </IconButton>

            </Stack>
          </Box>

          {/* Compact Filters */}
          <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
            <TextField
              size="small"
              placeholder="Search..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              sx={{ minWidth: 200, flexGrow: 1, maxWidth: 300 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: '1.1rem' }} />
                  </InputAdornment>
                )
              }}
            />

            <TextField
              size="small"
              type="date"
              placeholder="From"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
              sx={{ width: 150 }}
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              size="small"
              type="date"
              placeholder="To"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
              sx={{ width: 150 }}
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              size="small"
              select
              value={filters.movementType}
              onChange={(e) => setFilters({ ...filters, movementType: e.target.value })}
              sx={{ width: 140 }}
              SelectProps={{
                displayEmpty: true,
                renderValue: (value) => value ? MOVEMENT_CONFIG[value]?.label : 'All Types'
              }}
            >
              <MenuItem value="">All Types</MenuItem>
              {Object.entries(MOVEMENT_CONFIG).map(([key, config]) => (
                <MenuItem key={key} value={key}>{config.label}</MenuItem>
              ))}
            </TextField>

            <TextField
              size="small"
              select
              value={filters.movementStatus}
              onChange={(e) => setFilters({ ...filters, movementStatus: e.target.value })}
              sx={{ width: 140 }}
              SelectProps={{
                displayEmpty: true,
                renderValue: (value) => value ? STATUS_CONFIG[value]?.label : 'All Status'
              }}
            >
              <MenuItem value="">All Status</MenuItem>
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <MenuItem key={key} value={key}>{config.label}</MenuItem>
              ))}
            </TextField>

            {hasActiveFilters && (
              <IconButton
                size="small"
                onClick={clearFilters}
                color="error"
                sx={{ border: '1px solid', borderColor: 'divider' }}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        </Box>

        {/* Loading */}
        {loading && (
          <Box display="flex" justifyContent="center" alignItems="center" p={6}>
            <CircularProgress size={24} />
            <Typography sx={{ ml: 2 }} color="text.secondary">Loading...</Typography>
          </Box>
        )}

        {/* Table */}
        {!loading && (
          <>
            <Box sx={{ overflowX: 'auto' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#fafafa' }}>
                    <TableCell sx={{ width: 40, py: 1.5 }} />
                    <TableCell sx={{ py: 1.5, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Item
                    </TableCell>
                    <TableCell sx={{ py: 1.5, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Batch
                    </TableCell>
                    <TableCell sx={{ py: 1.5, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Movement
                    </TableCell>
                    <TableCell sx={{ py: 1.5, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Status
                    </TableCell>
                    <TableCell align="right" sx={{ py: 1.5, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Quantity
                    </TableCell>
                    <TableCell align="right" sx={{ py: 1.5, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Value
                    </TableCell>
                    <TableCell sx={{ py: 1.5, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Date
                    </TableCell>
                  </TableRow>
                </TableHead>  
                <TableBody>
                  {paginatedStocks.length > 0 ? (
                    paginatedStocks.map((group) => {
                      const stock = group.primary;
                      const statusChips = getStatusSummaryChips(group.statusCounts).slice(0, 3);
                      
                      // Treat verified damaged items as a visible "Damage" movement in the UI
                      // Check for damage transaction type OR remarks containing damage information
                      const isDamageVerification =
                        stock.transaction_type === 'damage' &&
                        stock.movement_status === 'stock_room_verified';

                      // Check if this is a return transaction (not damage)
                      const isReturnTransaction = 
                        stock.transaction_type === 'return' &&
                        (stock.movement_type === 'return' || stock.movement_type === 'stock_in');

                      // Check if group contains damage records
                      const hasDamageInGroup = group.items.some(item => 
                        item.transaction_type === 'damage' && 
                        item.movement_status === 'stock_room_verified'
                      );

                      // Determine movement type key - prioritize damage if present
                      let movementTypeKey;
                      // Check if this is a damage transaction (by transaction_type, not just movement_type)
                      const isDamageTransaction = stock.transaction_type === 'damage' && 
                                                   stock.movement_status === 'stock_room_verified';
                      const hasDamageTransactionInGroup = group.items.some(item => 
                        item.transaction_type === 'damage' && 
                        item.movement_status === 'stock_room_verified'
                      );
                      
                      if (hasDamageTransactionInGroup || isDamageTransaction) {
                        // If group contains damage transactions, show as "Damage"
                        movementTypeKey = 'damage';
                      } else if (hasDamageInGroup) {
                        // Legacy check for damage records
                        movementTypeKey = 'damage';
                      } else if (isDamageVerification) {
                        // Single damage record
                        movementTypeKey = 'damage';
                      } else {
                        // Use the primary stock's movement type
                        movementTypeKey = stock.movement_type;
                      }

                      const MovementIcon = MOVEMENT_CONFIG[movementTypeKey]?.icon;

                      // Extract damaged quantity from remarks for damage transactions
                      let displayQuantity = Math.abs(group.quantityDelta);
                      if (isDamageVerification || hasDamageInGroup) {
                        // For damage transactions, sum up damaged quantities from all records in the group
                        let totalDamaged = 0;
                        group.items.forEach(item => {
                          if (item.transaction_type === 'damage' && item.movement_status === 'stock_room_verified') {
                            const damageMatch = (item.remarks || '').match(/Quantity Damaged:\s*([\d.,]+)/i);
                            if (damageMatch) {
                              const qty = parseFloat(damageMatch[1].replace(/,/g, '')) || 0;
                              totalDamaged += qty;
                            }
                          }
                        });
                        displayQuantity = totalDamaged > 0 ? totalDamaged : 0;
                      }

                      // For damage verifications, visually treat as a reduction (even though qty is 0)
                      const isReduction = isDamageVerification ? true : group.quantityDelta < 0;
                      
                      // Handle both distribution_summary (grouped) and distribution (individual)
                      const program = stock.distribution_summary 
                        ? { title: stock.distribution_summary.program_title, barangay: stock.distribution_summary.program_barangay }
                        : stock.distribution?.program;
                      
                      let summaryLine = '';
                      if (program) {
                        summaryLine = `${program.title || 'Program'} • ${program.barangay || '–'}`;
                      } else {
                        const sourceText = stock.source?.trim();
                        const destinationText = stock.destination?.trim();
                        if (sourceText && destinationText) {
                          summaryLine = `${sourceText} → ${destinationText}`;
                        } else if (sourceText) {
                          summaryLine = sourceText;
                        } else if (destinationText) {
                          summaryLine = destinationText;
                        }
                      }
                      
                      // For grouped distributions, use summary data
                      const beneficiaryCount = stock.distribution_summary 
                        ? stock.distribution_summary.total_beneficiaries || 0
                        : group.beneficiaryCount;
                      
                      const beneficiarySummary = beneficiaryCount > 0
                        ? `${beneficiaryCount} ${beneficiaryCount === 1 ? 'beneficiary' : 'beneficiaries'}`
                        : '';

                      return (
                        <TableRow
                          key={group.key}
                          onClick={() => handleOpenDetails(group)}
                          sx={{
                            '&:hover': { bgcolor: '#fafafa', cursor: 'pointer' },
                            borderBottom: '1px solid', 
                            borderColor: 'divider'
                          }}
                        >
                          <TableCell sx={{ py: 1.5 }}>
                            <ExpandMoreIcon sx={{ fontSize: '1.25rem', color: 'text.secondary' }} />
                          </TableCell>

                          {/* Item */}
                          <TableCell sx={{ py: 1.5 }}>
                            <Typography variant="body2" fontWeight="600">
                              {stock.inventory?.name || 'Unknown'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {stock.inventory?.code || '–'}
                            </Typography>
                          </TableCell>

                          {/* Batch */}
                          <TableCell sx={{ py: 1.5 }}>
                            <Typography variant="body2" color="text.secondary">
                              {stock.batch?.number || '–'}
                            </Typography>
                          </TableCell>

                          {/* Movement */}
                          <TableCell sx={{ py: 1.5 }}>
                            <Chip
                              label={
                                (() => {
                                  // If group has damage records, show "Damage" instead of "Multiple"
                                  if (hasDamageInGroup) {
                                    return MOVEMENT_CONFIG['damage']?.label || 'Damage';
                                  }
                                  // If multiple movement types but not damage-related, show "Multiple"
                                  if (group.movementTypes.length > 1) {
                                    return 'Multiple';
                                  }
                                  // Single movement type
                                  return MOVEMENT_CONFIG[movementTypeKey]?.label || movementTypeKey;
                                })()
                              }
                              color={
                                (() => {
                                  // If group has damage records, use damage color
                                  if (hasDamageInGroup) {
                                    return MOVEMENT_CONFIG['damage']?.color || 'error';
                                  }
                                  // If multiple movement types, use secondary
                                  if (group.movementTypes.length > 1) {
                                    return 'secondary';
                                  }
                                  // Single movement type
                                  return MOVEMENT_CONFIG[movementTypeKey]?.color || 'default';
                                })()
                              }
                              size="small"
                              icon={
                                (hasDamageInGroup || (group.movementTypes.length === 1 && MovementIcon))
                                  ? <MovementIcon sx={{ fontSize: '0.875rem' }} />
                                  : null
                              }
                              sx={{ height: 24, fontSize: '0.75rem' }}
                            />
                          </TableCell>

                          {/* Status Summary */}
                          <TableCell sx={{ py: 1.5 }}>
                            <Stack direction="row" spacing={0.5} flexWrap="wrap">
                              {statusChips.length > 0 ? (
                                statusChips.map(({ status, label, count, color }) => (
                                  <Chip
                                    key={`${group.key}-${status}`}
                                    label={`${label} ${count}`}
                                    size="small"
                                    color={color}
                                    variant="outlined"
                                    sx={{ height: 24, fontSize: '0.7rem' }}
                                  />
                                ))
                              ) : (
                                <Chip
                                  label={
                                    typeof stock.status === 'object' && stock.status?.label
                                      ? stock.status.label
                                      : stock.status || 'N/A'
                                  }
                                  size="small"
                                  color={
                                    typeof stock.status === 'object' && stock.status?.code
                                      ? (stock.status.code === 'completed' || stock.status.code === 'all_delivered' ? 'success' :
                                         stock.status.code === 'partially_delivered' || stock.status.code === 'in_transit' ? 'warning' :
                                         stock.status.code === 'cancelled' ? 'error' : 'default')
                                      : (stock.status === 'approved' ? 'success' :
                                         stock.status === 'pending' ? 'warning' :
                                         stock.status === 'rejected' ? 'error' : 'default')
                                  }
                                  sx={{ height: 24, fontSize: '0.75rem' }}
                                />
                              )}
                            </Stack>
                          </TableCell>

                          {/* Quantity */}
                          <TableCell align="right" sx={{ py: 1.5 }}>
                            <Box display="flex" alignItems="center" justifyContent="flex-end" gap={1}>
                              <Typography
                                variant="body2"
                                fontWeight="600"
                                color={isReduction ? 'error.main' : 'success.main'}
                              >
                                {isDamageVerification ? (
                                  // For damaged items, show the damaged quantity with special formatting
                                  <Tooltip title="Damaged items (not restored to inventory)">
                                    <span style={{ color: 'error.main' }}>
                                      {formatQuantity(displayQuantity)} <span style={{ fontSize: '0.7em', opacity: 0.7 }}>(damaged)</span>
                                    </span>
                                  </Tooltip>
                                ) : isReturnTransaction && displayQuantity === 0 ? (
                                  // For return transactions with 0 quantity, show as return (not damaged)
                                  <Tooltip title="Return transaction">
                                    <span style={{ color: stock.movement_type === 'return' ? 'warning.main' : 'success.main' }}>
                                      {formatQuantity(displayQuantity)} <span style={{ fontSize: '0.7em', opacity: 0.7 }}>(return)</span>
                                    </span>
                                  </Tooltip>
                                ) : (
                                  <>
                                    {isReduction ? '−' : '+'}
                                    {formatQuantity(displayQuantity)}
                                  </>
                                )}
                              </Typography>

                              {group.runningBalance !== null && group.runningBalance !== undefined && (
                                <>
                                  <Typography variant="body2" color="text.secondary">→</Typography>
                                  <Tooltip title="Running Balance">
                                    <Typography
                                      variant="body2"
                                      fontWeight="600"
                                      sx={{
                                        px: 1,
                                        py: 0.3,
                                        bgcolor: 'grey.100',
                                        borderRadius: 0.5,
                                        fontSize: '0.875rem'
                                      }}
                                    >
                                      {formatQuantity(group.runningBalance)}
                                    </Typography>
                                  </Tooltip>
                                </>
                              )}
                            </Box>
                          </TableCell>

                          {/* Value */}
                          <TableCell align="right" sx={{ py: 1.5 }}>
                            <Typography variant="body2" fontWeight="600">
                              {formatCurrency(group.totalValue)}
                            </Typography>
                          </TableCell>

                          {/* Date & summary */}
                          <TableCell sx={{ py: 1.5 }}>
                            <Typography variant="body2" fontWeight="600">
                              {formatDate(stock.transaction_date)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {formatTime(stock.occurred_at || stock.created_at || stock.transaction_date)}
                            </Typography>
                            <Box mt={0.5}>
                              <Typography variant="body2" color="text.secondary">
                                {summaryLine}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {beneficiarySummary}
                              </Typography>
                              <Box display="flex" alignItems="center" gap={0.5} mt={0.3}>
                                {group.hasAttachments && (
                                  <Tooltip title="Attachments available">
                                    <AttachFileIcon sx={{ fontSize: '0.9rem', color: 'text.secondary' }} />
                                  </Tooltip>
                                )}
                              </Box>
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                        <InventoryIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 2 }} />
                        <Typography variant="body1" color="text.secondary" fontWeight="500">
                          {hasActiveFilters ? 'No transactions found' : 'No transactions yet'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" mt={0.5}>
                          {hasActiveFilters
                            ? 'Try adjusting your filters'
                            : 'Transactions will appear here'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Box>

            {/* Pagination */}
            {filteredStocks.length > 0 && (
              <Box sx={{ px: 2, py: 1.5, borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  {page * limit + 1}–{Math.min((page + 1) * limit, filteredStocks.length)} of {filteredStocks.length}
                </Typography>
                <TablePagination
                  component="div"
                  count={filteredStocks.length}
                  page={page}
                  onPageChange={(_, newPage) => setPage(newPage)}
                  rowsPerPage={limit}
                  onRowsPerPageChange={(e) => {
                    setLimit(parseInt(e.target.value, 10));
                    setPage(0);
                  }}
                  rowsPerPageOptions={[10, 25, 50, 100]}
                  sx={{ border: 0 }}
                />
              </Box>
            )}
          </>
        )}
      </Card>

      {/* Modal for details */}
      <TransactionDetailsModal
        open={modalOpen}
        onClose={handleCloseModal}
        group={selectedGroup}
      />

      {/* Hidden printable report */}
      <Box sx={{ display: 'none' }}>
        <InventoryHistoryReport
          ref={reportRef}
          groups={filteredStocks}
          summary={reportSummary}
          isPrinting={isPrinting}
        />
      </Box>
    </>
  );
};

export default TransactionHistoryTable;