/* eslint-disable no-unused-vars */
/* eslint-disable camelcase */
import React, { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Typography,
  Box,
  Chip,
  Avatar,
  useTheme,
  TableSortLabel,
  Collapse,
  IconButton,
  Tooltip,
  Stack,
  Checkbox
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  SwapHoriz,
  ExpandMore,
  ExpandLess,
  Person,
  Business,
  CalendarToday,
  Receipt,
  Visibility,
  Edit,
  Delete,
  Verified,
  CheckCircle,
  Share as DistributionIcon,
  Tune as AdjustIcon
} from '@mui/icons-material';

// Helper functions
const formatQuantityValue = (value, unit) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const discreteUnits = ['bag', 'sack', 'piece', 'set', 'roll', 'can', 'bottle', 'pcs'];
  const measurableUnits = ['kg', 'g', 'lb', 'liter', 'ml', 'meter', 'l'];
  if (discreteUnits.includes(unit?.toLowerCase())) {
    return Math.round(num).toLocaleString();
  }
  if (measurableUnits.includes(unit?.toLowerCase())) {
    const rounded = Math.round(num * 100) / 100;
    return rounded.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  const rounded = Math.round(num * 100) / 100;
  return rounded.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const getUserFullName = (user) => {
  if (!user) return 'System';
  
  // Handle both object format and string format
  if (typeof user === 'string') return user;
  if (user.name) return user.name;
  
  const parts = [
    user.fname,
    user.mname,
    user.lname,
    user.extension_name
  ].filter(Boolean);
  
  return parts.length > 0 ? parts.join(' ') : user.username || 'Unknown User';
};

const getMovementTypeConfig = (movementType, transactionType) => {
  // Determine movement type based on transaction type if movement_type is not properly set
  let actualMovementType = movementType;
  
  if (!movementType || movementType === 'unknown') {
    // Infer movement type from transaction type
    const stockInTypes = ['purchase', 'grant', 'return', 'transfer_in', 'initial_stock'];
    const stockOutTypes = ['distribution', 'damage', 'expired', 'transfer_out'];
    const adjustmentTypes = ['adjustment'];
    
    if (stockInTypes.includes(transactionType)) {
      actualMovementType = 'stock_in';
    } else if (stockOutTypes.includes(transactionType)) {
      actualMovementType = 'stock_out';
    } else if (adjustmentTypes.includes(transactionType)) {
      actualMovementType = 'adjustment';
    }
  }

  const movementMap = {
    stock_in: { 
      text: 'Stock In', 
      color: 'success', 
      icon: <TrendingUp fontSize="small" /> 
    },
    stock_out: { 
      text: 'Stock Out', 
      color: 'error', 
      icon: <TrendingDown fontSize="small" /> 
    },
    adjustment: { 
      text: 'Adjustment', 
      color: 'warning', 
      icon: <AdjustIcon fontSize="small" /> 
    },
    transfer: { 
      text: 'Transfer', 
      color: 'info', 
      icon: <SwapHoriz fontSize="small" /> 
    },
    distribution: { 
      text: 'Distribution', 
      color: 'primary', 
      icon: <DistributionIcon fontSize="small" /> 
    }
  };

  const movement = movementMap[actualMovementType] || { 
    text: 'Unknown', 
    color: 'default', 
    icon: null 
  };

  return (
    <Box display="flex" alignItems="center" gap={1}>
      {movement.icon}
      <Typography 
        variant="body2" 
        fontWeight="medium"
        sx={{ color: `${movement.color}.main` }}
      >
        {movement.text}
      </Typography>
    </Box>
  );
};

const getTransactionTypeConfig = (transactionType) => {
  // Handle object type
  let typeValue = transactionType;
  if (typeof transactionType === 'object') {
    typeValue = transactionType?.label || transactionType?.code || 'N/A';
  }
  
  const typeMap = {
    purchase: { text: 'Purchase', color: 'primary' },
    grant: { text: 'Grant', color: 'success' },
    return: { text: 'Return', color: 'info' },
    distribution: { text: 'Distribution', color: 'primary' },
    damage: { text: 'Damaged/Lost', color: 'error' },
    expired: { text: 'Expired Items', color: 'error' },
    transfer_in: { text: 'Transfer In', color: 'info' },
    transfer_out: { text: 'Transfer Out', color: 'info' },
    adjustment: { text: 'Stock Adjustment', color: 'warning' },
    initial_stock: { text: 'Initial Stock', color: 'default' }
  };

  const transaction = typeMap[typeValue] || { text: typeValue || 'N/A', color: 'default' };

  return (
    <Chip
      label={transaction.text}
      size="small"
      color={transaction.color}
      variant="outlined"
      sx={{ fontSize: '0.75rem', height: '24px' }}
    />
  );
};

const getStatusLabel = (status) => {
  // Handle object type
  let statusValue = status;
  let statusCode = '';
  
  if (typeof status === 'object') {
    statusValue = status?.label || status?.code || 'N/A';
    statusCode = status?.code || '';
  } else {
    statusCode = status || '';
  }
  
  const statusMap = {
    pending: { text: 'Pending', color: 'warning' },
    approved: { text: 'Approved', color: 'info' },
    rejected: { text: 'Rejected', color: 'error' },
    completed: { text: 'Completed', color: 'success' },
    allocated: { text: 'Allocated', color: 'info' },
    out_for_delivery: { text: 'Out for Delivery', color: 'warning' },
    delivered: { text: 'Delivered', color: 'success' },
    unclaimed: { text: 'Unclaimed', color: 'error' },
    returned: { text: 'Returned', color: 'error' }
  };

  const statusInfo = statusMap[statusCode] || statusMap[statusValue] || { text: statusValue || 'Unknown', color: 'default' };

  return (
    <Chip
      label={statusInfo.text}
      size="small"
      color={statusInfo.color}
      variant="filled"
      sx={{ fontSize: '0.75rem', height: '24px', fontWeight: 500 }}
    />
  );
};

const getQuantityDisplay = (quantity, movementType, unit) => {
  const isNegative = movementType === 'stock_out' || movementType === 'distribution';
  const formattedQuantity = formatQuantityValue(Math.abs(quantity), unit);
  const displayQuantity = isNegative ? `-${formattedQuantity}` : `+${formattedQuantity}`;
  
  return (
    <Typography 
      variant="body2" 
      fontWeight="600"
      sx={{ 
        color: isNegative ? 'error.main' : 'success.main'
      }}
    >
      {displayQuantity}
    </Typography>
  );
};

const formatCurrency = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num) || num === 0) return '—';
  return `₱${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const formatDateTime = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const determineMovementType = (transactionType) => {
  const stockInTypes = ['purchase', 'grant', 'return', 'transfer_in', 'initial_stock'];
  const stockOutTypes = ['distribution', 'damage', 'expired', 'transfer_out'];
  
  if (stockInTypes.includes(transactionType)) {
    return 'stock_in';
  } if (stockOutTypes.includes(transactionType)) {
    return 'stock_out';
  } 
    return 'adjustment';
  
};

const applyPagination = (transactions, page, limit) => {
  return transactions.slice(page * limit, page * limit + limit);
};

// Expandable row component for additional details
const TransactionDetailsRow = ({ transaction, isOpen }) => {
  const txType = typeof transaction.transaction_type === 'object' 
    ? (transaction.transaction_type?.code || transaction.transaction_type?.label)
    : transaction.transaction_type;
  const isDistribution = txType === 'distribution';
  const distributionInfo = transaction.distribution_summary || transaction.distribution;
  
  return (
    <TableRow>
      <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={isDistribution ? 13 : 12}>
        <Collapse in={isOpen} timeout="auto" unmountOnExit>
          <Box sx={{ margin: 1, p: 2, backgroundColor: 'grey.50', borderRadius: 1 }}>
            <Typography variant="h6" gutterBottom component="div" fontWeight={600}>
              Transaction Details
            </Typography>
            
            {/* Distribution Details Section */}
            {isDistribution && distributionInfo && (
              <Box sx={{ mb: 3, p: 2, bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
                <Typography variant="subtitle2" fontWeight={600} gutterBottom sx={{ color: 'primary.main', mb: 2 }}>
                  Distribution Information
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 2 }}>
                  {distributionInfo.program_title && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block" fontWeight={600}>
                        Program
                      </Typography>
                      <Typography variant="body2" fontWeight={600} sx={{ color: 'primary.main' }}>
                        {distributionInfo.program_title}
                      </Typography>
                      {distributionInfo.program_barangay && (
                        <Typography variant="caption" color="text.secondary">
                          {distributionInfo.program_barangay}
                        </Typography>
                      )}
                    </Box>
                  )}
                  {distributionInfo.beneficiaries && distributionInfo.beneficiaries.length > 0 && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block" fontWeight={600}>
                        Beneficiaries ({distributionInfo.beneficiaries.length})
                      </Typography>
                      <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                        {distributionInfo.beneficiaries.slice(0, 5).map((ben, idx) => (
                          <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="body2" fontWeight={500}>
                              {ben.name}
                            </Typography>
                            <Chip
                              label={`${formatQuantityValue(ben.quantity, transaction.inventory?.unit)} ${transaction.inventory?.unit || ''}`}
                              size="small"
                              variant="outlined"
                              sx={{ ml: 1, fontSize: '0.7rem', height: 20 }}
                            />
                          </Box>
                        ))}
                        {distributionInfo.beneficiaries.length > 5 && (
                          <Typography variant="caption" color="text.secondary">
                            +{distributionInfo.beneficiaries.length - 5} more beneficiaries
                          </Typography>
                        )}
                      </Stack>
                    </Box>
                  )}
                  {distributionInfo.batches && distributionInfo.batches.length > 0 && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block" fontWeight={600}>
                        Batches ({distributionInfo.batches.length})
                      </Typography>
                      <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                        {(() => {
                          // Calculate total quantity per batch by grouping by batch_number
                          const batchTotals = {};
                          
                          // Group batches by batch_number and sum quantities
                          distributionInfo.batches.forEach(batch => {
                            const batchNum = batch.batch_number;
                            if (!batchTotals[batchNum]) {
                              batchTotals[batchNum] = {
                                batch_number: batchNum,
                                quantity: 0,
                                location: batch.location || 'Unknown'
                              };
                            }
                            batchTotals[batchNum].quantity += parseFloat(batch.quantity || 0);
                          });
                          
                          // If we have total_quantity and only one batch, use total_quantity for accuracy
                          if (distributionInfo.total_quantity && Object.keys(batchTotals).length === 1) {
                            const singleBatch = Object.values(batchTotals)[0];
                            const calculatedTotal = singleBatch.quantity;
                            
                            // If calculated doesn't match total_quantity, use total_quantity (more accurate)
                            if (Math.abs(calculatedTotal - distributionInfo.total_quantity) > 0.01) {
                              singleBatch.quantity = distributionInfo.total_quantity;
                            }
                          }
                          
                          return Object.values(batchTotals).map((batch, idx) => (
                            <Box key={idx}>
                              <Typography variant="body2" fontWeight={500} sx={{ fontFamily: 'monospace' }}>
                                {batch.batch_number}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {batch.location} • {formatQuantityValue(batch.quantity, transaction.inventory?.unit)} {transaction.inventory?.unit || ''}
                              </Typography>
                            </Box>
                          ));
                        })()}
                      </Stack>
                    </Box>
                  )}
                  {distributionInfo.batch_allocation && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block" fontWeight={600}>
                        Batch Allocation
                      </Typography>
                      <Typography variant="body2" fontWeight={500} sx={{ fontFamily: 'monospace' }}>
                        {distributionInfo.batch_allocation.batch_number}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Location: {distributionInfo.batch_allocation.warehouse_location}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Quantity: {formatQuantityValue(distributionInfo.batch_allocation.quantity, transaction.inventory?.unit)} {transaction.inventory?.unit || ''}
                      </Typography>
                    </Box>
                  )}
                  {!distributionInfo.batches && !distributionInfo.batch_allocation && transaction.batch?.number && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block" fontWeight={600}>
                        Batch Number
                      </Typography>
                      <Typography variant="body2" fontWeight={500} sx={{ fontFamily: 'monospace' }}>
                        {transaction.batch.number}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>
            )}
            
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2, mt: 2 }}>
              {transaction.source && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Source
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {transaction.source}
                  </Typography>
                </Box>
              )}
              {transaction.destination && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Destination
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {transaction.destination}
                  </Typography>
                </Box>
              )}
              {transaction.batch?.expiry_date && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Expiry Date
                  </Typography>
                  <Typography variant="body2" fontWeight={500} color={new Date(transaction.batch.expiry_date) < new Date() ? 'error.main' : 'text.primary'}>
                    {formatDate(transaction.batch.expiry_date)}
                  </Typography>
                </Box>
              )}
              {transaction.movement_status && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Movement Status
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {transaction.movement_status}
                  </Typography>
                </Box>
              )}
              {transaction.current_location && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Current Location
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {transaction.current_location}
                  </Typography>
                </Box>
              )}
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Transacted By
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {getUserFullName(transaction.transacted_by || transaction.transactor)}
                </Typography>
              </Box>
              {transaction.approved_by && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Approved By
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {getUserFullName(transaction.approved_by)}
                  </Typography>
                </Box>
              )}
            </Box>
            {transaction.remarks && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Remarks
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                  {transaction.remarks}
                </Typography>
              </Box>
            )}
          </Box>
        </Collapse>
      </TableCell>
    </TableRow>
  );
};

function StockTransactionsTable({ transactions, selectedInventory }) {
  const theme = useTheme();
  const [selected, setSelected] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState('transaction_date');
  const [order, setOrder] = useState('desc');
  const [expandedRows, setExpandedRows] = useState(new Set());

  const handleSelectAll = (event) => {
    setSelected(event.target.checked ? transactions.map((t) => t.id) : []);
  };

  const handleSelectOne = (event, id) => {
    if (event.target.checked) {
      setSelected((prev) => [...prev, id]);
    } else {
      setSelected((prev) => prev.filter((selectedId) => selectedId !== id));
    }
  };

  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleExpandRow = (transactionId) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(transactionId)) {
      newExpanded.delete(transactionId);
    } else {
      newExpanded.add(transactionId);
    }
    setExpandedRows(newExpanded);
  };

  const sortedTransactions = transactions.slice().sort((a, b) => {
    let aVal = a[orderBy];
    let bVal = b[orderBy];

    // Handle date fields
    if (['transaction_date', 'created_at'].includes(orderBy)) {
      aVal = new Date(aVal);
      bVal = new Date(bVal);
    }

    // Handle numeric fields
    if (['quantity', 'unit_cost', 'total_value', 'running_balance'].includes(orderBy)) {
      aVal = parseFloat(aVal) || 0;
      bVal = parseFloat(bVal) || 0;
    }

    // Handle string fields
    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase();
      bVal = bVal.toLowerCase();
    }

    if (order === 'asc') {
      return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    } 
      return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
    
  });

  const paginatedTransactions = applyPagination(sortedTransactions, page, rowsPerPage);

  const selectedAll = selected.length === transactions.length && transactions.length > 0;
  const selectedSome = selected.length > 0 && selected.length < transactions.length;

  if (transactions.length === 0) {
    return (
      <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableBody>
              <TableRow>
                <TableCell colSpan={selectedInventory ? 14 : 15} align="center" sx={{ py: 8 }}>
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No stock transactions found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {selectedInventory 
                      ? `No transactions found for ${selectedInventory.item_name}`
                      : 'Stock movements will appear here once you start managing inventory.'
                    }
                  </Typography>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    );
  }

  return (
    <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" sx={{ width: '60px' }}>
                <Checkbox
                  color="primary"
                  checked={selectedAll}
                  indeterminate={selectedSome}
                  onChange={handleSelectAll}
                />
              </TableCell>
              <TableCell sx={{ width: '50px' }} />
              {!selectedInventory && (
                <TableCell sx={{ width: '180px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                  Item
                </TableCell>
              )}
              <TableCell sx={{ width: '150px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Reference
              </TableCell>
              <TableCell sx={{ width: '150px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Program & Beneficiary
              </TableCell>
              <TableCell sx={{ width: '120px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Batch
              </TableCell>
              <TableCell sx={{ width: '120px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Movement
              </TableCell>
              <TableCell sx={{ width: '140px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Transaction
              </TableCell>
              <TableCell align="right" sx={{ width: '100px' }}>
                <TableSortLabel
                  active={orderBy === 'quantity'}
                  direction={orderBy === 'quantity' ? order : 'asc'}
                  onClick={() => handleRequestSort('quantity')}
                  sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}
                >
                  Quantity
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ width: '120px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Unit Cost
              </TableCell>
              <TableCell align="right" sx={{ width: '140px' }}>
                <TableSortLabel
                  active={orderBy === 'total_value'}
                  direction={orderBy === 'total_value' ? order : 'asc'}
                  onClick={() => handleRequestSort('total_value')}
                  sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}
                >
                  Total Value
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ width: '120px' }}>
                <TableSortLabel
                  active={orderBy === 'running_balance'}
                  direction={orderBy === 'running_balance' ? order : 'asc'}
                  onClick={() => handleRequestSort('running_balance')}
                  sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}
                >
                  Balance After
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ width: '110px' }}>
                <TableSortLabel
                  active={orderBy === 'transaction_date'}
                  direction={orderBy === 'transaction_date' ? order : 'asc'}
                  onClick={() => handleRequestSort('transaction_date')}
                  sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}
                >
                  Date
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ width: '100px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Status
              </TableCell>
              <TableCell sx={{ width: '160px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '12px' }}>
                Transacted By
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedTransactions.map((transaction) => {
              const isSelected = selected.includes(transaction.id);
              const isExpanded = expandedRows.has(transaction.id);
              const hasDetails = transaction.source || transaction.destination || transaction.batch?.number || transaction.batch?.expiry_date || transaction.remarks || transaction.movement_status || transaction.current_location || transaction.distribution_summary || transaction.distribution;
              
              // Handle transaction_type object
              const txType = typeof transaction.transaction_type === 'object' 
                ? (transaction.transaction_type?.code || transaction.transaction_type?.label)
                : transaction.transaction_type;
              
              const actualMovementType = transaction.movement_type || determineMovementType(txType);
              
              return (
                <React.Fragment key={transaction.id}>
                  <TableRow hover selected={isSelected}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        color="primary"
                        checked={isSelected}
                        onChange={(e) => handleSelectOne(e, transaction.id)}
                      />
                    </TableCell>
                    
                    {/* Expand/Collapse Button */}
                    <TableCell>
                      {hasDetails && (
                        <IconButton
                          size="small"
                          onClick={() => handleExpandRow(transaction.id)}
                          sx={{ color: 'text.secondary' }}
                        >
                          {isExpanded ? <ExpandLess /> : <ExpandMore />}
                        </IconButton>
                      )}
                    </TableCell>
                    
                    {/* Item Name (only show if not filtered by specific inventory) */}
                    {!selectedInventory && (
                      <TableCell sx={{ maxWidth: '180px' }}>
                        <Box>
                          <Typography fontWeight="600" variant="body2" noWrap>
                            {transaction.inventory?.name || transaction.inventory?.item_name || 'Unknown Item'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                            ID: {transaction.inventory?.id || 'N/A'}
                          </Typography>
                        </Box>
                      </TableCell>
                    )}

                    {/* Reference Number */}
                    <TableCell sx={{ maxWidth: '150px' }}>
                      {transaction.reference_number ? (
                        <Typography variant="body2" color="primary.main" sx={{ fontFamily: 'monospace', fontWeight: 500 }}>
                          {transaction.reference_number}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          —
                        </Typography>
                      )}
                    </TableCell>

                    {/* Program & Beneficiary (for distributions) */}
                    <TableCell sx={{ maxWidth: '150px' }}>
                      {(() => {
                        const txType = typeof transaction.transaction_type === 'object' 
                          ? (transaction.transaction_type?.code || transaction.transaction_type?.label)
                          : transaction.transaction_type;
                        
                        if (txType === 'distribution') {
                          return (
                            <Box>
                              {transaction.distribution_summary ? (
                                <>
                                  <Typography variant="body2" fontWeight="600" noWrap title={transaction.distribution_summary.program_title || 'Unknown Program'}>
                                    {transaction.distribution_summary.program_title || 'Unknown Program'}
                                  </Typography>
                                  {transaction.distribution_summary.program_barangay && (
                                    <Typography variant="caption" color="text.secondary" display="block">
                                      {transaction.distribution_summary.program_barangay}
                                    </Typography>
                                  )}
                                  <Chip
                                    label={`${transaction.distribution_summary.total_beneficiaries || transaction.distribution_summary.beneficiaries?.length || 0} beneficiaries`}
                                    size="small"
                                    sx={{
                                      mt: 0.5,
                                      fontSize: '0.7rem',
                                      height: 20,
                                      bgcolor: '#eff6ff',
                                      color: '#1e40af'
                                    }}
                                  />
                                </>
                              ) : transaction.distribution ? (
                                <>
                                  <Typography variant="body2" fontWeight="600" noWrap title={transaction.distribution.program?.title || 'Unknown Program'}>
                                    {transaction.distribution.program?.title || 'Unknown Program'}
                                  </Typography>
                                  <Typography variant="caption" color="primary.main" noWrap>
                                    {transaction.distribution.beneficiary?.name || 'Unknown Beneficiary'}
                                  </Typography>
                                </>
                              ) : (
                                <Typography variant="caption" color="text.secondary">
                                  N/A
                                </Typography>
                              )}
                            </Box>
                          );
                        }
                        return (
                          <Typography variant="caption" color="text.secondary">
                            —
                          </Typography>
                        );
                      })()}
                    </TableCell>

                    {/* Batch Number */}
                    <TableCell>
                      {(() => {
                        // For distributions, check distribution_summary first
                        if (transaction.transaction_type === 'distribution' && transaction.distribution_summary) {
                          const batchNumbers = transaction.distribution_summary.batch_numbers || [];
                          if (batchNumbers.length > 0) {
                            return (
                              <Box>
                                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 500 }}>
                                  {batchNumbers[0]}
                                </Typography>
                                {batchNumbers.length > 1 && (
                                  <Typography variant="caption" color="text.secondary">
                                    +{batchNumbers.length - 1} more
                                  </Typography>
                                )}
                              </Box>
                            );
                          }
                        }
                        // Fallback to transaction.batch
                        if (transaction.batch?.number) {
                          return (
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 500 }}>
                              {transaction.batch.number}
                            </Typography>
                          );
                        }
                        return (
                          <Typography variant="caption" color="text.secondary">
                            —
                          </Typography>
                        );
                      })()}
                    </TableCell>

                    {/* Movement Type */}
                    <TableCell>
                      {getMovementTypeConfig(actualMovementType, transaction.transaction_type)}
                    </TableCell>

                    {/* Transaction Type */}
                    <TableCell>
                      {getTransactionTypeConfig(txType)}
                    </TableCell>

                    {/* Quantity */}
                    <TableCell align="right">
                      <Box>
                        {getQuantityDisplay(transaction.quantity, actualMovementType, transaction.inventory?.unit || transaction.inventory?.unit_of_measure)}
                        <Typography variant="caption" color="text.secondary">
                          {transaction.inventory?.unit || transaction.inventory?.unit_of_measure || 'unit'}
                        </Typography>
                      </Box>
                    </TableCell>

                    {/* Unit Cost */}
                    <TableCell align="right">
                      <Typography variant="body2" color="text.primary">
                        {formatCurrency(transaction.unit_cost)}
                      </Typography>
                    </TableCell>

                    {/* Total Value */}
                    <TableCell align="right">
                      <Typography fontWeight="600" color="text.primary">
                        {formatCurrency(transaction.total_value)}
                      </Typography>
                    </TableCell>

                    {/* Running Balance After Transaction */}
                    <TableCell align="right">
                      <Typography
                        variant="body2"
                        fontWeight="600"
                        color={
                          parseFloat(transaction.running_balance || 0) <= 0 ? 'error.main' : 'text.primary'
                        }
                        sx={{ fontFamily: 'monospace' }}
                      >
                        {formatQuantityValue(transaction.running_balance || 0, transaction.inventory?.unit || transaction.inventory?.unit_of_measure)} {transaction.inventory?.unit || transaction.inventory?.unit_of_measure || 'unit'}
                      </Typography>
                    </TableCell>

                    {/* Date & Time */}
                    <TableCell>
                      <Box>
                        <Typography variant="body2" fontWeight="500">
                          {formatDate(transaction.transaction_date)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDateTime(transaction.occurred_at || transaction.created_at)}
                        </Typography>
                      </Box>
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      {getStatusLabel(transaction.status || transaction.movement_status)}
                    </TableCell>

                    {/* Transacted By - With role */}
                    <TableCell>
                      <Box>
                        <Typography variant="body2" fontWeight="500" noWrap>
                          {getUserFullName(transaction.transacted_by || transaction.transactor)}
                        </Typography>
                        {(transaction.transacted_by?.role || transaction.transactor?.role) && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {(transaction.transacted_by || transaction.transactor)?.role}
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                  
                  {/* Expandable Details Row */}
                  {hasDetails && (
                    <TransactionDetailsRow transaction={transaction} isOpen={isExpanded} />
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Box p={2}>
        <TablePagination
          component="div"
          count={transactions.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50, 100]}
          showFirstButton
          showLastButton
        />
      </Box>
    </Card>
  );
}

StockTransactionsTable.propTypes = {
  transactions: PropTypes.array.isRequired,
  selectedInventory: PropTypes.object
};

StockTransactionsTable.defaultProps = {
  transactions: [],
  selectedInventory: null
};

export default StockTransactionsTable;