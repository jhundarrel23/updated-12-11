/* eslint-disable no-unused-vars */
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
  AlertTitle,
  Tooltip
} from '@mui/material';
import { 
  Plus, Trash2, ChevronDown, ChevronUp, Copy, AlertCircle, PackageX, 
  Info, CheckCircle, Lock, AlertTriangle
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
  // ✅ NEW: CALCULATE TOTAL ALLOCATED QUANTITY PER BATCH
  // ═══════════════════════════════════════════════════════════
  const getTotalAllocatedForBatch = useCallback((batchId) => {
    if (!batchId) return 0;
    
    let totalAllocated = 0;
    
    // Loop through all beneficiaries and all their item allocations
    Object.values(batchAllocations).forEach(beneficiaryAllocations => {
      Object.values(beneficiaryAllocations).forEach(itemRows => {
        itemRows.forEach(row => {
          if (row.batchId === batchId && row.quantity) {
            totalAllocated += parseFloat(row.quantity) || 0;
          }
        });
      });
    });
    
    return totalAllocated;
  }, [batchAllocations]);

  // ═══════════════════════════════════════════════════════════
  // ✅ UPDATED: GET REMAINING BATCH QUANTITY (after allocations)
  // ═══════════════════════════════════════════════════════════
  const getRemainingBatchQuantity = useCallback((batchId) => {
    if (!batchId) return 0;
    
    try {
      const batch = Object.values(batchesByInventory)
        .flat()
        .find(b => b.id === batchId);
      
      if (!batch) {
        console.warn(`[ItemsAllocation] Batch ${batchId} not found`);
        return 0;
      }
      
      // Start with backend's available quantity
      const backendAvailable = parseFloat(batch.available_quantity) || 0;
      
      // Subtract current allocations in this wizard session
      const currentlyAllocated = getTotalAllocatedForBatch(batchId);
      
      const remaining = backendAvailable - currentlyAllocated;
      
      return Math.max(0, remaining); // Never negative
    } catch (err) {
      console.error('[ItemsAllocation] Error getting batch availability:', err);
      return 0;
    }
  }, [batchesByInventory, getTotalAllocatedForBatch]);

  // ═══════════════════════════════════════════════════════════
  // ✅ FIXED: GET AVAILABLE BATCH QUANTITY (excludes current row properly)
  // ═══════════════════════════════════════════════════════════
  const getAvailableBatchQuantity = useCallback((batchId, excludeBeneficiaryId = null, excludeItemId = null, excludeRowIndex = null) => {
    if (!batchId) return 0;
    
    try {
      const batch = Object.values(batchesByInventory)
        .flat()
        .find(b => b.id === batchId);
      
      if (!batch) return 0;
      
      // Start with backend's available quantity
      const backendAvailable = parseFloat(batch.available_quantity) || 0;
      
      // Calculate total allocated (excluding the current row being edited)
      let totalAllocated = 0;
      const allocationDetails = [];
      
      Object.entries(batchAllocations).forEach(([beneficiaryId, beneficiaryAllocations]) => {
        Object.entries(beneficiaryAllocations).forEach(([itemId, itemRows]) => {
          itemRows.forEach((row, rowIndex) => {
            // ✅ FIX: Skip the current row being edited using STRING comparison
            const isCurrentRow = 
              String(excludeBeneficiaryId) === String(beneficiaryId) && 
              String(excludeItemId) === String(itemId) && 
              excludeRowIndex === rowIndex;
            
            const qty = parseFloat(row.quantity) || 0;
            
            if (!isCurrentRow && row.batchId === batchId && qty > 0) {
              totalAllocated += qty;
              allocationDetails.push(`Ben ${beneficiaryId} Row ${rowIndex}: ${qty}`);
            } else if (isCurrentRow) {
              allocationDetails.push(`Ben ${beneficiaryId} Row ${rowIndex}: ${qty} (EXCLUDED - current row)`);
            } else if (row.batchId === batchId) {
              allocationDetails.push(`Ben ${beneficiaryId} Row ${rowIndex}: ${qty} (SKIPPED - no quantity)`);
            }
          });
        });
      });
      
      const available = backendAvailable - totalAllocated;
      
      return Math.max(0, available);
    } catch (err) {
      console.error('[ItemsAllocation] Error getting batch availability:', err);
      return 0;
    }
  }, [batchesByInventory, batchAllocations]);

  // ═══════════════════════════════════════════════════════════
  // ✅ GET SELECTED BATCHES FOR ITEM (prevent duplicates)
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
      const totalNeeded = quantity * selectedBeneficiaries.length;
      const remaining = getRemainingBatchQuantity(bulkConfig.batchId);
      
      if (totalNeeded > remaining) {
        errors.quantity = `Insufficient stock. Remaining: ${remaining.toFixed(2)}, Needed: ${totalNeeded.toFixed(2)}`;
      }
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [bulkConfig, selectedBeneficiaries.length, getRemainingBatchQuantity]);

  // ═══════════════════════════════════════════════════════════
  // ✅ BULK ALLOCATION HANDLER
  // ═══════════════════════════════════════════════════════════
  const handleBulkAllocate = useCallback(() => {
    if (!validateBulkAllocation()) return;

    try {
      selectedBeneficiaries.forEach(beneficiary => {
        const existingRows = batchAllocations?.[beneficiary.id]?.[bulkConfig.itemId] || [];
        
        if (existingRows.length === 0) {
          addBatchRow(beneficiary.id, bulkConfig.itemId);
        }

        updateBatchRow(beneficiary.id, bulkConfig.itemId, 0, 'batchId', bulkConfig.batchId);
        updateBatchRow(beneficiary.id, bulkConfig.itemId, 0, 'quantity', bulkConfig.quantity);
      });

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
            const existingRows = batchAllocations[beneficiary.id]?.[itemId] || [];
            if (index >= existingRows.length) {
              addBatchRow(beneficiary.id, itemId);
            }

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
      updateBatchRow(beneficiaryId, itemId, rowIndex, 'quantity', '');
    } catch (err) {
      console.error('[ItemsAllocation] Error updating batch:', err);
    }
  }, [updateBatchRow]);

  // ═══════════════════════════════════════════════════════════
  // ✅ SMART UNIT DETECTION - Determine if unit should allow decimals
  // ═══════════════════════════════════════════════════════════
  const shouldAllowDecimals = useCallback((unit) => {
    if (!unit) return true; // Default to allowing decimals
    
    const unitLower = unit.toLowerCase().trim();
    
    // ✅ Units that should be WHOLE NUMBERS only (no decimals)
    const wholeNumberUnits = [
      'bag', 'bags', 'sack', 'sacks', 'pack', 'packs',
      'box', 'boxes', 'piece', 'pieces', 'pcs', 'pc',
      'unit', 'units', 'item', 'items',
      'head', 'heads', 'can', 'cans',
      'bottle', 'bottles', 'container', 'containers',
      'roll', 'rolls', 'sheet', 'sheets'
    ];
    
    // ✅ Units that ALLOW DECIMALS (weight, volume, length)
    const decimalUnits = [
      'kg', 'kilogram', 'kilograms', 'kilo', 'kilos',
      'g', 'gram', 'grams',
      'lbs', 'lb', 'pound', 'pounds',
      'l', 'liter', 'liters', 'litre', 'litres',
      'ml', 'milliliter', 'milliliters',
      'gal', 'gallon', 'gallons',
      'm', 'meter', 'meters', 'metre', 'metres',
      'cm', 'centimeter', 'centimeters',
      'ft', 'feet', 'foot',
      'ha', 'hectare', 'hectares'
    ];
    
    // Check if it's a whole number unit
    const isWholeNumber = wholeNumberUnits.some(u => unitLower === u || unitLower.endsWith(u));
    
    // If explicitly a whole number unit, don't allow decimals
    if (isWholeNumber) return false;
    
    // If explicitly a decimal unit, allow decimals
    const isDecimalUnit = decimalUnits.some(u => unitLower === u || unitLower.includes(u));
    if (isDecimalUnit) return true;
    
    // Default: allow decimals for unknown units
    return true;
  }, []);

  // ═══════════════════════════════════════════════════════════
  // ✅ HANDLE QUANTITY CHANGE - SMART FILTERING based on unit
  // ═══════════════════════════════════════════════════════════
  const handleQuantityChange = useCallback((beneficiaryId, itemId, rowIndex, value, unit) => {
    try {
      // Allow empty string (user clearing the field)
      if (value === '') {
        updateBatchRow(beneficiaryId, itemId, rowIndex, 'quantity', '');
        return;
      }

      const allowDecimals = shouldAllowDecimals(unit);
      
      // ✅ SMART VALIDATION based on unit type
      let isValidInput;
      
      if (allowDecimals) {
        // Allow decimals: "00.1", ".5", "5.", "5.5"
        isValidInput = /^(\d*\.?\d*|\.\d+)$/.test(value);
      } else {
        // Only whole numbers: "1", "10", "100" (no decimals)
        isValidInput = /^\d+$/.test(value);
      }
      
      if (!isValidInput) {
        return; // Reject invalid input
      }

      const numValue = parseFloat(value);
      
      // Only validate if we have a complete number
      if (!isNaN(numValue)) {
        if (numValue < 0) {
          return;
        }
        
        // ✅ For whole number units, ensure no decimals
        if (!allowDecimals && numValue % 1 !== 0) {
          return;
        }
      }
      
      // Store the raw input value
      updateBatchRow(beneficiaryId, itemId, rowIndex, 'quantity', value);
    } catch (err) {
      console.error('[ItemsAllocation] Error updating quantity:', err);
    }
  }, [updateBatchRow, shouldAllowDecimals]);

  // ═══════════════════════════════════════════════════════════
  // ✅ RENDER CONTENT
  // ═══════════════════════════════════════════════════════════
  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      {/* ─── ERROR ALERTS ─── */}
      {(error || inventoryError) && (
        <Alert severity="error" sx={{ mb: 3 }} icon={<AlertCircle size={20} />}>
          <AlertTitle>Error</AlertTitle>
          {error || inventoryError}
        </Alert>
      )}

      {/* ─── ITEM SELECTION ─── */}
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
              const hasLocked = item.locked > 0;
              const hasReserved = item.reserved > 0;
              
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
                            label={`${item.available.toFixed(2)} ${item.unit} available`}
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
                          {hasLocked && (
                            <Tooltip title="Some quantity locked (pending MAO verification)">
                              <Chip 
                                label={`${item.locked.toFixed(2)} locked`} 
                                size="small" 
                                color="warning"
                                icon={<Lock size={12} />}
                                variant="outlined"
                              />
                            </Tooltip>
                          )}
                          {hasReserved && (
                            <Tooltip title="Reserved for active programs">
                              <Chip 
                                label={`${item.reserved.toFixed(2)} reserved`} 
                                size="small" 
                                color="info"
                                variant="outlined"
                              />
                            </Tooltip>
                          )}
                        </Stack>
                        {!hasStock && (
                          <Typography variant="caption" color="error" display="block" sx={{ mt: 0.5 }}>
                            {hasLocked ? 'All stock locked or reserved' : 'Out of stock'}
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

      {/* ─── NO SELECTIONS MESSAGE ─── */}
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

      {/* ─── BATCH ALLOCATION ─── */}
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
                          
                          // ✅ Check if there are ANY batches with remaining stock (excluding currently selected batch with 0)
                          const hasAvailableBatches = batches.some(b => {
                            const remaining = getRemainingBatchQuantity(b.id);
                            const isCurrentlySelected = rows.some(r => r.batchId === b.id);
                            return remaining > 0 || isCurrentlySelected;
                          });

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
                                    label={`Total: ${totalQty.toFixed(shouldAllowDecimals(item.unit) ? 2 : 0)} ${item.unit}`} 
                                    size="small" 
                                    color="success"
                                    variant="outlined"
                                  />
                                )}
                              </Stack>

                              {!hasAvailableBatches && rows.every(r => !r.batchId || !r.quantity) && (
                                <Alert severity="warning" icon={<PackageX size={18} />} sx={{ mb: 1.5 }}>
                                  No available batches for this item. All stock has been allocated or is locked/reserved.
                                </Alert>
                              )}

                              <Stack spacing={1.5}>
                                {rows.map((row, rowIndex) => {
                                  const selectedBatches = getSelectedBatchesForItem(
                                    beneficiary.id, 
                                    item.id, 
                                    rowIndex
                                  );
                                  
                                  // ✅ CRITICAL FIX: Get available WITHOUT current row, then ADD current row back
                                  const availableWithoutCurrentRow = row.batchId
                                    ? getAvailableBatchQuantity(row.batchId, beneficiary.id, item.id, rowIndex)
                                    : 0;
                                  
                                  // ✅ Parse current quantity safely - handle empty, decimals, leading zeros
                                  const currentQty = row.quantity === '' || row.quantity === null || row.quantity === undefined
                                    ? 0 
                                    : parseFloat(row.quantity) || 0;
                                  
                                  // ✅ The REAL available for this row = available without this row
                                  const maxAllowedForThisRow = availableWithoutCurrentRow;
                                  
                                  // ✅ Check if the NEW quantity exceeds what's available
                                  // Use small epsilon for floating point comparison
                                  const EPSILON = 0.0001;
                                  const isOverAllocated = row.batchId && (currentQty - maxAllowedForThisRow) > EPSILON;
                                  
                                  // ✅ Filter batches - show if has remaining stock OR currently selected (even if 0)
                                  const availableBatches = batches.filter(b => {
                                    const remaining = getRemainingBatchQuantity(b.id);
                                    const isCurrentlySelected = b.id === row.batchId;
                                    return remaining > 0 || isCurrentlySelected;
                                  });

                                  const selectedBatch = row.batchId 
                                    ? batches.find(b => b.id === row.batchId)
                                    : null;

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
                                              const batchRemaining = getRemainingBatchQuantity(batch.id);
                                              
                                              return (
                                                <MenuItem 
                                                  key={batch.id} 
                                                  value={batch.id}
                                                  disabled={isAlreadySelected}
                                                >
                                                  <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
                                                    <Typography sx={{ flex: 1 }}>
                                                      {batch.batch_number} ({batchRemaining.toFixed(2)} remaining)
                                                    </Typography>
                                                    {batch.is_locked && (
                                                      <Tooltip title={`${batch.locked_quantity.toFixed(2)} locked (pending verification)`}>
                                                        <Lock size={14} style={{ color: '#ff9800' }} />
                                                      </Tooltip>
                                                    )}
                                                    {isAlreadySelected && (
                                                      <Typography variant="caption" color="text.secondary">
                                                        - Selected
                                                      </Typography>
                                                    )}
                                                  </Stack>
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
                                            e.target.value,
                                            item.unit // ✅ Pass unit for smart filtering
                                          )}
                                          placeholder="Qty"
                                          error={isOverAllocated}
                                          disabled={!row.batchId}
                                          sx={{ width: 140 }}
                                          inputProps={{ 
                                            min: 0, 
                                            max: maxAllowedForThisRow,
                                            step: shouldAllowDecimals(item.unit) ? 0.01 : 1, // ✅ Smart step
                                            pattern: shouldAllowDecimals(item.unit) ? undefined : '[0-9]*' // ✅ Mobile numeric keyboard
                                          }}
                                          InputProps={{ 
                                            endAdornment: (
                                              <InputAdornment position="end">
                                                {item.unit}
                                              </InputAdornment>
                                            ) 
                                          }}
                                          helperText={undefined}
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
                                          <AlertTitle>Exceeds Available Quantity</AlertTitle>
                                          You entered <strong>{currentQty.toFixed(2)} {item.unit}</strong>, but only <strong>{maxAllowedForThisRow.toFixed(2)} {item.unit}</strong> is available in this batch (after other allocations).
                                        </Alert>
                                      )}

                                      {/* ✅ Locked Batch INFO (not a blocker) */}
                                      {selectedBatch?.is_locked && currentQty > 0 && !isOverAllocated && (
                                        <Alert severity="info" sx={{ mt: 1 }} icon={<Info size={18} />}>
                                          <AlertTitle>Batch Info</AlertTitle>
                                          This batch has <strong>{selectedBatch.locked_quantity.toFixed(2)} {item.unit}</strong> locked 
                                          (pending MAO verification). However, <strong>{selectedBatch.available_quantity.toFixed(2)} {item.unit}</strong> is 
                                          available for allocation.
                                        </Alert>
                                      )}

                                      {/* Batch Info */}
                                      {row.batchId && !isOverAllocated && currentQty > 0 && (
                                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                                          <Typography variant="caption" color="text.secondary">
                                            {maxAllowedForThisRow > currentQty ? (
                                              `${(maxAllowedForThisRow - currentQty).toFixed(2)} ${item.unit} will remain in batch after this allocation`
                                            ) : (
                                              'This allocation will fully use the remaining batch quantity'
                                            )}
                                          </Typography>
                                          {selectedBatch?.reserved_quantity > 0 && (
                                            <Chip 
                                              label={`${selectedBatch.reserved_quantity.toFixed(2)} reserved`}
                                              size="small"
                                              variant="outlined"
                                              color="info"
                                            />
                                          )}
                                        </Stack>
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

      {/* ─── BULK ALLOCATION DIALOG ─── */}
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
                  {item.item_name} ({item.available.toFixed(2)} {item.unit} available)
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
                  .filter(batch => {
                    const remaining = getRemainingBatchQuantity(batch.id);
                    return remaining > 0;
                  })
                  .map(batch => {
                    const remaining = getRemainingBatchQuantity(batch.id);
                    return (
                      <MenuItem key={batch.id} value={batch.id}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
                          <Typography sx={{ flex: 1 }}>
                            {batch.batch_number} ({remaining.toFixed(2)} remaining)
                          </Typography>
                          {batch.is_locked && (
                            <Tooltip title={`${batch.locked_quantity.toFixed(2)} locked (pending verification)`}>
                              <Lock size={14} style={{ color: '#ff9800' }} />
                            </Tooltip>
                          )}
                          {batch.reserved_quantity > 0 && (
                            <Chip 
                              label={`${batch.reserved_quantity.toFixed(2)} reserved`}
                              size="small"
                              variant="outlined"
                              color="info"
                            />
                          )}
                        </Stack>
                      </MenuItem>
                    );
                  })}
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
              inputProps={{ 
                min: 0, 
                step: bulkConfig.itemId 
                  ? shouldAllowDecimals(selectedItems.find(i => i.id === bulkConfig.itemId)?.unit) ? 0.01 : 1
                  : 0.01
              }}
              error={!!validationErrors.quantity}
              helperText={
                validationErrors.quantity || 
                `This will allocate the same quantity to all ${selectedBeneficiaries.length} beneficiaries`
              }
            />

            {/* Summary Info */}
            {bulkConfig.itemId && bulkConfig.batchId && bulkConfig.quantity && (
              <Alert severity="info" icon={<Info size={18} />}>
                <AlertTitle>Allocation Summary</AlertTitle>
                <Typography variant="body2">
                  • Quantity per beneficiary: <strong>{parseFloat(bulkConfig.quantity).toFixed(2)}</strong>
                  <br />
                  • Total beneficiaries: <strong>{selectedBeneficiaries.length}</strong>
                  <br />
                  • Total quantity needed: <strong>{(parseFloat(bulkConfig.quantity) * selectedBeneficiaries.length).toFixed(2)}</strong>
                  <br />
                  {(() => {
                    const batch = Object.values(batchesByInventory)
                      .flat()
                      .find(b => b.id === bulkConfig.batchId);
                    if (batch) {
                      const totalNeeded = parseFloat(bulkConfig.quantity) * selectedBeneficiaries.length;
                      const remaining = getRemainingBatchQuantity(batch.id);
                      const afterAllocation = remaining - totalNeeded;
                      return (
                        <>
                          • Batch remaining: <strong>{remaining.toFixed(2)}</strong>
                          <br />
                          • After allocation: <strong style={{ color: afterAllocation < 0 ? 'red' : 'inherit' }}>
                            {afterAllocation.toFixed(2)}
                          </strong>
                          {batch.is_locked && (
                            <>
                              <br />
                              • Locked quantity: <strong style={{ color: '#ff9800' }}>
                                {batch.locked_quantity.toFixed(2)}
                              </strong> (pending verification)
                            </>
                          )}
                        </>
                      );
                    }
                    return null;
                  })()}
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