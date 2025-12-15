/* eslint-disable no-unused-vars */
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
  IconButton,
  Tooltip,
  Typography,
  Box,
  Chip,
  useTheme,
  TableSortLabel,
  Paper,
  Stack,
  LinearProgress,
  alpha
} from '@mui/material';
import {
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  Inventory,
  BookmarkBorder,
  Visibility
} from '@mui/icons-material';
import InventoryItemModal from './InventoryItemModal';

// Updated functions to use the correct API field names
const getStockStatusColor = (onHand, reserved, available) => {
  if (onHand === 0) return 'error';
  if (available <= 10 && available > 0) return 'warning';
  return 'success';
};

const getStockStatusIcon = (onHand, reserved, available) => {
  if (onHand === 0) return <ErrorIcon fontSize="small" />;
  if (available <= 10 && available > 0) return <Warning fontSize="small" />;
  return <CheckCircle fontSize="small" />;
};

const getStockLevel = (available) => {
  if (available === 0) return 0;
  // For visual representation, we'll use a scale where 50+ available = 100%
  return Math.min((available / 50) * 100, 100);
};

const getCategoryLabel = (category) => {
  if (!category) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
        —
      </Typography>
    );
  }
  
  const categoryMap = {
    seed: 'Seed',
    seeds: 'Seed',
    fertilizer: 'Fertilizer',
    pesticides: 'Pesticide',
    pesticide: 'Pesticide',
    equipment: 'Equipment',
    fuel: 'Fuel',
    cash: 'Cash',
    other: 'Other'
  };
  
  const normalizedCategory = category.toLowerCase().trim();
  const text = categoryMap[normalizedCategory] || category;
  
  return (
    <Chip
      label={text}
      size="small"
      variant="outlined"
      sx={{ 
        fontWeight: 500,
        fontSize: '0.75rem'
      }}
    />
  );
};

const getTypeLabel = (type) => {
  if (!type) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
        —
      </Typography>
    );
  }
  
  const typeMap = {
    seed: 'Seed',
    seeds: 'Seed',
    fertilizer: 'Fertilizer',
    pesticides: 'Pesticide',
    pesticide: 'Pesticide',
    equipment: 'Equipment',
    fuel: 'Fuel',
    cash: 'Cash',
    other: 'Other'
  };
  
  const normalizedType = type.toLowerCase().trim();
  const text = typeMap[normalizedType] || type;
  
  return (
    <Chip
      label={text}
      size="small"
      variant="outlined"
      sx={{ 
        fontWeight: 500,
        fontSize: '0.75rem'
      }}
    />
  );
};

const formatCurrency = (value) => {
  if (!value || value === 0) return '—';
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

function InventoryTable({ inventories, onEdit, onDelete, onViewTransactions, onAddStock }) {
  const theme = useTheme();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState('item_name');
  const [order, setOrder] = useState('asc');
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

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

  const handleViewBatches = (item, e) => {
    e?.stopPropagation();
    setSelectedItem(item);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedItem(null);
  };

  const sortedInventories = inventories.slice().sort((a, b) => {
    let aVal = a[orderBy];
    let bVal = b[orderBy];

    if (['on_hand', 'reserved', 'available', 'total_value'].includes(orderBy)) {
      aVal = parseFloat(aVal) || 0;
      bVal = parseFloat(bVal) || 0;
    }

    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase();
      bVal = bVal.toLowerCase();
    }

    if (order === 'asc') {
      return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    } 
      return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
  });

  const paginatedInventories = sortedInventories.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (inventories.length === 0) {
    return (
      <Card elevation={1} sx={{ borderRadius: 2 }}>
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          py={8}
          px={3}
        >
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              bgcolor: 'grey.100',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 3
            }}
          >
            <Inventory sx={{ fontSize: 40, color: 'grey.400' }} />
          </Box>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No inventory items found
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ maxWidth: 400 }}>
            Start building your inventory by adding your first item. Track stock levels, monitor values, and manage your agricultural resources efficiently.
          </Typography>
        </Box>
      </Card>
    );
  }

  return (
    <Card elevation={1} sx={{ borderRadius: 2 }}>
      <TableContainer>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell 
                width={50} 
                sx={{ 
                  bgcolor: 'grey.50',
                  fontWeight: 600
                }} 
              />
              <TableCell 
                sx={{ 
                  fontWeight: 600, 
                  bgcolor: 'grey.50',
                  minWidth: 100
                }}
              >
                <TableSortLabel
                  active={orderBy === 'id'}
                  direction={orderBy === 'id' ? order : 'asc'}
                  onClick={() => handleRequestSort('id')}
                >
                  Item ID
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 200 }}>
                <TableSortLabel
                  active={orderBy === 'item_name'}
                  direction={orderBy === 'item_name' ? order : 'asc'}
                  onClick={() => handleRequestSort('item_name')}
                >
                  Item Details
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 120 }}>
                <TableSortLabel
                  active={orderBy === 'item_type'}
                  direction={orderBy === 'item_type' ? order : 'asc'}
                  onClick={() => handleRequestSort('item_type')}
                >
                  Type
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 120 }}>
                <TableSortLabel
                  active={orderBy === 'category'}
                  direction={orderBy === 'category' ? order : 'asc'}
                  onClick={() => handleRequestSort('category')}
                >
                  Category
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 160 }}>
                <TableSortLabel
                  active={orderBy === 'on_hand'}
                  direction={orderBy === 'on_hand' ? order : 'asc'}
                  onClick={() => handleRequestSort('on_hand')}
                >
                  On Hand
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 120 }}>
                <TableSortLabel
                  active={orderBy === 'reserved'}
                  direction={orderBy === 'reserved' ? order : 'asc'}
                  onClick={() => handleRequestSort('reserved')}
                >
                  Reserved
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 120 }}>
                <TableSortLabel
                  active={orderBy === 'available'}
                  direction={orderBy === 'available' ? order : 'asc'}
                  onClick={() => handleRequestSort('available')}
                >
                  Available
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 120 }}>
                Unit Price
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'grey.50', minWidth: 140 }}>
                Total Value
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedInventories.map((item) => (
              <React.Fragment key={item.id}>
                <TableRow
                  hover
                  sx={{
                    '&:hover': {
                      backgroundColor: 'action.hover'
                    },
                    cursor: 'pointer'
                  }}
                  onClick={(e) => handleViewBatches(item, e)}
                >
                  {/* Expand Icon / View Batches */}
                  <TableCell>
                    <Tooltip title="View Batches">
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={(e) => handleViewBatches(item, e)}
                      >
                        <Visibility />
                      </IconButton>
                    </Tooltip>
                  </TableCell>

                  {/* Item ID */}
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                      #{item.id}
                    </Typography>
                  </TableCell>

                  {/* Item Details */}
                  <TableCell>
                    <Stack spacing={0.5}>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>
                        {item.item_name}
                      </Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        {item.item_code && (
                          <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'primary.main', fontWeight: 500 }}>
                            Code: {item.item_code}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {item.description || 'No description'}
                        </Typography>
                      </Stack>
                    </Stack>
                  </TableCell>

                  {/* Type */}
                  <TableCell>
                    {getTypeLabel(item.item_type || item.category)}
                  </TableCell>

                  {/* Category */}
                  <TableCell>
                    {getCategoryLabel(item.category || item.item_type)}
                  </TableCell>

                  {/* On Hand */}
                  <TableCell align="right">
                    <Stack spacing={1} alignItems="flex-end">
                      <Stack direction="row" alignItems="center" spacing={1}>
                        {getStockStatusIcon(item.on_hand, item.reserved, item.available)}
                        <Typography
                          variant="body1"
                          sx={{ fontWeight: 600 }}
                          color={`${getStockStatusColor(item.on_hand, item.reserved, item.available)}.main`}
                        >
                          {formatQuantity(item.on_hand)} {item.unit_of_measure || ''}
                        </Typography>
                      </Stack>
                      <Box sx={{ width: 80 }}>
                        <LinearProgress
                          variant="determinate"
                          value={getStockLevel(item.available)}
                          color={getStockStatusColor(item.on_hand, item.reserved, item.available)}
                          sx={{ height: 4, borderRadius: 2 }}
                        />
                      </Box>
                    </Stack>
                  </TableCell>

                  {/* Reserved */}
                  <TableCell align="right">
                    <Stack spacing={0.5} alignItems="flex-end">
                      <Stack direction="row" alignItems="center" spacing={1}>
                        {item.reserved > 0 && <BookmarkBorder fontSize="small" color="warning" />}
                        <Typography
                          variant="body1"
                          sx={{ fontWeight: 600 }}
                          color={item.reserved > 0 ? 'warning.main' : 'text.secondary'}
                        >
                          {formatQuantity(item.reserved)} {item.unit_of_measure || ''}
                        </Typography>
                      </Stack>
                    </Stack>
                  </TableCell>

                  {/* Available */}
                  <TableCell align="right">
                    <Stack spacing={0.5} alignItems="flex-end">
                      <Typography
                        variant="body1"
                        sx={{ fontWeight: 600 }}
                        color={item.available > 0 ? 'success.main' : 'error.main'}
                      >
                        {formatQuantity(item.available)} {item.unit_of_measure || ''}
                      </Typography>
                    </Stack>
                  </TableCell>

                  {/* Unit Price */}
                  <TableCell align="right">
                    <Stack spacing={0.5} alignItems="flex-end">
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {item.batches && item.batches.length > 0 
                          ? formatCurrency(item.batches[0].unit_cost || 0)
                          : formatCurrency(0)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        per {item.unit_of_measure || 'unit'}
                      </Typography>
                    </Stack>
                  </TableCell>

                  {/* Total Value */}
                  <TableCell align="right">
                    <Typography variant="body1" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {formatCurrency(item.total_value || 0)}
                    </Typography>
                  </TableCell>
                </TableRow>

              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        rowsPerPageOptions={[5, 10, 25, 50]}
        component="div"
        count={inventories.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        showFirstButton
        showLastButton
        sx={{
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'grey.50'
        }}
      />

      {/* Inventory Item Modal with Batches */}
      {selectedItem && (
        <InventoryItemModal
          open={modalOpen}
          onClose={handleCloseModal}
          item={selectedItem}
          onRefresh={() => {
            // Optionally refresh the inventory list
            if (onViewTransactions) {
              // Trigger refresh if needed
            }
          }}
        />
      )}
    </Card>
  );
}

InventoryTable.propTypes = {
  inventories: PropTypes.array.isRequired,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  onViewTransactions: PropTypes.func,
  onAddStock: PropTypes.func
};

InventoryTable.defaultProps = {
  inventories: [],
  onEdit: null,
  onDelete: null,
  onViewTransactions: null,
  onAddStock: null
};

export default InventoryTable;