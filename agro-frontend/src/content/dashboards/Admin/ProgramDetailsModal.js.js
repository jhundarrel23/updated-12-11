/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Divider,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Collapse,
  Grid,
  TextField,
  InputAdornment,
  CircularProgress
} from '@mui/material';
import {
  X,
  User,
  Package,
  CheckCircle,
  Clock,
  AlertTriangle,
  MapPin,
  ChevronDown,
  ChevronRight,
  Search
} from 'lucide-react';
import { format } from 'date-fns';

const ProgramDetailsModal = ({ open, onClose, program, loading }) => {
  const [expandedBeneficiary, setExpandedBeneficiary] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  if (!program) return null;

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'MMM dd, yyyy hh:mm a');
    } catch {
      return dateString;
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      distributed: 'success',
      pending: 'warning',
      unclaimed: 'error',
      cancelled: 'default'
    };
    return colors[status] || 'default';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'distributed': return <CheckCircle size={14} />;
      case 'pending': return <Clock size={14} />;
      case 'unclaimed': return <AlertTriangle size={14} />;
      default: return <Clock size={14} />;
    }
  };

  // Filter beneficiaries
  const filteredBeneficiaries = program.beneficiaries?.filter(beneficiary => {
    const matchesSearch = beneficiary.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         beneficiary.rsbsa_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         beneficiary.barangay?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (statusFilter === 'all') return matchesSearch;
    
    const hasStatus = beneficiary.items?.some(item => item.status === statusFilter);
    return matchesSearch && hasStatus;
  }) || [];

  const toggleBeneficiary = (beneficiaryId) => {
    setExpandedBeneficiary(expandedBeneficiary === beneficiaryId ? null : beneficiaryId);
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="lg" 
      fullWidth
      PaperProps={{ 
        sx: { 
          height: '90vh',
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
        } 
      }}
    >
      {/* Header */}
      <DialogTitle sx={{ pb: 2 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h5" fontWeight={700}>
              {program.title}
            </Typography>
          </Box>
          <IconButton 
            onClick={onClose} 
            size="small"
            sx={{ 
              bgcolor: 'grey.100',
              '&:hover': { bgcolor: 'grey.200' }
            }}
          >
            <X size={20} />
          </IconButton>
        </Box>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ p: 3, bgcolor: 'grey.50' }}>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Search and Filter */}
            <Paper elevation={0} sx={{ p: 2, mb: 2, borderRadius: 2 }}>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  size="small"
                  placeholder="Search by name, RSBSA, or barangay..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search size={18} />
                      </InputAdornment>
                    )
                  }}
                  sx={{ 
                    flex: 1, 
                    minWidth: 300,
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'white'
                    }
                  }}
                />
                <TextField
                  select
                  size="small"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  SelectProps={{ native: true }}
                  sx={{ 
                    minWidth: 180,
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'white'
                    }
                  }}
                >
                  <option value="all">All Status</option>
                  <option value="distributed">✓ Distributed</option>
                  <option value="pending">⏱ Pending</option>
                  <option value="unclaimed">⚠ Unclaimed</option>
                </TextField>
              </Box>
              <Box mt={1.5}>
                <Typography variant="caption" color="text.secondary">
                  Showing {filteredBeneficiaries.length} of {program.beneficiaries?.length || 0} beneficiaries
                </Typography>
              </Box>
            </Paper>

            {/* Beneficiaries Table - Single View */}
            <TableContainer 
              component={Paper} 
              elevation={0}
              sx={{ 
                maxHeight: 'calc(90vh - 500px)',
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'grey.200'
              }}
            >
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell 
                      width={50} 
                      sx={{ 
                        bgcolor: 'grey.100', 
                        fontWeight: 600,
                        borderBottom: '2px solid',
                        borderColor: 'grey.300'
                      }} 
                    />
                    <TableCell sx={{ bgcolor: 'grey.100', fontWeight: 600, borderBottom: '2px solid', borderColor: 'grey.300' }}>
                      Beneficiary
                    </TableCell>
                    <TableCell sx={{ bgcolor: 'grey.100', fontWeight: 600, borderBottom: '2px solid', borderColor: 'grey.300' }}>
                      RSBSA Number
                    </TableCell>
                    <TableCell sx={{ bgcolor: 'grey.100', fontWeight: 600, borderBottom: '2px solid', borderColor: 'grey.300' }}>
                      Barangay
                    </TableCell>
                    <TableCell align="center" sx={{ bgcolor: 'grey.100', fontWeight: 600, borderBottom: '2px solid', borderColor: 'grey.300' }}>
                      Progress
                    </TableCell>
                    <TableCell align="center" sx={{ bgcolor: 'grey.100', fontWeight: 600, borderBottom: '2px solid', borderColor: 'grey.300' }}>
                      Status
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredBeneficiaries.map((beneficiary) => {
                    const itemsCount = beneficiary.items_count || 0;
                    const distributedCount = beneficiary.distributed_items || 0;
                    const pendingCount = beneficiary.pending_items || 0;
                    const unclaimedCount = beneficiary.unclaimed_items || 0;
                    const isExpanded = expandedBeneficiary === beneficiary.id;

                    return (
                      <React.Fragment key={beneficiary.id}>
                        {/* Main Row */}
                        <TableRow 
                          hover 
                          onClick={() => toggleBeneficiary(beneficiary.id)}
                          sx={{ 
                            cursor: 'pointer',
                            bgcolor: isExpanded ? 'primary.50' : 'white',
                            '&:hover': {
                              bgcolor: isExpanded ? 'primary.100' : 'grey.50'
                            },
                            transition: 'all 0.2s'
                          }}
                        >
                          <TableCell>
                            <IconButton 
                              size="small"
                              sx={{
                                transition: 'transform 0.2s',
                                transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'
                              }}
                            >
                              <ChevronDown size={18} />
                            </IconButton>
                          </TableCell>
                          <TableCell>
                            <Box display="flex" alignItems="center" gap={1.5}>
                              <Avatar 
                                sx={{ 
                                  width: 36, 
                                  height: 36, 
                                  bgcolor: 'primary.main',
                                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                                }}
                              >
                                <User size={18} />
                              </Avatar>
                              <Typography variant="body2" fontWeight={600}>
                                {beneficiary.name || 'Unknown'}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontFamily="monospace" color="text.secondary">
                              {beneficiary.rsbsa_number || 'N/A'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Box display="flex" alignItems="center" gap={0.5}>
                              <MapPin size={14} color="#666" />
                              <Typography variant="body2">
                                {beneficiary.barangay || 'N/A'}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell align="center">
                            <Box display="flex" alignItems="center" justifyContent="center" gap={1}>
                              <Typography variant="body2" fontWeight={700} color="primary.main">
                                {distributedCount}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                / {itemsCount}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell align="center">
                            <Box display="flex" gap={0.5} justifyContent="center">
                              {distributedCount > 0 && (
                                <Chip 
                                  label={`${distributedCount} ✓`} 
                                  color="success" 
                                  size="small" 
                                  sx={{ fontWeight: 600 }}
                                />
                              )}
                              {pendingCount > 0 && (
                                <Chip 
                                  label={`${pendingCount} ⏱`} 
                                  color="warning" 
                                  size="small"
                                  sx={{ fontWeight: 600 }}
                                />
                              )}
                              {unclaimedCount > 0 && (
                                <Chip 
                                  label={`${unclaimedCount} ⚠`} 
                                  color="error" 
                                  size="small"
                                  sx={{ fontWeight: 600 }}
                                />
                              )}
                            </Box>
                          </TableCell>
                        </TableRow>

                        {/* Expandable Row - Individual Items */}
                        <TableRow>
                          <TableCell 
                            colSpan={6} 
                            sx={{ 
                              p: 0, 
                              borderBottom: isExpanded ? '1px solid' : 'none',
                              borderColor: 'grey.200'
                            }}
                          >
                            <Collapse in={isExpanded} timeout="auto">
                              <Box sx={{ p: 3, bgcolor: 'grey.50' }}>
                                <Typography variant="subtitle2" fontWeight={600} gutterBottom sx={{ mb: 2 }}>
                                  📦 Items Received by {beneficiary.name}:
                                </Typography>
                                
                                {beneficiary.items && beneficiary.items.length > 0 ? (
                                  <Table size="small">
                                    <TableHead>
                                      <TableRow>
                                        <TableCell sx={{ fontWeight: 600, bgcolor: 'white' }}>Item Name</TableCell>
                                        <TableCell sx={{ fontWeight: 600, bgcolor: 'white' }}>Type</TableCell>
                                        <TableCell align="center" sx={{ fontWeight: 600, bgcolor: 'white' }}>Quantity</TableCell>
                                        <TableCell align="center" sx={{ fontWeight: 600, bgcolor: 'white' }}>Status</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 600, bgcolor: 'white' }}>Value</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {beneficiary.items.map((item, idx) => (
                                        <TableRow 
                                          key={idx}
                                          sx={{ 
                                            '&:hover': { bgcolor: 'white' },
                                            bgcolor: 'grey.50'
                                          }}
                                        >
                                          <TableCell>
                                            <Box display="flex" alignItems="center" gap={1}>
                                              <Package size={14} color="#666" />
                                              <Typography variant="body2" fontWeight={500}>
                                                {item.name || item.item_name || 'Unknown Item'}
                                              </Typography>
                                            </Box>
                                          </TableCell>
                                          <TableCell>
                                            <Chip 
                                              label={item.type || item.assistance_type || 'N/A'} 
                                              size="small" 
                                              variant="outlined"
                                            />
                                          </TableCell>
                                          <TableCell align="center">
                                            <Typography variant="body2" fontWeight={500}>
                                              {item.quantity || 0} {item.unit || ''}
                                            </Typography>
                                          </TableCell>
                                          <TableCell align="center">
                                            <Chip 
                                              label={item.status || 'pending'} 
                                              color={getStatusColor(item.status)}
                                              size="small"
                                              icon={getStatusIcon(item.status)}
                                              sx={{ fontWeight: 500 }}
                                            />
                                          </TableCell>
                                          <TableCell align="right">
                                            <Typography variant="body2" fontWeight={600} color="primary.main">
                                              ₱{parseFloat(item.value || item.total_value || 0).toFixed(2)}
                                            </Typography>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                ) : (
                                  <Box 
                                    sx={{ 
                                      p: 3, 
                                      textAlign: 'center', 
                                      bgcolor: 'white', 
                                      borderRadius: 1,
                                      border: '1px dashed',
                                      borderColor: 'grey.300'
                                    }}
                                  >
                                    <Typography color="text.secondary" variant="body2">
                                      No items found for this beneficiary
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {filteredBeneficiaries.length === 0 && (
              <Box 
                textAlign="center" 
                py={8}
                sx={{
                  bgcolor: 'white',
                  borderRadius: 2,
                  border: '1px dashed',
                  borderColor: 'grey.300'
                }}
              >
                <Package size={48} color="#ccc" style={{ marginBottom: 16 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No beneficiaries found
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Try adjusting your search or filter criteria
                </Typography>
              </Box>
            )}
          </>
        )}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2, bgcolor: 'grey.50' }}>
        <Button 
          onClick={onClose} 
          variant="contained"
          size="large"
          sx={{ minWidth: 120 }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ProgramDetailsModal;