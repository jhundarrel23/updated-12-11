/* eslint-disable no-unused-vars */
import { useState } from 'react';
import PropTypes from 'prop-types';
import {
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
  Chip,
  Avatar,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
  Collapse
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import PersonIcon from '@mui/icons-material/Person';
import InventoryIcon from '@mui/icons-material/Inventory';

const formatDateTime = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const applyPagination = (items, page, limit) => {
  return items.slice(page * limit, page * limit + limit);
};

const PendingReturnsTable = ({ 
  returns: propReturns, 
  onView, 
  onVerify,
  searchTerm,
  loading 
}) => {
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(10);
  
  // Success message state
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const returns = propReturns || [];
  
  // Filter returns based on searchTerm
  const filteredReturns = returns.filter(item => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        (item.beneficiary?.name && item.beneficiary.name.toLowerCase().includes(searchLower)) ||
        (item.beneficiary?.rsbsa_number && item.beneficiary.rsbsa_number.toLowerCase().includes(searchLower)) ||
        (item.item_name && item.item_name.toLowerCase().includes(searchLower)) ||
        (item.program?.title && item.program.title.toLowerCase().includes(searchLower));
      if (!matchesSearch) return false;
    }
    return true;
  });

  const handlePageChange = (_, newPage) => setPage(newPage);
  const handleLimitChange = (event) => setLimit(parseInt(event.target.value, 10));

  const handleVerifyClick = (item) => {
    if (onVerify) {
      onVerify(item);
    }
  };

  const paginated = applyPagination(filteredReturns, page, limit);

  return (
    <>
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

        <Box sx={{ overflowX: 'auto' }}>
          <Table sx={{ minWidth: 900 }}>
            <TableHead>
              <TableRow sx={{ borderBottom: '2px solid', borderColor: 'grey.300' }}>
                <TableCell sx={{ py: 2, px: 2, fontWeight: 700, fontSize: '0.875rem', color: 'grey.800' }}>
                  #
                </TableCell>
                <TableCell sx={{ py: 2, px: 2, fontWeight: 700, fontSize: '0.875rem', color: 'grey.800' }}>
                  Return Date
                </TableCell>
                <TableCell sx={{ py: 2, px: 2, fontWeight: 700, fontSize: '0.875rem', color: 'grey.800' }}>
                  Beneficiary
                </TableCell>
                <TableCell sx={{ py: 2, px: 2, fontWeight: 700, fontSize: '0.875rem', color: 'grey.800' }}>
                  Item
                </TableCell>
                <TableCell sx={{ py: 2, px: 2, fontWeight: 700, fontSize: '0.875rem', color: 'grey.800' }}>
                  Quantity
                </TableCell>
                <TableCell sx={{ py: 2, px: 2, fontWeight: 700, fontSize: '0.875rem', color: 'grey.800' }}>
                  Return Details
                </TableCell>
                <TableCell align="center" sx={{ py: 2, px: 2, fontWeight: 700, fontSize: '0.875rem', color: 'grey.800' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography variant="body1" color="text.secondary">
                      Loading pending returns...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : paginated.length > 0 ? (
                paginated.map((item, index) => (
                  <TableRow 
                    key={item.item_id} 
                    sx={{ 
                      borderBottom: '1px solid',
                      borderColor: 'grey.100',
                      '&:hover': { backgroundColor: 'grey.50' }
                    }}
                  >
                    {/* # */}
                    <TableCell sx={{ py: 2, px: 2, fontSize: '0.875rem', color: 'grey.600', fontWeight: 500 }}>
                      {page * limit + index + 1}
                    </TableCell>

                    {/* Return Date */}
                    <TableCell sx={{ py: 2, px: 2 }}>
                      <Typography variant="body2" sx={{ fontSize: '0.875rem', fontWeight: 500 }}>
                        {formatDateTime(item.cancellation?.cancelled_at)}
                      </Typography>
                    </TableCell>

                    {/* Beneficiary */}
                    <TableCell sx={{ py: 2, px: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.light' }}>
                          <PersonIcon sx={{ fontSize: 18 }} />
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.875rem' }}>
                            {item.beneficiary?.name || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                            {item.beneficiary?.rsbsa_number || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', display: 'block' }}>
                            📍 {item.beneficiary?.barangay || '—'}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>

                    {/* Item */}
                    <TableCell sx={{ py: 2, px: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <InventoryIcon sx={{ fontSize: 20, color: 'primary.main' }} />
                        <Typography variant="body2" fontWeight="500" sx={{ fontSize: '0.875rem' }}>
                          {item.item_name}
                        </Typography>
                      </Box>
                    </TableCell>

                    {/* Quantity */}
                    <TableCell sx={{ py: 2, px: 2 }}>
                      <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.875rem' }}>
                        {item.quantity} {item.unit}
                      </Typography>
                    </TableCell>

                    {/* Return Details */}
                    <TableCell sx={{ py: 2, px: 2 }}>
                      <Box>
                        <Box sx={{ mb: 1 }}>
                          <Chip
                            label={item.item_status === 'damaged' ? 'Damage Inspection' : 'Cancellation'}
                            size="small"
                            color={item.item_status === 'damaged' ? 'error' : 'warning'}
                            sx={{ fontSize: '0.7rem', height: 20 }}
                          />
                        </Box>
                        <Typography variant="body2" sx={{ fontSize: '0.875rem', mb: 0.5 }}>
                          <strong>{item.item_status === 'damaged' ? 'Damage Report' : 'Reason'}:</strong> {item.cancellation?.reason || 'N/A'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', display: 'block', mb: 0.5 }}>
                          Status: {item.item_status?.replace('_', ' ').toUpperCase() || '—'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                          By: {item.cancellation?.cancelled_by || 'Unknown'}
                        </Typography>
                        {item.cancellation?.photo_url && (
                          <Box sx={{ mt: 0.5 }}>
                            <Chip 
                              icon={<PhotoCameraIcon />} 
                              label="Photo Available" 
                              size="small" 
                              color="info"
                              sx={{ fontSize: '0.7rem', height: 20 }}
                            />
                          </Box>
                        )}
                      </Box>
                    </TableCell>

                    {/* Actions */}
                    <TableCell align="center" sx={{ py: 2, px: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                        {onView && (
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              onClick={() => onView(item)}
                              sx={{
                                p: 0.75,
                                color: '#2563eb',
                                '&:hover': { backgroundColor: '#eff6ff' },
                                borderRadius: 1
                              }}
                            >
                              <VisibilityIcon sx={{ fontSize: '1.1rem' }} />
                            </IconButton>
                          </Tooltip>
                        )}
                        {onVerify && (
                          <Tooltip title="Verify Return">
                            <IconButton
                              size="small"
                              onClick={() => handleVerifyClick(item)}
                              sx={{
                                p: 0.75,
                                color: '#16a34a',
                                '&:hover': { backgroundColor: '#f0fdf4' },
                                borderRadius: 1
                              }}
                            >
                              <CheckCircleIcon sx={{ fontSize: '1.1rem' }} />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Box sx={{ textAlign: 'center' }}>
                      <InventoryIcon sx={{ fontSize: 48, color: 'grey.300', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary" gutterBottom>
                        No Pending Returns
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        All returned items have been verified.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        {/* Pagination */}
        {filteredReturns.length > limit && (
          <Box p={2}>
            <TablePagination
              component="div"
              count={filteredReturns.length}
              page={page}
              onPageChange={handlePageChange}
              rowsPerPage={limit}
              onRowsPerPageChange={handleLimitChange}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </Box>
        )}
      </Card>
    </>
  );
};

PendingReturnsTable.propTypes = {
  returns: PropTypes.array,
  onView: PropTypes.func,
  onVerify: PropTypes.func,
  searchTerm: PropTypes.string,
  loading: PropTypes.bool
};

PendingReturnsTable.defaultProps = {
  returns: [],
  searchTerm: '',
  loading: false
};

export default PendingReturnsTable;