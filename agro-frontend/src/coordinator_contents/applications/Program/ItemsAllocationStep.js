/* eslint-disable no-restricted-globals */
/* eslint-disable react/jsx-no-duplicate-props */
import { useMemo, useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  TextField,
  Typography,
  Paper,
  Stack,
  Alert,
  Checkbox,
  IconButton,
  Button,
  Collapse,
  Chip,
  Grid,
  MenuItem,
  Divider,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  InputAdornment,
  AlertTitle
} from '@mui/material';
import { 
  Plus, Trash2, ChevronDown, ChevronUp, Copy, AlertCircle, PackageX, 
  Info, CheckCircle
} from 'lucide-react';

function ItemsAllocationStep({
  inventoryOptions,
  inventoryLoading,
  inventoryError,
  selectedItemIds,
  toggleItem,
  beneficiaryOptions,
  selectedBeneficiaryIds,
  batchAllocations,
  batchesByInventory,
  addBatchRow,
  updateBatchRow,
  removeBatchRow,
  getTotalQty,
  error,
  expandedBeneficiary,
  setExpandedBeneficiary
}) {
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkConfig, setBulkConfig] = useState({
    itemId: '',
    batchId: '',
    quantity: ''
  });
  const [validationErrors, setValidationErrors] = useState({});

  // ═══════════════════════════════════════════════════════════
  // ✅ MEMOIZED SELECTIONS
  // ═══════════════════════════════════════════════════════════
  const selectedBeneficiaries = useMemo(() => {
    return beneficiaryOptions.filter(b => selectedBeneficiaryIds.has(b.id));
  }, [beneficiaryOptions, selectedBeneficiaryIds]);

  const selectedItems = useMemo(() => {
    return inventoryOptions.filter(item => selectedItemIds.has(item.id));
  }, [inventoryOptions, selectedItemIds]);

  // ═══════════════════════════════════════════════════════════
  // ✅ FIXED: BATCH USAGE CALCULATION
  // Calculate total usage of a batch across all beneficiaries/items
  // Properly excludes the current row being edited
  // ═══════════════════════════════════════════════════════════
  const getBatchUsage = useCallback((batchId, excludeBeneficiary = null, excludeItem = null, excludeRow = null) => {
    if (!batchId) return 0;
    
    let totalUsed = 0;
    try {
      Object.entries(batchAllocations).forEach(([beneficiaryId, items]) => {
        Object.entries(items).forEach(([itemId, rows]) => {
          rows.forEach((row, idx) => {
            // ✅ FIX: Convert to strings for proper comparison
            const isSameBeneficiary = String(beneficiaryId) === String(excludeBeneficiary);
            const isSameItem = String(itemId) === String(excludeItem);
            const isSameRow = idx === excludeRow;
            
            // Skip the excluded row (the one being currently edited)
            if (excludeBeneficiary !== null && 
                excludeItem !== null && 
                excludeRow !== null &&
                isSameBeneficiary && 
                isSameItem && 
                isSameRow) {
              return; // Don't count this row
            }
            
            if (row.batchId === batchId && row.quantity) {
              const qty = parseFloat(row.quantity);
              if (!isNaN(qty) && qty > 0) {
                totalUsed += qty;
              }
            }
          });
        });
      });
    } catch (err) {
      console.error('[ItemsAllocation] Error calculating batch usage:', err);
    }
    
    return totalUsed;
  }, [batchAllocations]);

  // ═══════════════════════════════════════════════════════════
  // ✅ GET SELECTED BATCHES FOR ITEM
  // Get batches already selected for a beneficiary/item (prevent duplicates)
  // ═══════════════════════════════════════════════════════════
  const getSelectedBatchesForItem = useCallback((beneficiaryId, itemId, excludeRowIndex = null) => {
    try {
      const rows = batchAllocations?.[beneficiaryId]?.[itemId] || [];
      return rows
        .map((row, idx) => (idx !== excludeRowIndex && row.batchId) ? row.batchId : null)
        .filter(Boolean);
    } catch (err) {
      console.error('[ItemsAllocation] Error getting selected batches:', err);
      return [];
    }
  }, [batchAllocations]);

  // ═══════════════════════════════════════════════════════════
  // ✅ FIXED: CALCULATE AVAILABLE BATCH QUANTITY
  // Returns available quantity considering usage across all allocations
  // Now properly excludes current row when editing
  // ═══════════════════════════════════════════════════════════
  const getAvailableBatchQuantity = useCallback((batchId, beneficiaryId, itemId, rowIndex) => {
    if (!batchId) return 0;
    
    try {
      // Find batch in the inventory's batches
      const batch = Object.values(batchesByInventory)
        .flat()
        .find(b => b.id === batchId);
      
      if (!batch) {
        console.warn(`[ItemsAllocation] Batch ${batchId} not found`);
        return 0;
      }
      
      const totalBalance = parseFloat(batch.current_balance) || 0;
      
      // ✅ FIX: Pass all three parameters to properly exclude current row
      const usedElsewhere = getBatchUsage(batchId, beneficiaryId, itemId, rowIndex);
      
      const available = Math.max(0, totalBalance - usedElsewhere);
      
      console.log(`[ItemsAllocation] Batch ${batchId} availability:`, {
        totalBalance,
        usedElsewhere,
        available,
        excludingRow: rowIndex
      });
      
      return available;
    } catch (err) {
      console.error('[ItemsAllocation] Error calculating available quantity:', err);
      return 0;
    }
  }, [batchesByInventory, getBatchUsage]);

  // ═══════════════════════════════════════════════════════════
  // ✅ VALIDATE BULK ALLOCATION
  // ═══════════════════════════════════════════════════════════
  const validateBulkAllocation = useCallback(() => {
    const errors = {};
    
    if (!bulkConfig.itemId) {
      errors.itemId = 'Please select an item';
    }
    
    if (!bulkConfig.batchId) {
      errors.batchId = 'Please select a batch';
    }
    
    const quantity = parseFloat(bulkConfig.quantity);
    if (!bulkConfig.quantity || isNaN(quantity) || quantity <= 0) {
      errors.quantity = 'Please enter a valid quantity';
    } else if (bulkConfig.batchId) {
      // Check if there's enough stock for all beneficiaries
      const batch = Object.values(batchesByInventory)
        .flat()
        .find(b => b.id === bulkConfig.batchId);
      
      if (batch) {
        const totalNeeded = quantity * selectedBeneficiaries.length;
        const currentUsage = getBatchUsage(bulkConfig.batchId);
        const available = batch.current_balance - currentUsage;
        
        if (totalNeeded > available) {
          errors.quantity = `Insufficient stock. Available: ${available}, Needed: ${totalNeeded}`;
        }
      }
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [bulkConfig, selectedBeneficiaries.length, batchesByInventory, getBatchUsage]);

  // ═══════════════════════════════════════════════════════════
  // ✅ BULK ALLOCATION HANDLER
  // ═══════════════════════════════════════════════════════════
  const handleBulkAllocate = useCallback(() => {
    if (!validateBulkAllocation()) return;

    try {
      selectedBeneficiaries.forEach(beneficiary => {
        const existingRows = batchAllocations?.[beneficiary.id]?.[bulkConfig.itemId] || [];
        
        // Add first row if none exists
        if (existingRows.length === 0) {
          addBatchRow(beneficiary.id, bulkConfig.itemId);
        }

        // Update the first row
        updateBatchRow(beneficiary.id, bulkConfig.itemId, 0, 'batchId', bulkConfig.batchId);
        updateBatchRow(beneficiary.id, bulkConfig.itemId, 0, 'quantity', bulkConfig.quantity);
      });

      // Reset and close
      setBulkDialogOpen(false);
      setBulkConfig({ itemId: '', batchId: '', quantity: '' });
      setValidationErrors({});
    } catch (err) {
      console.error('[ItemsAllocation] Error in bulk allocation:', err);
      setValidationErrors({ general: 'Failed to apply bulk allocation. Please try again.' });
    }
  }, [validateBulkAllocation, selectedBeneficiaries, bulkConfig, batchAllocations, addBatchRow, updateBatchRow]);

  // ═══════════════════════════════════════════════════════════
  // ✅ COPY ALLOCATION HANDLER
  // Copy allocation from one beneficiary to others
  // ═══════════════════════════════════════════════════════════
  const handleCopyAllocation = useCallback((fromBeneficiaryId, toAllBeneficiaries = false) => {
    const sourceAllocations = batchAllocations[fromBeneficiaryId];
    if (!sourceAllocations) {
      console.warn('[ItemsAllocation] No allocations to copy from');
      return;
    }

    try {
      const targetBeneficiaries = toAllBeneficiaries
        ? selectedBeneficiaries.filter(b => b.id !== fromBeneficiaryId)
        : [];

      targetBeneficiaries.forEach(beneficiary => {
        Object.entries(sourceAllocations).forEach(([itemId, rows]) => {
          rows.forEach((row, index) => {
            // Add row if needed
            const existingRows = batchAllocations[beneficiary.id]?.[itemId] || [];
            if (index >= existingRows.length) {
              addBatchRow(beneficiary.id, itemId);
            }

            // Copy values
            if (row.batchId) {
              updateBatchRow(beneficiary.id, itemId, index, 'batchId', row.batchId);
            }
            if (row.quantity) {
              updateBatchRow(beneficiary.id, itemId, index, 'quantity', row.quantity);
            }
          });
        });
      });
    } catch (err) {
      console.error('[ItemsAllocation] Error copying allocation:', err);
    }
  }, [batchAllocations, selectedBeneficiaries, addBatchRow, updateBatchRow]);

  // ═══════════════════════════════════════════════════════════
  // ✅ HANDLE BATCH CHANGE
  // ═══════════════════════════════════════════════════════════
  const handleBatchChange = useCallback((beneficiaryId, itemId, rowIndex, batchId) => {
    try {
      updateBatchRow(beneficiaryId, itemId, rowIndex, 'batchId', batchId);
      
      // Clear quantity when changing batch to prevent over-allocation
      updateBatchRow(beneficiaryId, itemId, rowIndex, 'quantity', '');
    } catch (err) {
      console.error('[ItemsAllocation] Error updating batch:', err);
    }
  }, [updateBatchRow]);

  // ═══════════════════════════════════════════════════════════
  // ✅ HANDLE QUANTITY CHANGE
  // ═══════════════════════════════════════════════════════════
  const handleQuantityChange = useCallback((beneficiaryId, itemId, rowIndex, value) => {
    try {
      // Allow empty string for user to clear input
      if (value === '') {
        updateBatchRow(beneficiaryId, itemId, rowIndex, 'quantity', '');
        return;
      }

      const numValue = parseFloat(value);
      if (!isNaN(numValue) && numValue >= 0) {
        updateBatchRow(beneficiaryId, itemId, rowIndex, 'quantity', value);
      }
    } catch (err) {
      console.error('[ItemsAllocation] Error updating quantity:', err);
    }
  }, [updateBatchRow]);

  // ═══════════════════════════════════════════════════════════
  // ✅ RENDER CONTENT
  // ═══════════════════════════════════════════════════════════
  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      {/* ═══ ERROR ALERTS ═══ */}
      {(error || inventoryError) && (
        <Alert severity="error" sx={{ mb: 3 }} icon={<AlertCircle size={20} />}>
          <AlertTitle>Error</AlertTitle>
          {error || inventoryError}
        </Alert>
      )}

      {/* ═══ ITEM SELECTION ═══ */}
      <Box sx={{ mb: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6" fontWeight={600}>
              Select Items to Allocate
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Choose items that will be distributed to beneficiaries
            </Typography>
          </Box>
          {selectedItemIds.size > 0 && (
            <Chip 
              label={`${selectedItemIds.size} item${selectedItemIds.size > 1 ? 's' : ''} selected`} 
              color="primary" 
              icon={<CheckCircle size={16} />}
            />
          )}
        </Stack>

        {inventoryLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
              Loading inventory items...
            </Typography>
          </Box>
        ) : inventoryError ? (
          <Alert severity="error" icon={<AlertCircle size={20} />}>
            <AlertTitle>Failed to Load Inventory</AlertTitle>
            {inventoryError}
          </Alert>
        ) : inventoryOptions.length === 0 ? (
          <Alert severity="info" icon={<PackageX size={20} />}>
            <AlertTitle>No Inventory Available</AlertTitle>
            No items are currently available in inventory. Please add items before creating allocations.
          </Alert>
        ) : (
          <Grid container spacing={2}>
            {inventoryOptions.map(item => {
              const isSelected = selectedItemIds.has(item.id);
              const hasStock = item.available > 0;
              const hasBatches = item.batch_count > 0;
              
              return (
                <Grid item xs={12} sm={6} md={4} key={item.id}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2,
                      border: 1,
                      borderColor: isSelected ? 'primary.main' : hasStock ? 'grey.300' : 'grey.200',
                      bgcolor: isSelected ? 'primary.50' : hasStock ? 'white' : 'grey.50',
                      cursor: hasStock ? 'pointer' : 'not-allowed',
                      opacity: hasStock ? 1 : 0.6,
                      transition: 'all 0.2s',
                      '&:hover': hasStock ? { 
                        borderColor: 'primary.main', 
                        bgcolor: 'primary.50',
                        transform: 'translateY(-2px)',
                        boxShadow: 1
                      } : {}
                    }}
                    onClick={() => hasStock && toggleItem(item.id)}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                      <Checkbox 
                        checked={isSelected} 
                        disabled={!hasStock}
                      />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body1" fontWeight={500} gutterBottom>
                          {item.item_name}
                        </Typography>
                        {item.item_code && (
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                            Code: {item.item_code}
                          </Typography>
                        )}
                        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
                          <Chip
                            label={`${item.available} ${item.unit} available`}
                            size="small"
                            color={hasStock ? 'success' : 'default'}
                            variant={hasStock ? 'filled' : 'outlined'}
                          />
                          {hasBatches && (
                            <Chip 
                              label={`${item.batch_count} batch${item.batch_count > 1 ? 'es' : ''}`} 
                              size="small" 
                              variant="outlined"
                            />
                          )}
                        </Stack>
                        {!hasStock && (
                          <Typography variant="caption" color="error" display="block" sx={{ mt: 0.5 }}>
                            Out of stock
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Box>

      {/* ═══ NO SELECTIONS MESSAGE ═══ */}
      {selectedItemIds.size === 0 && !inventoryLoading && (
        <Alert severity="info" icon={<Info size={20} />} sx={{ mb: 3 }}>
          <AlertTitle>Select Items to Continue</AlertTitle>
          Please select at least one item from above to start allocating to beneficiaries.
        </Alert>
      )}

      {selectedBeneficiaries.length === 0 && selectedItemIds.size > 0 && (
        <Alert severity="warning" icon={<Info size={20} />} sx={{ mb: 3 }}>
          <AlertTitle>No Beneficiaries Selected</AlertTitle>
          Please go back to the previous step and select beneficiaries to allocate items to.
        </Alert>
      )}

      {/* ═══ BATCH ALLOCATION ═══ */}
      {selectedItemIds.size > 0 && selectedBeneficiaries.length > 0 && (
        <Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Box>
              <Typography variant="h6" fontWeight={600}>
                Allocate to Beneficiaries
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Assign quantities from specific batches to each beneficiary
              </Typography>
            </Box>
            <Button 
              variant="contained" 
              startIcon={<Copy size={16} />}
              onClick={() => setBulkDialogOpen(true)}
            >
              Bulk Allocate
            </Button>
          </Stack>

          <Stack spacing={2}>
            {selectedBeneficiaries.map(beneficiary => {
              const isExpanded = expandedBeneficiary === beneficiary.id;
              const hasAllocations = selectedItems.some(item => {
                const total = getTotalQty(beneficiary.id, item.id);
                return total > 0;
              });

              return (
                <Paper 
                  key={beneficiary.id} 
                  elevation={0} 
                  sx={{ 
                    border: 1, 
                    borderColor: hasAllocations ? 'success.main' : 'grey.300',
                    transition: 'all 0.2s'
                  }}
                >
                  {/* Beneficiary Header */}
                  <Box
                    onClick={() => setExpandedBeneficiary(isExpanded ? null : beneficiary.id)}
                    sx={{ 
                      p: 2, 
                      cursor: 'pointer', 
                      '&:hover': { bgcolor: 'grey.50' },
                      transition: 'background-color 0.2s'
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {beneficiary.full_name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {beneficiary.barangay || 'No barangay specified'}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1} alignItems="center">
                        {hasAllocations && (
                          <>
                            <Chip 
                              label="Allocated" 
                              size="small" 
                              color="success" 
                              icon={<CheckCircle size={14} />}
                            />
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<Copy size={16} />}
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                handleCopyAllocation(beneficiary.id, true); 
                              }}
                            >
                              Copy to All
                            </Button>
                          </>
                        )}
                        <IconButton size="small">
                          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </IconButton>
                      </Stack>
                    </Stack>
                  </Box>

                  {/* Allocation Details */}
                  <Collapse in={isExpanded}>
                    <Divider />
                    <Box sx={{ p: 2 }}>
                      <Stack spacing={3}>
                        {selectedItems.map(item => {
                          const rows = batchAllocations?.[beneficiary.id]?.[item.id] || [];
                          const batches = batchesByInventory[item.id] || [];
                          const totalQty = getTotalQty(beneficiary.id, item.id);
                          const hasAvailableBatches = batches.length > 0;

                          return (
                            <Box key={item.id}>
                              <Stack 
                                direction="row" 
                                justifyContent="space-between" 
                                alignItems="center" 
                                sx={{ mb: 1.5 }}
                              >
                                <Typography variant="subtitle2" fontWeight={600}>
                                  {item.item_name}
                                </Typography>
                                {totalQty > 0 && (
                                  <Chip 
                                    label={`Total: ${totalQty} ${item.unit}`} 
                                    size="small" 
                                    color="success"
                                    variant="outlined"
                                  />
                                )}
                              </Stack>

                              {!hasAvailableBatches && (
                                <Alert severity="warning" icon={<PackageX size={18} />} sx={{ mb: 1.5 }}>
                                  No available batches for this item
                                </Alert>
                              )}

                              <Stack spacing={1.5}>
                                {rows.map((row, rowIndex) => {
                                  const selectedBatches = getSelectedBatchesForItem(
                                    beneficiary.id, 
                                    item.id, 
                                    rowIndex
                                  );
                                  const availableQty = row.batchId
                                    ? getAvailableBatchQuantity(row.batchId, beneficiary.id, item.id, rowIndex)
                                    : 0;
                                  const currentQty = parseFloat(row.quantity) || 0;
                                  const isOverAllocated = row.batchId && currentQty > availableQty;
                                  const availableBatches = batches.filter(
                                    b => {
                                      const batchAvailable = getAvailableBatchQuantity(b.id, beneficiary.id, item.id, rowIndex);
                                      return batchAvailable > 0 || b.id === row.batchId;
                                    }
                                  );

                                  return (
                                    <Box key={rowIndex}>
                                      <Stack direction="row" spacing={1} alignItems="flex-start">
                                        {/* Batch Selection */}
                                        <TextField
                                          select
                                          size="small"
                                          value={row.batchId || ''}
                                          onChange={(e) => handleBatchChange(
                                            beneficiary.id, 
                                            item.id, 
                                            rowIndex, 
                                            e.target.value
                                          )}
                                          sx={{ flex: 1 }}
                                          placeholder="Select batch"
                                          disabled={availableBatches.length === 0}
                                        >
                                          {availableBatches.length === 0 ? (
                                            <MenuItem value="" disabled>
                                              No batches available
                                            </MenuItem>
                                          ) : (
                                            availableBatches.map(batch => {
                                              const isAlreadySelected = selectedBatches.includes(batch.id);
                                              const batchAvailable = getAvailableBatchQuantity(
                                                batch.id, 
                                                beneficiary.id, 
                                                item.id, 
                                                rowIndex
                                              );
                                              
                                              return (
                                                <MenuItem 
                                                  key={batch.id} 
                                                  value={batch.id} 
                                                  disabled={isAlreadySelected}
                                                >
                                                  {batch.batch_number} ({batchAvailable.toFixed(2)} available)
                                                  {isAlreadySelected && ' - Already selected'}
                                                </MenuItem>
                                              );
                                            })
                                          )}
                                        </TextField>

                                        {/* Quantity Input */}
                                        <TextField
                                          size="small"
                                          type="number"
                                          value={row.quantity || ''}
                                          onChange={(e) => handleQuantityChange(
                                            beneficiary.id, 
                                            item.id, 
                                            rowIndex, 
                                            e.target.value
                                          )}
                                          placeholder="Qty"
                                          error={isOverAllocated}
                                          disabled={!row.batchId}
                                          sx={{ width: 140 }}
                                          inputProps={{ 
                                            min: 0, 
                                            max: availableQty,
                                            step: 0.01
                                          }}
                                          InputProps={{ 
                                            endAdornment: (
                                              <InputAdornment position="end">
                                                {item.unit}
                                              </InputAdornment>
                                            ) 
                                          }}
                                        />

                                        {/* Remove Button */}
                                        <IconButton 
                                          size="small" 
                                          color="error" 
                                          onClick={() => removeBatchRow(beneficiary.id, item.id, rowIndex)} 
                                          disabled={rows.length === 1}
                                          sx={{ mt: 0.5 }}
                                        >
                                          <Trash2 size={18} />
                                        </IconButton>
                                      </Stack>

                                      {/* Over-allocation Warning */}
                                      {isOverAllocated && (
                                        <Alert severity="error" sx={{ mt: 1 }} icon={<AlertCircle size={18} />}>
                                          Exceeds available quantity. Available: {availableQty.toFixed(2)} {item.unit}
                                        </Alert>
                                      )}

                                      {/* Batch Info */}
                                      {row.batchId && !isOverAllocated && currentQty > 0 && (
                                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                          {availableQty > 0 ? (
                                            `${availableQty.toFixed(2)} ${item.unit} remaining after this allocation`
                                          ) : (
                                            'Batch fully allocated'
                                          )}
                                        </Typography>
                                      )}
                                    </Box>
                                  );
                                })}

                                {/* Add Another Batch Button */}
                                {hasAvailableBatches && (
                                  <Button 
                                    size="small" 
                                    startIcon={<Plus size={16} />} 
                                    onClick={() => addBatchRow(beneficiary.id, item.id)} 
                                    variant="outlined" 
                                    sx={{ alignSelf: 'flex-start' }}
                                  >
                                    Add Another Batch
                                  </Button>
                                )}
                              </Stack>
                            </Box>
                          );
                        })}
                      </Stack>
                    </Box>
                  </Collapse>
                </Paper>
              );
            })}
          </Stack>
        </Box>
      )}

      {/* ═══ BULK ALLOCATION DIALOG ═══ */}
      <Dialog 
        open={bulkDialogOpen} 
        onClose={() => {
          setBulkDialogOpen(false);
          setValidationErrors({});
          setBulkConfig({ itemId: '', batchId: '', quantity: '' });
        }}
        maxWidth="sm" 
        fullWidth
      >
        <DialogTitle>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Copy size={20} />
            <Box>
              <Typography variant="h6">Bulk Allocate to All Beneficiaries</Typography>
              <Typography variant="body2" color="text.secondary">
                Apply the same allocation to all {selectedBeneficiaries.length} beneficiaries
              </Typography>
            </Box>
          </Stack>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 3 }}>
          {validationErrors.general && (
            <Alert severity="error" sx={{ mb: 2 }} icon={<AlertCircle size={18} />}>
              {validationErrors.general}
            </Alert>
          )}
          
          <Stack spacing={2.5}>
            {/* Item Selection */}
            <TextField
              select
              fullWidth
              label="Select Item"
              value={bulkConfig.itemId}
              onChange={(e) => {
                setBulkConfig(prev => ({ ...prev, itemId: e.target.value, batchId: '' }));
                setValidationErrors(prev => ({ ...prev, itemId: null }));
              }}
              error={!!validationErrors.itemId}
              helperText={validationErrors.itemId}
            >
              {selectedItems.map(item => (
                <MenuItem key={item.id} value={item.id}>
                  {item.item_name} ({item.available} {item.unit} available)
                </MenuItem>
              ))}
            </TextField>

            {/* Batch Selection */}
            {bulkConfig.itemId && (
              <TextField
                select
                fullWidth
                label="Select Batch"
                value={bulkConfig.batchId}
                onChange={(e) => {
                  setBulkConfig(prev => ({ ...prev, batchId: e.target.value }));
                  setValidationErrors(prev => ({ ...prev, batchId: null }));
                }}
                error={!!validationErrors.batchId}
                helperText={validationErrors.batchId}
              >
                {(batchesByInventory[bulkConfig.itemId] || [])
                  .filter(batch => batch.current_balance > 0)
                  .map(batch => (
                    <MenuItem key={batch.id} value={batch.id}>
                      {batch.batch_number} ({batch.current_balance} available)
                    </MenuItem>
                  ))}
              </TextField>
            )}

            {/* Quantity Input */}
            <TextField
              fullWidth
              type="number"
              label="Quantity per Beneficiary"
              value={bulkConfig.quantity}
              onChange={(e) => {
                setBulkConfig(prev => ({ ...prev, quantity: e.target.value }));
                setValidationErrors(prev => ({ ...prev, quantity: null }));
              }}
              inputProps={{ min: 0, step: 0.01 }}
              error={!!validationErrors.quantity}
              helperText={validationErrors.quantity || `This will allocate the same quantity to all ${selectedBeneficiaries.length} beneficiaries`}
            />

            {/* Summary Info */}
            {bulkConfig.itemId && bulkConfig.batchId && bulkConfig.quantity && (
              <Alert severity="info" icon={<Info size={18} />}>
                <AlertTitle>Allocation Summary</AlertTitle>
                <Typography variant="body2">
                  • Quantity per beneficiary: <strong>{bulkConfig.quantity}</strong>
                  <br />
                  • Total beneficiaries: <strong>{selectedBeneficiaries.length}</strong>
                  <br />
                  • Total quantity needed: <strong>{(parseFloat(bulkConfig.quantity) * selectedBeneficiaries.length).toFixed(2)}</strong>
                </Typography>
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => {
              setBulkDialogOpen(false);
              setValidationErrors({});
              setBulkConfig({ itemId: '', batchId: '', quantity: '' });
            }}
          >
            Cancel
          </Button>
          <Button 
            variant="contained" 
            onClick={handleBulkAllocate} 
            disabled={!bulkConfig.itemId || !bulkConfig.batchId || !bulkConfig.quantity}
          >
            Apply to All
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

ItemsAllocationStep.propTypes = {
  inventoryOptions: PropTypes.array.isRequired,
  inventoryLoading: PropTypes.bool.isRequired,
  inventoryError: PropTypes.string,
  selectedItemIds: PropTypes.instanceOf(Set).isRequired,
  toggleItem: PropTypes.func.isRequired,
  beneficiaryOptions: PropTypes.array.isRequired,
  selectedBeneficiaryIds: PropTypes.instanceOf(Set).isRequired,
  batchAllocations: PropTypes.object.isRequired,
  batchesByInventory: PropTypes.object.isRequired,
  addBatchRow: PropTypes.func.isRequired,
  updateBatchRow: PropTypes.func.isRequired,
  removeBatchRow: PropTypes.func.isRequired,
  getTotalQty: PropTypes.func.isRequired,
  error: PropTypes.string,
  expandedBeneficiary: PropTypes.any,
  setExpandedBeneficiary: PropTypes.func.isRequired
};

export default ItemsAllocationStep;