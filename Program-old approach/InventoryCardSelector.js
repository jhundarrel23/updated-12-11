/* eslint-disable no-unused-vars */
// InventoryCardSelector.jsx - Direct selection pattern
import React, { useState, useMemo, useEffect } from 'react';
import axiosInstance from '../../../api/axiosInstance';
import {
  Box,
  Card,
  CardContent,
  Grid,
  Typography,
  TextField,
  Chip,
  InputAdornment,
  LinearProgress,
  CircularProgress,
  Stack,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  Alert,
  Button,
  Checkbox,
  Paper
} from '@mui/material';
import {
  Search as SearchIcon,
  Inventory as InventoryIcon,
  CheckCircle as CheckCircleIcon,
  LocalAtm as CashIcon,
  LocalShipping as AidIcon,
  LocalGasStation as GasIcon,
  CardGiftcard as VoucherIcon,
  Build as ServiceIcon,
  Close as CloseIcon,
  ExpandMore as ExpandMoreIcon,
  Inventory2 as Inventory2Icon,
  Done as DoneIcon
} from '@mui/icons-material';

const theme = {
  primary: '#2d5016',
  secondary: '#4a7c59',
  success: '#2e7d32',
  warning: '#ed6c02',
  error: '#d32f2f',
  info: '#4a7c59',
  background: '#f8fdf9',
  surface: '#ffffff',
  surfaceVariant: '#e8f5e8',
  outline: '#4a7c59',
  primaryLight: '#e8f5e8',
  successLight: '#e8f5e8',
  warningLight: '#fff3e0',
  errorLight: '#ffebee'
};

const mapAssistanceCategory = (category) => {
  if (!category) return 'aid';
  const categoryMap = {
    'physical': 'aid',
    'monetary': 'cash',
    'aid': 'aid',
    'cash': 'cash',
    'gasoline': 'gasoline',
    'voucher': 'voucher',
    'service': 'service'
  };
  return categoryMap[category.toLowerCase()] || 'aid';
};

const assistanceIcons = {
  aid: AidIcon,
  cash: CashIcon,
  gasoline: GasIcon,
  voucher: VoucherIcon,
  service: ServiceIcon
};

const assistanceColors = {
  aid: theme.primary,
  cash: theme.success,
  gasoline: theme.warning,
  voucher: theme.secondary,
  service: theme.info
};

const formatQuantity = (value, decimals = 2) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0';
  const factor = 10 ** decimals;
  const rounded = Math.round(num * factor) / factor;
  return rounded.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals
  });
};

const getStockStatus = (available, total) => {
  if (total === 0) return { color: 'default', label: 'N/A', severity: 'default' };
  const percentage = (available / total) * 100;
  if (available <= 0) return { color: 'error', label: 'Out of Stock', severity: 'error' };
  if (percentage < 10) return { color: 'error', label: 'Critical', severity: 'error' };
  if (percentage < 30) return { color: 'warning', label: 'Low Stock', severity: 'warning' };
  return { color: 'success', label: 'In Stock', severity: 'success' };
};

const InventoryCardSelector = ({
  inventoryOptions,
  selectedItems = [],
  onSelectItem,
  onRemoveItem,
  onEditItem,
  loading,
  disabled
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [currentlySelecting, setCurrentlySelecting] = useState(null);
  const [batches, setBatches] = useState([]);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [selectedBatchIds, setSelectedBatchIds] = useState([]);
  const [batchesExpanded, setBatchesExpanded] = useState(true);

  // Fetch batches when item is being selected
  useEffect(() => {
    if (currentlySelecting?.id) {
      setBatchesLoading(true);
      setSelectedBatchIds([]);
      axiosInstance.get(`/api/inventory/batches`, {
        params: {
          inventory_id: currentlySelecting.id,
          is_expired: 'false'
        }
      })
        .then(response => {
          const batchesData = response.data?.data || response.data?.data?.data || response.data || [];
          const availableBatches = Array.isArray(batchesData) 
            ? batchesData.filter(batch => batch.current_balance > 0)
            : [];
          setBatches(availableBatches);
          
          // Check if item is already selected and restore batch selection
          const existingItem = selectedItems.find(item => item.inventory_id === currentlySelecting.id);
          if (existingItem?.inventory_batch_ids) {
            setSelectedBatchIds(existingItem.inventory_batch_ids);
          }
        })
        .catch(error => {
          console.error('Error fetching batches:', error);
          setBatches([]);
        })
        .finally(() => {
          setBatchesLoading(false);
        });
    } else {
      setBatches([]);
      setSelectedBatchIds([]);
    }
  }, [currentlySelecting?.id, selectedItems]);

  const filteredItems = useMemo(() => {
    let items = inventoryOptions || [];

    if (filterType !== 'all') {
      items = items.filter(item => {
        const mappedCategory = mapAssistanceCategory(item.assistance_category);
        return mappedCategory === filterType;
      });
    }

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      items = items.filter(item =>
        item.item_name?.toLowerCase().includes(search) ||
        item.unit?.toLowerCase().includes(search) ||
        (item.assistance_category || '').toLowerCase().includes(search)
      );
    }

    return items;
  }, [inventoryOptions, searchTerm, filterType]);

  // Quick add item (with all batches by default)
  const handleQuickAdd = (item) => {
    if (disabled || !onSelectItem) return;
    
    // Check if already selected
    const isSelected = selectedItems.some(selected => selected.inventory_id === item.id);
    
    if (isSelected) {
      // If already selected, open batch editor
      handleEditBatches(item);
    } else {
      // Quick add - add item immediately with all batches (empty array = all batches)
      onSelectItem(item, []);
    }
  };

  // Expose edit function via useEffect callback
  useEffect(() => {
    if (onEditItem && typeof onEditItem === 'function') {
      onEditItem((inventoryId) => {
        const item = inventoryOptions.find(opt => opt.id === inventoryId);
        if (item) {
          handleEditBatches(item);
        }
      });
    }
  }, [inventoryOptions, onEditItem]);

  // Open batch selection editor for an item
  const handleEditBatches = (item, e) => {
    if (e) {
      e.stopPropagation();
    }
    if (disabled) return;
    setCurrentlySelecting(item);
    setBatchesExpanded(true);
  };

  const handleConfirmSelection = () => {
    if (!currentlySelecting || !onSelectItem) return;
    onSelectItem(currentlySelecting, selectedBatchIds);
    setCurrentlySelecting(null);
    setSelectedBatchIds([]);
  };

  const handleCancelSelection = () => {
    setCurrentlySelecting(null);
    setSelectedBatchIds([]);
  };

  const handleRemoveItem = (inventoryId) => {
    if (onRemoveItem) {
      onRemoveItem(inventoryId);
    }
    if (currentlySelecting?.id === inventoryId) {
      setCurrentlySelecting(null);
    }
  };

  const handleToggleBatch = (batchId) => {
    setSelectedBatchIds(prev => 
      prev.includes(batchId)
        ? prev.filter(id => id !== batchId)
        : [...prev, batchId]
    );
  };

  const handleSelectAllBatches = () => {
    const allBatchIds = batches.map(b => b.id);
    setSelectedBatchIds(selectedBatchIds.length === batches.length ? [] : allBatchIds);
  };

  const isItemSelected = (itemId) => {
    return selectedItems.some(item => item.inventory_id === itemId);
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress size={40} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Loading inventory items...
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Search and Filter Bar */}
      <Paper 
        elevation={0}
        sx={{ 
          p: 2, 
          mb: 3, 
          bgcolor: 'background.default',
          border: `1px solid ${theme.outline}20`,
          borderRadius: 2
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <TextField
            fullWidth
            size="small"
            placeholder="Search inventory items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: searchTerm && (
                <InputAdornment position="end">
                  <IconButton 
                    size="small" 
                    onClick={() => setSearchTerm('')}
                    edge="end"
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              )
            }}
            sx={{ 
              '& .MuiOutlinedInput-root': { 
                borderRadius: 2,
                bgcolor: 'background.paper'
              } 
            }}
          />
          <Stack direction="row" spacing={1}>
            <Chip
              label="All"
              onClick={() => setFilterType('all')}
              color={filterType === 'all' ? 'primary' : 'default'}
              variant={filterType === 'all' ? 'filled' : 'outlined'}
              size="small"
              sx={{ borderRadius: 2 }}
            />
            <Chip
              icon={<AidIcon sx={{ fontSize: 16 }} />}
              label="Aid"
              onClick={() => setFilterType('aid')}
              color={filterType === 'aid' ? 'primary' : 'default'}
              variant={filterType === 'aid' ? 'filled' : 'outlined'}
              size="small"
              sx={{ borderRadius: 2 }}
            />
            <Chip
              icon={<CashIcon sx={{ fontSize: 16 }} />}
              label="Cash"
              onClick={() => setFilterType('cash')}
              color={filterType === 'cash' ? 'primary' : 'default'}
              variant={filterType === 'cash' ? 'filled' : 'outlined'}
              size="small"
              sx={{ borderRadius: 2 }}
            />
            <Chip
              icon={<GasIcon sx={{ fontSize: 16 }} />}
              label="Fuel"
              onClick={() => setFilterType('gasoline')}
              color={filterType === 'gasoline' ? 'primary' : 'default'}
              variant={filterType === 'gasoline' ? 'filled' : 'outlined'}
              size="small"
              sx={{ borderRadius: 2 }}
            />
          </Stack>
        </Stack>
      </Paper>

      {/* Two Column Layout: Selection Panel | Available Items */}
      <Grid container spacing={3}>
        {/* Left Column: Item Selection & Batch Selection */}
        {currentlySelecting && (
          <Grid item xs={12} md={4}>
            <Card 
              elevation={4}
              sx={{ 
                position: 'sticky',
                top: 20,
                borderRadius: 3,
                border: `2px solid ${theme.primary}`,
                bgcolor: 'background.paper'
              }}
            >
              <CardContent sx={{ p: 3 }}>
                {/* Item Header */}
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Box flex={1}>
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <Inventory2Icon sx={{ color: theme.primary, fontSize: 20 }} />
                      <Typography variant="h6" fontWeight={700} color={theme.primary}>
                        Select Item
                      </Typography>
                    </Box>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 0.5 }}>
                      {currentlySelecting.item_name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatQuantity(currentlySelecting.available_stock || 0)} {currentlySelecting.unit} available
                    </Typography>
                  </Box>
                  <IconButton 
                    size="small" 
                    onClick={handleCancelSelection}
                    sx={{ 
                      color: 'text.secondary',
                      '&:hover': { bgcolor: 'error.light', color: 'error.main' }
                    }}
                  >
                    <CloseIcon />
                  </IconButton>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Batch Selection */}
                {batchesLoading ? (
                  <Box sx={{ py: 3, textAlign: 'center' }}>
                    <LinearProgress sx={{ mb: 2 }} />
                    <Typography variant="caption" color="text.secondary">
                      Loading batches...
                    </Typography>
                  </Box>
                ) : batches.length > 0 ? (
                  <Accordion 
                    expanded={batchesExpanded}
                    onChange={(e, isExpanded) => setBatchesExpanded(isExpanded)}
                    defaultExpanded
                    sx={{ 
                      boxShadow: 'none',
                      '&:before': { display: 'none' },
                      border: `1px solid ${theme.outline}20`,
                      borderRadius: 2
                    }}
                  >
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Box display="flex" alignItems="center" gap={1} width="100%">
                        <Inventory2Icon sx={{ fontSize: 20, color: theme.primary }} />
                        <Typography variant="subtitle2" fontWeight={600}>
                          Batch Selection (Optional)
                        </Typography>
                        {selectedBatchIds.length > 0 && (
                          <Chip 
                            label={`${selectedBatchIds.length} selected`}
                            size="small"
                            color="primary"
                            sx={{ ml: 'auto', height: 22 }}
                          />
                        )}
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails sx={{ pt: 2 }}>
                      <Stack spacing={2}>
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" color="text.secondary">
                            {selectedBatchIds.length === 0 
                              ? 'No batches selected - will use available stock'
                              : selectedBatchIds.length === batches.length
                              ? 'All batches selected'
                              : `${selectedBatchIds.length} of ${batches.length} batches selected`}
                          </Typography>
                          {batches.length > 1 && (
                            <Button
                              size="small"
                              onClick={handleSelectAllBatches}
                              sx={{ minWidth: 'auto', px: 1.5 }}
                            >
                              {selectedBatchIds.length === batches.length ? 'Clear All' : 'Select All'}
                            </Button>
                          )}
                        </Box>

                        <Stack spacing={1.5}>
                          {batches.map((batch) => {
                            const isSelected = selectedBatchIds.includes(batch.id);
                            const IconComponent = assistanceIcons[mapAssistanceCategory(currentlySelecting.assistance_category)] || InventoryIcon;
                            
                            return (
                              <Paper
                                key={batch.id}
                                elevation={0}
                                onClick={() => handleToggleBatch(batch.id)}
                                sx={{
                                  p: 2,
                                  cursor: 'pointer',
                                  border: `2px solid ${isSelected ? theme.primary : theme.outline}40`,
                                  borderRadius: 2,
                                  bgcolor: isSelected ? theme.primaryLight : 'background.default',
                                  transition: 'all 0.2s',
                                  '&:hover': {
                                    borderColor: theme.primary,
                                    transform: 'translateY(-2px)',
                                    boxShadow: 2
                                  }
                                }}
                              >
                                <Box display="flex" alignItems="flex-start" gap={2}>
                                  <Checkbox
                                    checked={isSelected}
                                    onChange={() => handleToggleBatch(batch.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    size="small"
                                    sx={{ mt: -1, ml: -1 }}
                                  />
                                  <Box flex={1}>
                                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                                      <IconComponent sx={{ fontSize: 18, color: theme.primary }} />
                                      <Typography variant="subtitle2" fontWeight={600}>
                                        Batch #{batch.batch_number}
                                      </Typography>
                                    </Box>
                                    <Stack direction="row" spacing={2} flexWrap="wrap">
                                      <Typography variant="caption" color="text.secondary">
                                        <strong>Available:</strong> {formatQuantity(batch.current_balance)} {currentlySelecting.unit}
                                      </Typography>
                                      {batch.expiry_date && (
                                        <Typography variant="caption" color="warning.main">
                                          <strong>Expires:</strong> {new Date(batch.expiry_date).toLocaleDateString('en-US', { 
                                            month: 'short', 
                                            day: 'numeric',
                                            year: 'numeric'
                                          })}
                                        </Typography>
                                      )}
                                      {batch.location?.name && (
                                        <Typography variant="caption" color="text.secondary">
                                          <strong>Location:</strong> {batch.location.name}
                                        </Typography>
                                      )}
                                    </Stack>
                                  </Box>
                                </Box>
                              </Paper>
                            );
                          })}
                        </Stack>
                      </Stack>
                    </AccordionDetails>
                  </Accordion>
                ) : (
                  <Alert severity="info" sx={{ borderRadius: 2 }}>
                    <Typography variant="caption">
                      No batches available. Items will be distributed from available stock.
                    </Typography>
                  </Alert>
                )}

                {/* Confirm Button */}
                <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${theme.outline}30` }}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<DoneIcon />}
                    onClick={handleConfirmSelection}
                    disabled={disabled}
                    sx={{
                      borderRadius: 2,
                      py: 1.5,
                      bgcolor: theme.primary,
                      fontWeight: 600,
                      '&:hover': { bgcolor: theme.primary + 'dd' }
                    }}
                  >
                    {isItemSelected(currentlySelecting.id) ? 'Update Selection' : 'Add to Program'}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Right Column: Available Items Grid */}
        <Grid item xs={12} md={currentlySelecting ? 8 : 12}>
          {filteredItems.length === 0 ? (
            <Paper 
              elevation={0}
              sx={{ 
                p: 4, 
                textAlign: 'center',
                bgcolor: 'background.default',
                borderRadius: 3
              }}
            >
              <InventoryIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2, opacity: 0.5 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {searchTerm || filterType !== 'all'
                  ? 'No items match your search'
                  : 'No inventory items available'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {searchTerm || filterType !== 'all'
                  ? 'Try adjusting your search or filter criteria'
                  : 'Add items to your inventory first'}
              </Typography>
            </Paper>
          ) : (
            <Grid container spacing={2}>
              {filteredItems.map((item) => {
                const isSelected = isItemSelected(item.id);
                const isCurrentlySelecting = currentlySelecting?.id === item.id;
                const mappedCategory = mapAssistanceCategory(item.assistance_category);
                const assistanceColor = assistanceColors[mappedCategory] || theme.info;
                const IconComponent = assistanceIcons[mappedCategory] || InventoryIcon;
                const stockStatus = getStockStatus(item.available_stock || 0, item.on_hand || 0);
                const percentAvailable = (item.on_hand || 0) > 0 
                  ? ((item.available_stock || 0) / (item.on_hand || 0)) * 100 
                  : 0;

                return (
                  <Grid item xs={12} sm={6} lg={4} key={item.id}>
                    <Card
                      elevation={isCurrentlySelecting ? 4 : isSelected ? 2 : 1}
                      onClick={() => handleQuickAdd(item)}
                      onKeyDown={(e) => {
                        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                          e.preventDefault();
                          handleQuickAdd(item);
                        }
                      }}
                      role="button"
                      tabIndex={disabled ? -1 : 0}
                      aria-label={`Select ${item.item_name}. ${item.available_stock} ${item.unit} available. ${stockStatus.label}`}
                      aria-pressed={isSelected || isCurrentlySelecting}
                      sx={{
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        borderRadius: 3,
                        border: isCurrentlySelecting
                          ? `2px solid ${theme.primary}`
                          : isSelected
                          ? `2px solid ${theme.success}`
                          : `1px solid ${theme.outline}30`,
                        bgcolor: isCurrentlySelecting 
                          ? theme.primaryLight 
                          : isSelected 
                          ? `${theme.success}08`
                          : 'background.paper',
                        transition: 'all 0.2s ease',
                        opacity: disabled ? 0.6 : 1,
                        position: 'relative',
                        height: '100%',
                        '&:hover': disabled ? {} : {
                          boxShadow: 4,
                          transform: 'translateY(-4px)',
                          borderColor: theme.primary,
                        },
                        '&:focus-visible': {
                          outline: `2px solid ${theme.primary}`,
                          outlineOffset: 2
                        },
                        pointerEvents: disabled ? 'none' : 'auto'
                      }}
                    >
                      {(isSelected || isCurrentlySelecting) && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 12,
                            right: 12,
                            bgcolor: isCurrentlySelecting ? theme.primary : theme.success,
                            color: 'white',
                            borderRadius: '50%',
                            width: 28,
                            height: 28,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 1,
                            boxShadow: 2
                          }}
                        >
                          <CheckCircleIcon sx={{ fontSize: 18 }} />
                        </Box>
                      )}

                      <CardContent 
                        sx={{ 
                          p: 2.5,
                          cursor: 'pointer',
                          pointerEvents: 'auto'
                        }}
                      >
                        {/* Header */}
                        <Box display="flex" alignItems="flex-start" gap={1.5} mb={2}>
                          <Box
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: 2,
                              bgcolor: `${assistanceColor}15`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: assistanceColor,
                              flexShrink: 0
                            }}
                          >
                            <IconComponent sx={{ fontSize: 24 }} />
                          </Box>
                          <Box flex={1} sx={{ pr: (isSelected || isCurrentlySelecting) ? 3 : 0 }}>
                            <Typography 
                              variant="subtitle1" 
                              fontWeight={700}
                              sx={{ 
                                mb: 0.5,
                                color: isCurrentlySelecting ? theme.primary : 'text.primary'
                              }}
                            >
                              {item.item_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Unit: {item.unit}
                            </Typography>
                          </Box>
                        </Box>

                        {/* Stock Status */}
                        <Box mb={2}>
                          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                            <Typography variant="caption" color="text.secondary">
                              Stock Status
                            </Typography>
                            <Chip
                              label={stockStatus.label}
                              color={stockStatus.color}
                              size="small"
                              sx={{ height: 20, fontSize: '0.7rem' }}
                            />
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={Math.min(percentAvailable, 100)}
                            color={stockStatus.color}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              bgcolor: `${theme.outline}30`,
                              mb: 1.5
                            }}
                          />
                          <Grid container spacing={1}>
                            <Grid item xs={4}>
                              <Typography variant="caption" color="text.secondary" display="block">
                                On Hand
                              </Typography>
                              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.813rem' }}>
                                {formatQuantity(item.on_hand || 0)}
                              </Typography>
                            </Grid>
                            <Grid item xs={4}>
                              <Typography variant="caption" color="text.secondary" display="block">
                                Reserved
                              </Typography>
                              <Typography variant="body2" fontWeight={600} color={theme.warning} sx={{ fontSize: '0.813rem' }}>
                                {formatQuantity(item.reserved || 0)}
                              </Typography>
                            </Grid>
                            <Grid item xs={4}>
                              <Typography variant="caption" color="text.secondary" display="block">
                                Available
                              </Typography>
                              <Typography 
                                variant="body2" 
                                fontWeight={600}
                                color={(item.available_stock || 0) > 0 ? theme.success : theme.error}
                                sx={{ fontSize: '0.813rem' }}
                              >
                                {formatQuantity(item.available_stock || 0)}
                              </Typography>
                            </Grid>
                          </Grid>
                        </Box>

                        {/* Category Badge */}
                        <Chip
                          label={mappedCategory}
                          size="small"
                          sx={{
                            bgcolor: `${assistanceColor}15`,
                            color: assistanceColor,
                            fontWeight: 600,
                            fontSize: '0.7rem',
                            height: 22,
                            textTransform: 'capitalize'
                          }}
                        />
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </Grid>
      </Grid>

      {/* Results Summary */}
      {filteredItems.length > 0 && (
        <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${theme.outline}30` }}>
          <Typography variant="caption" color="text.secondary">
            Showing {filteredItems.length} of {inventoryOptions.length} items
            {selectedItems.length > 0 && ` • ${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''} selected`}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default InventoryCardSelector;
