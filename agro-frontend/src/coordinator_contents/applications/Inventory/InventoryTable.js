/* eslint-disable react/jsx-no-undef */
/* eslint-disable no-else-return */
/* eslint-disable no-unused-vars */
import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Tooltip,
  Box,
  Card,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TablePagination,
  Typography,
  useTheme,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
  Collapse,
  Chip
} from '@mui/material';

import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import VisibilityIcon from '@mui/icons-material/Visibility';
import InventoryIcon from '@mui/icons-material/Inventory';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import BuildIcon from '@mui/icons-material/Build';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';

const resolveUrl = (pathOrUrl = '') => {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const baseUrl = process.env.REACT_APP_API_URL || window.location.origin;
  const cleaned = pathOrUrl.replace(/^\/+/, '');
  const prefixed = cleaned.startsWith('storage/') ? cleaned : `storage/${cleaned}`;
  return `${baseUrl}/${prefixed}`;
};

const getItemImageUrl = (item) => {
  if (item.photo_url) {
    return resolveUrl(item.photo_url);
  }

  if (item.image_url) {
    return resolveUrl(item.image_url);
  }

  if (Array.isArray(item.attachments) && item.attachments.length > 0) {
    const att = item.attachments[0];
    return resolveUrl(att.url || att.file_path);
  }

  if (item.primary_attachment) {
    const att = item.primary_attachment;
    return resolveUrl(att.url || att.file_path);
  }

  return null;
};

const formatStockValue = (value, unit) => {
  if (value === null || value === undefined) return '0';
  const discreteUnits = ['bag', 'sack', 'piece', 'set', 'roll', 'can', 'bottle'];
  const measurableUnits = ['kg', 'g', 'lb', 'liter', 'ml', 'meter'];
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  if (discreteUnits.includes(unit)) {
    return Math.round(num).toLocaleString();
  }
  if (measurableUnits.includes(unit)) {
    return (Math.round(num * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return (Math.round(num * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 });
};

// ✅ AVAILABLE should reflect the actual on-hand stock (without re-deducting reserved)
const getAvailableValue = (item) => {
  return getOnHandValue(item);
};

// ✅ FIXED: Get on_hand (total stock) value - parse as number
const getOnHandValue = (item) => {
  const value = item?.on_hand ?? item?.current_stock ?? item?.available_stock ?? 0;
  return Number(value) || 0;
};

const getReservedValue = (item) => {
  return item?.reserved ?? item?.reserved_stock ?? 0;
};

const formatCurrencyPeso = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  return `₱${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const getAssistanceCategoryLabel = (category) => {
  const categoryMap = {
    seeds: 'Seeds',
    fertilizer: 'Fertilizer',
    pesticide: 'Pesticide/Herbicide',
    equipment: 'Equipment',
    machinery: 'Machinery',
    tools: 'Tools',
    animal_feeds: 'Animal Feeds',
    vet_medicine: 'Veterinary Vaccines/Medicine',
    others: 'Others',
  };

  const text = categoryMap[category] || 'Unknown';

  return (
    <Box display="flex" alignItems="center" gap={1}>
      <Typography variant="body2" fontWeight="medium">
        {text}
      </Typography>
    </Box>
  );
};


const getItemTypeLabel = (itemType) => {
  const typeMap = {
    seed: 'Seed',
    fertilizer: 'Fertilizer',
    pesticide: 'Pesticide',
    equipment: 'Equipment',
    fuel: 'Fuel',
    cash: 'Cash',
    other: 'Other'
  };
  const text = typeMap[itemType] || 'Unknown';
  return (
    <Typography
      variant="body2"
      sx={{
        px: 1.5,
        py: 0.5,
        backgroundColor: 'grey.100',
        borderRadius: 1,
        fontSize: '0.75rem',
        fontWeight: 500,
        display: 'inline-block',
        color: 'text.primary'
      }}
    >
      {text}
    </Typography>
  );
};

const getStockTrackingLabel = (isTrackable) => {
  return (
    <Typography
      variant="body2"
      sx={{
        color: isTrackable ? 'success.main' : 'text.secondary',
        fontWeight: isTrackable ? 600 : 400
      }}
    >
      {isTrackable ? 'Tracked' : 'Not Tracked'}
    </Typography>
  );
};

const getUnitDisplay = (unit) => {
  const unitMap = {
    kg: 'kg',
    g: 'g',
    lb: 'lb',
    bag: 'bag',
    sack: 'sack',
    liter: 'L',
    ml: 'mL',
    can: 'can',
    bottle: 'bottle',
    piece: 'pcs',
    set: 'set',
    roll: 'roll',
    meter: 'm',
    php: 'PHP'
  };
  return unitMap[unit] || unit;
};

const getLocationInfo = (item) => {
  const primaryLocation = item?.primary_location?.location || item?.primary_location || null;
  const batchLocation = Array.isArray(item?.batches)
    ? item.batches.find((batch) => batch?.location)?.location
    : null;

  const resolvedLocation = primaryLocation?.name ? primaryLocation : batchLocation;

  return {
    name: item?.location_name || resolvedLocation?.name || null,
    type: item?.location_type || resolvedLocation?.type || null,
    address: item?.location_address || resolvedLocation?.address || null
  };
};

const applyPagination = (items, page, limit) => {
  return items.slice(page * limit, page * limit + limit);
};

const InventoryTable = ({ items: propItems, onEdit, onDelete, onView, searchTerm, categoryFilter }) => {
  const theme = useTheme();

  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(5);
  
  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  
  // Success message state
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const items = propItems || [];
  
  // Filter items based on searchTerm and categoryFilter (if not already filtered in parent)
  const filteredItems = items.filter(item => {
    const { name: locationName, type: locationType, address: locationAddress } = getLocationInfo(item);

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        (item.item_name && item.item_name.toLowerCase().includes(searchLower)) ||
        (item.item_code && item.item_code.toLowerCase().includes(searchLower)) ||
        (locationName && locationName.toLowerCase().includes(searchLower)) ||
        (locationType && locationType.toLowerCase().includes(searchLower)) ||
        (locationAddress && locationAddress.toLowerCase().includes(searchLower));
      if (!matchesSearch) return false;
    }
    if (categoryFilter && categoryFilter !== 'all' && item.category !== categoryFilter) {
      return false;
    }
    return true;
  });

  const handlePageChange = (_, newPage) => setPage(newPage);
  const handleLimitChange = (event) => setLimit(parseInt(event.target.value, 10));

  // Handle delete confirmation dialog
  const handleDeleteClick = (item) => {
    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (itemToDelete && onDelete) {
      try {
        await onDelete(itemToDelete);
        
        // Show success message
        setSuccessMessage(`Item "${itemToDelete.item_name}" has been deleted successfully.`);
        setShowSuccessMessage(true);
        
        // Auto-hide success message after 5 seconds
        setTimeout(() => {
          setShowSuccessMessage(false);
        }, 5000);
        
      } catch (error) {
        console.error('Delete failed:', error);
      }
    }
    
    // Close dialog and reset state
    setDeleteDialogOpen(false);
    setItemToDelete(null);
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setItemToDelete(null);
  };

  const paginated = applyPagination(filteredItems, page, limit);

  return (
    <>
      {/* Match sample-inventory card structure */}
      <Card 
        sx={{ 
          borderRadius: 2, 
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          border: '1px solid',
          borderColor: 'grey.200',
          p: 3
        }}
      >
        {/* Success Message */}
        <Collapse in={showSuccessMessage}>
          <Box p={2}>
            <Alert 
              severity="success" 
              onClose={() => setShowSuccessMessage(false)}
              sx={{ mb: 0 }}
            >
              {successMessage}
            </Alert>
          </Box>
        </Collapse>

        {/* ✅ UPDATED: Enhanced table with stock breakdown */}
        <Box sx={{ overflowX: 'auto' }}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow sx={{ borderBottom: '1px solid', borderColor: 'grey.200' }}>
                <TableCell sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  Code
                </TableCell>
                <TableCell sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  Location
                </TableCell>
                <TableCell sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  Item Name
                </TableCell>
                <TableCell sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  Category
                </TableCell>
                <TableCell align="right" sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  <Tooltip title="Total stock on hand (from running balance)">
                    <Box display="flex" alignItems="center" justifyContent="flex-end" gap={0.5}>
                      On Hand
                      <InfoOutlinedIcon sx={{ fontSize: '0.875rem', color: 'grey.500' }} />
                    </Box>
                  </Tooltip>
                </TableCell>
                <TableCell align="right" sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  <Tooltip title="Reserved for pending/ongoing programs">
                    <Box display="flex" alignItems="center" justifyContent="flex-end" gap={0.5}>
                      Reserved
                      <InfoOutlinedIcon sx={{ fontSize: '0.875rem', color: 'grey.500' }} />
                    </Box>
                  </Tooltip>
                </TableCell>
                <TableCell align="right" sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  <Tooltip title="Available for allocation (On Hand - Reserved)">
                    <Box display="flex" alignItems="center" justifyContent="flex-end" gap={0.5}>
                      Available
                      <InfoOutlinedIcon sx={{ fontSize: '0.875rem', color: 'grey.500' }} />
                    </Box>
                  </Tooltip>
                </TableCell>
                <TableCell align="right" sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  Value
                </TableCell>
                <TableCell align="center" sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  Status
                </TableCell>
                <TableCell align="center" sx={{ py: 1.5, px: 2, fontWeight: 600, fontSize: '0.875rem', color: 'grey.700' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginated.length > 0 ? (
                paginated.map((item) => {
                  // ✅ UPDATED: Get correct values from API response
                  const onHand = getOnHandValue(item);
                  const reserved = getReservedValue(item);
                  const available = getAvailableValue(item);
                  const { name: locationName, type: locationType } = getLocationInfo(item);
                  
                  // Status based on AVAILABLE stock (not on_hand)
                  const status = available === 0 ? 'Out of Stock' : available < 50 ? 'Low Stock' : 'In Stock';
                  const statusColor = available === 0 ? 'error' : available < 50 ? 'warning' : 'success';
                  
                  // ✅ DEBUG: Log values to console
                  return (
                    <TableRow 
                      key={item.id} 
                      sx={{ 
                        borderBottom: '1px solid',
                        borderColor: 'grey.100',
                        '&:hover': { backgroundColor: 'grey.50' }
                      }}
                    >
                      <TableCell sx={{ py: 1.5, px: 2, fontSize: '0.875rem', color: 'grey.600' }}>
                        {item.item_code || '—'}
                      </TableCell>
                      <TableCell sx={{ py: 1.5, px: 2 }}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <LocationOnOutlinedIcon sx={{ fontSize: '1rem', color: 'grey.500' }} />
                          <Box>
                            <Typography variant="body2" fontWeight="medium" sx={{ fontSize: '0.875rem', color: 'grey.800' }}>
                              {locationName || '—'}
                            </Typography>
                            {locationType && (
                              <Typography
                                variant="caption"
                                sx={{ fontSize: '0.7rem', color: 'grey.500', textTransform: 'capitalize' }}
                              >
                                {locationType.replace('_', ' ')}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ py: 1.5, px: 2 }}>
                        <Box>
                          <Typography variant="body2" fontWeight="medium" sx={{ fontSize: '0.875rem' }}>
                            {item.item_name}
                          </Typography>
                          {/* ✅ DEBUG INFO: Show last stock movement */}
                          {item.last_stock_date && (
                            <Typography variant="caption" sx={{ fontSize: '0.7rem', color: 'grey.500' }}>
                              Last: {item.last_movement_type} on {new Date(item.last_stock_date).toLocaleDateString()}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ py: 1.5, px: 2, fontSize: '0.875rem', color: 'grey.600', textTransform: 'capitalize' }}>
                        {item.category || '—'}
                      </TableCell>
                      
                      {/* ✅ ON HAND (Total Stock) */}
                      <TableCell align="right" sx={{ py: 1.5, px: 2, fontSize: '0.875rem', color: 'grey.900', fontWeight: 600 }}>
                        {formatStockValue(onHand, item.unit_of_measure)} {getUnitDisplay(item.unit_of_measure)}
                      </TableCell>
                      
                      {/* ✅ RESERVED */}
                      <TableCell align="right" sx={{ py: 1.5, px: 2, fontSize: '0.875rem', color: 'warning.main' }}>
                        {reserved > 0 ? (
                          <Chip 
                            label={`${formatStockValue(reserved, item.unit_of_measure)} ${getUnitDisplay(item.unit_of_measure)}`}
                            size="small"
                            sx={{ 
                              height: '20px',
                              fontSize: '0.75rem',
                              backgroundColor: '#fef3c7',
                              color: '#92400e',
                              fontWeight: 500
                            }}
                          />
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            —
                          </Typography>
                        )}
                      </TableCell>
                      
                      {/* ✅ AVAILABLE (On Hand - Reserved) */}
                      <TableCell align="right" sx={{ py: 1.5, px: 2, fontSize: '0.875rem' }}>
                        <Typography 
                          variant="body2" 
                          fontWeight="bold"
                          sx={{
                            color: available === 0 ? 'error.main' : available < 50 ? 'warning.main' : 'success.main'
                          }}
                        >
                          {formatStockValue(available, item.unit_of_measure)} {getUnitDisplay(item.unit_of_measure)}
                        </Typography>
                      </TableCell>
                      
                      <TableCell align="right" sx={{ py: 1.5, px: 2, fontSize: '0.875rem', color: 'grey.900' }}>
                        {formatCurrencyPeso(item.total_value)}
                      </TableCell>
                      <TableCell align="center" sx={{ py: 1.5, px: 2 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            px: 1.5,
                            py: 0.5,
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 500,
                            display: 'inline-block',
                            ...(statusColor === 'success' && {
                              backgroundColor: '#d1fae5',
                              color: '#065f46'
                            }),
                            ...(statusColor === 'warning' && {
                              backgroundColor: '#fef3c7',
                              color: '#92400e'
                            }),
                            ...(statusColor === 'error' && {
                              backgroundColor: '#fee2e2',
                              color: '#991b1b'
                            })
                          }}
                        >
                          {status}
                        </Typography>
                      </TableCell>
                      <TableCell align="center" sx={{ py: 1.5, px: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                          {onView && (
                            <IconButton
                              size="small"
                              onClick={() => onView(item)}
                              sx={{
                                p: 0.5,
                                color: '#2563eb',
                                '&:hover': { backgroundColor: '#eff6ff' },
                                borderRadius: 1
                              }}
                              title="View Complete Overview"
                            >
                              <VisibilityIcon sx={{ fontSize: '1rem' }} />
                            </IconButton>
                          )}
                          {onEdit && (
                            <IconButton
                              size="small"
                              onClick={() => onEdit(item)}
                              sx={{
                                p: 0.5,
                                color: 'grey.600',
                                '&:hover': { backgroundColor: 'grey.100' },
                                borderRadius: 1
                              }}
                              title="Edit Item"
                            >
                              <EditTwoToneIcon sx={{ fontSize: '1rem' }} />
                            </IconButton>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                    <Typography variant="body1" color="text.secondary" gutterBottom>
                      No inventory items found
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        {/* Pagination - Match sample pattern if needed */}
        {filteredItems.length > limit && (
          <Box p={2}>
            <TablePagination
              component="div"
              count={filteredItems.length}
              page={page}
              onPageChange={handlePageChange}
              rowsPerPage={limit}
              onRowsPerPageChange={handleLimitChange}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </Box>
        )}
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Typography variant="h6" component="span">
            Delete Item
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Are you sure you want to delete this inventory item?
          </Typography>
          {itemToDelete && (
            <Box 
              sx={{ 
                p: 2, 
                backgroundColor: 'grey.50', 
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'grey.200'
              }}
            >
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                {itemToDelete.item_name}
              </Typography>
              {itemToDelete.description && (
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {itemToDelete.description}
                </Typography>
              )}
              <Typography variant="body2" color="text.secondary">
                Category: {itemToDelete.category} • Type: {itemToDelete.item_type}
              </Typography>
            </Box>
          )}
          <Typography variant="body2" color="error" sx={{ mt: 2 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 1 }}>
          <Button 
            onClick={handleDeleteCancel}
            variant="outlined"
            color="inherit"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteConfirm}
            variant="contained"
            color="error"
            autoFocus
          >
            Delete Item
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

InventoryTable.propTypes = {
  items: PropTypes.array,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  onView: PropTypes.func,
  searchTerm: PropTypes.string,
  categoryFilter: PropTypes.string
};

InventoryTable.defaultProps = {
  items: [],
  searchTerm: '',
  categoryFilter: 'all'
};

export default InventoryTable;