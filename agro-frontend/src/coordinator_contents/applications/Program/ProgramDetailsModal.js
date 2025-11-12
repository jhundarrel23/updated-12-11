/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert,
  Chip,
  Card,
  CardContent,
  Grid,
  IconButton,
  Divider,
  Collapse,
  Paper,
  Stack,
  TextField,
  InputAdornment,
  Snackbar
} from '@mui/material';
import {
  Close as CloseIcon,
  ExpandMore as ExpandMoreIcon,
  CheckCircle,
  HourglassEmpty,
  LocalShipping,
  Cancel,
  Person,
  Phone,
  LocationOn,
  Assignment,
  CalendarToday,
  TrendingUp,
  Search as SearchIcon,
  Check as CheckIcon
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import axiosInstance from '../../../api/axiosInstance';
import ItemMovementTimeline from './ItemMovementTimeline';

// Minimalist color palette
const theme = {
  primary: '#2d5016',
  border: '#e5e7eb',
  borderDark: '#d1d5db',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  textPrimary: '#111827',
  textSecondary: '#6b7280',
  textLight: '#9ca3af',
  bg: '#ffffff',
  bgLight: '#f9fafb'
};

// Styled Components
const StyledDialog = styled(Dialog)({
  '& .MuiDialog-paper': {
    borderRadius: 12,
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  }
});

const StyledDialogTitle = styled(DialogTitle)({
  padding: '20px 24px',
  borderBottom: `1px solid ${theme.border}`,
});

const HeaderCard = styled(Card)({
  border: `1px solid ${theme.border}`,
  borderRadius: 12,
  boxShadow: 'none',
  marginBottom: 20,
  '&:hover': {
    borderColor: theme.borderDark,
  }
});

const StatsCard = styled(Paper)({
  padding: '16px',
  textAlign: 'center',
  border: `1px solid ${theme.border}`,
  borderRadius: 10,
  boxShadow: 'none',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: theme.primary,
    transform: 'translateY(-2px)',
  }
});

const BeneficiaryCard = styled(Card)(({ statuscolor }) => ({
  marginBottom: 12,
  border: `1px solid ${theme.border}`,
  borderLeft: `4px solid ${statuscolor || theme.border}`,
  borderRadius: 10,
  boxShadow: 'none',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: theme.borderDark,
    borderLeftColor: statuscolor || theme.borderDark,
    transform: 'translateX(2px)',
  }
}));

const ItemRow = styled(Box)(({ isexpanded }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '12px 16px',
  border: `1px solid ${isexpanded ? theme.primary : theme.border}`,
  borderRadius: 8,
  marginBottom: 8,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: theme.primary,
  },
}));

const ProgressBar = styled(Box)({
  width: '100%',
  height: 8,
  backgroundColor: theme.bgLight,
  borderRadius: 4,
  border: `1px solid ${theme.border}`,
  overflow: 'hidden',
});

const ProgressFill = styled(Box)(({ progress }) => ({
  width: `${progress}%`,
  height: '100%',
  backgroundColor: theme.primary,
  transition: 'width 0.5s ease',
}));

const SearchField = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    borderRadius: 8,
    backgroundColor: theme.bgLight,
    '& fieldset': {
      borderColor: theme.border,
    },
    '&:hover fieldset': {
      borderColor: theme.borderDark,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.primary,
    },
  },
});

// Status configurations
const getStatusConfig = (status) => {
  const configs = {
    pending: { 
      icon: <HourglassEmpty fontSize="small" />, 
      color: theme.warning, 
      label: 'Pending' 
    },
    out_for_delivery: { 
      icon: <LocalShipping fontSize="small" />, 
      color: theme.info, 
      label: 'Out for Delivery' 
    },
    distributed: { 
      icon: <CheckCircle fontSize="small" />, 
      color: theme.success, 
      label: 'Distributed' 
    },
    delivered: { 
      icon: <CheckCircle fontSize="small" />, 
      color: theme.success, 
      label: 'Delivered' 
    },
    unclaimed: { 
      icon: <Cancel fontSize="small" />, 
      color: theme.error, 
      label: 'Unclaimed' 
    },
    cancelled: { 
      icon: <Cancel fontSize="small" />, 
      color: theme.error, 
      label: 'Cancelled' 
    },
  };
  return configs[status] || { 
    icon: <HourglassEmpty fontSize="small" />, 
    color: theme.textSecondary, 
    label: status 
  };
};

const ProgramDetailsModal = ({
  open,
  onClose,
  program,
  loading,
  error,
  onDistribute,
  onUnclaim,
  onCompleteProgram, // NEW: Complete program handler
}) => {
  const [expandedBeneficiary, setExpandedBeneficiary] = useState({});
  const [expandedItem, setExpandedItem] = useState({});
  const [itemTimelines, setItemTimelines] = useState({});
  const [timelineLoading, setTimelineLoading] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [completingProgram, setCompletingProgram] = useState(false);
  
  // NEW: Confirmation dialog state
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  
  // NEW: Snackbar state for success/error messages
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const toggleBeneficiary = (beneficiaryId) => {
    setExpandedBeneficiary((prev) => ({
      ...prev,
      [beneficiaryId]: !prev[beneficiaryId],
    }));
  };

  const toggleItem = async (itemId) => {
    const isCurrentlyExpanded = expandedItem[itemId];
    
    setExpandedItem((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));

    // Fetch timeline if not already loaded and we're expanding
    if (!isCurrentlyExpanded && !itemTimelines[itemId]) {
      await fetchItemTimeline(itemId);
    }
  };

  const fetchItemTimeline = async (itemId) => {
    try {
      setTimelineLoading((prev) => ({ ...prev, [itemId]: true }));
      
      const response = await axiosInstance.get(`/api/mobile/items/${itemId}/distribution-trail`);
      
      setItemTimelines((prev) => ({
        ...prev,
        [itemId]: response.data.item
      }));
    } catch (err) {
      console.error('Error fetching item timeline:', err);
      setItemTimelines((prev) => ({
        ...prev,
        [itemId]: { error: 'Failed to load timeline' }
      }));
    } finally {
      setTimelineLoading((prev) => ({ ...prev, [itemId]: false }));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // NEW: Handle complete program action
  const handleCompleteProgram = async () => {
    console.log('🔵 handleCompleteProgram called');
    console.log('🔵 program:', program);
    console.log('🔵 program.id:', program?.id);
    console.log('🔵 onCompleteProgram:', onCompleteProgram);
    
    if (!program?.id) {
      console.log('❌ No program ID found, returning early');
      return;
    }
    
    setCompletingProgram(true);
    setConfirmDialogOpen(false);
    
    try {
      console.log('🔵 Checking if onCompleteProgram exists...');
      if (onCompleteProgram) {
        console.log('✅ onCompleteProgram exists, calling it with program.id:', program.id);
        const result = await onCompleteProgram(program.id);
        console.log('📥 Result from onCompleteProgram:', result);
        
        if (result?.success) {
          console.log('✅ Program completed successfully!');
          setSnackbar({
            open: true,
            message: result.message || 'Program marked as completed successfully!',
            severity: 'success'
          });
        } else {
          console.log('❌ Program completion failed:', result?.error);
          setSnackbar({
            open: true,
            message: result?.error || 'Failed to complete program',
            severity: 'error'
          });
        }
      } else {
        console.log('❌ onCompleteProgram is not defined or is null/undefined');
        setSnackbar({
          open: true,
          message: 'Complete program handler is not configured',
          severity: 'error'
        });
      }
    } catch (err) {
      console.error('❌ Error in handleCompleteProgram:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error data:', err.response?.data);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || 'An error occurred while completing the program',
        severity: 'error'
      });
    } finally {
      console.log('🔵 Setting completingProgram to false');
      setCompletingProgram(false);
    }
  };

  // NEW: Open confirmation dialog
  const handleCompleteClick = () => {
    setConfirmDialogOpen(true);
  };

  // NEW: Close confirmation dialog
  const handleCancelComplete = () => {
    setConfirmDialogOpen(false);
  };

  // NEW: Close snackbar
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Filter beneficiaries based on search query
  const filteredBeneficiaries = program?.beneficiaries?.filter((beneficiary) => {
    const query = searchQuery.toLowerCase();
    return (
      beneficiary.full_name?.toLowerCase().includes(query) ||
      beneficiary.rsbsa_number?.toLowerCase().includes(query) ||
      beneficiary.contact_number?.toLowerCase().includes(query) ||
      beneficiary.barangay?.toLowerCase().includes(query) ||
      beneficiary.items?.some(item => item.item_name?.toLowerCase().includes(query))
    );
  }) || [];

  // Calculate statistics
  const stats = program?.beneficiaries?.reduce(
    (acc, ben) => {
      ben.items?.forEach((item) => {
        acc.total++;
        if (item.status === 'distributed' || item.status === 'delivered') acc.distributed++;
        if (item.status === 'pending') acc.pending++;
        if (item.status === 'out_for_delivery') acc.outForDelivery++;
        if (item.status === 'unclaimed') acc.unclaimed++;
      });
      return acc;
    },
    { total: 0, distributed: 0, pending: 0, outForDelivery: 0, unclaimed: 0 }
  ) || { total: 0, distributed: 0, pending: 0, outForDelivery: 0, unclaimed: 0 };

  const progressPercentage = stats.total > 0 
    ? Math.round((stats.distributed / stats.total) * 100) 
    : 0;

  // NEW: Check if program can be completed
  const canCompleteProgram = program?.status === 'ongoing' && 
    program?.approval_status === 'approved';

  return (
    <StyledDialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      scroll="paper"
    >
      <StyledDialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" fontWeight={600} color={theme.textPrimary}>
            Program Details
          </Typography>
          <IconButton 
            onClick={onClose} 
            size="small"
            sx={{ 
              color: theme.textSecondary,
              '&:hover': { 
                backgroundColor: theme.bgLight,
                color: theme.textPrimary
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </StyledDialogTitle>

      <DialogContent sx={{ p: 3, backgroundColor: theme.bg }}>
        {loading && (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
            <CircularProgress sx={{ color: theme.primary }} />
          </Box>
        )}

        {error && (
          <Alert 
            severity="error" 
            sx={{ mb: 2, borderRadius: 2 }}
          >
            {error}
          </Alert>
        )}

        {!loading && !error && program && (
          <>
            {/* Program Header - Reduced spacing */}
            <HeaderCard>
              <CardContent sx={{ p: 2.5 }}>
                <Box display="flex" justifyContent="space-between" alignItems="start" mb={2} flexWrap="wrap" gap={2}>
                  <Box flex={1} minWidth="250px">
                    <Typography variant="h5" gutterBottom fontWeight={600} color={theme.textPrimary}>
                      {program.title}
                    </Typography>
                    {program.description && (
                      <Typography variant="body2" color={theme.textSecondary} sx={{ mt: 1 }}>
                        {program.description}
                      </Typography>
                    )}
                  </Box>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip 
                      label={program.status} 
                      size="small"
                      sx={{ 
                        border: `1px solid ${theme.primary}`,
                        backgroundColor: 'transparent',
                        color: theme.primary,
                        textTransform: 'capitalize',
                        fontWeight: 500
                      }}
                    />
                    <Chip 
                      label={program.approval_status} 
                      size="small"
                      sx={{ 
                        border: `1px solid ${program.approval_status === 'approved' ? theme.success : theme.warning}`,
                        backgroundColor: 'transparent',
                        color: program.approval_status === 'approved' ? theme.success : theme.warning,
                        textTransform: 'capitalize',
                        fontWeight: 500
                      }}
                    />
                  </Stack>
                </Box>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <LocationOn sx={{ fontSize: 16, color: theme.textLight }} />
                      <Typography variant="body2" color={theme.textSecondary}>
                        {program.barangay || 'N/A'}
                      </Typography>
                    </Stack>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CalendarToday sx={{ fontSize: 16, color: theme.textLight }} />
                      <Typography variant="body2" color={theme.textSecondary}>
                        {formatDate(program.start_date)} - {formatDate(program.end_date)}
                      </Typography>
                    </Stack>
                  </Grid>
                </Grid>
              </CardContent>
            </HeaderCard>

            {/* Statistics - Reduced spacing */}
            <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
              <Grid item xs={6} sm={4} md={2.4}>
                <StatsCard>
                  <Typography variant="h5" fontWeight={700} color={theme.textPrimary}>
                    {stats.total}
                  </Typography>
                  <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                    Total Items
                  </Typography>
                </StatsCard>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <StatsCard>
                  <Typography variant="h5" fontWeight={700} color={theme.success}>
                    {stats.distributed}
                  </Typography>
                  <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                    Distributed
                  </Typography>
                </StatsCard>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <StatsCard>
                  <Typography variant="h5" fontWeight={700} color={theme.info}>
                    {stats.outForDelivery}
                  </Typography>
                  <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                    Out for Delivery
                  </Typography>
                </StatsCard>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <StatsCard>
                  <Typography variant="h5" fontWeight={700} color={theme.warning}>
                    {stats.pending}
                  </Typography>
                  <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                    Pending
                  </Typography>
                </StatsCard>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <StatsCard>
                  <Typography variant="h5" fontWeight={700} color={theme.error}>
                    {stats.unclaimed}
                  </Typography>
                  <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                    Unclaimed
                  </Typography>
                </StatsCard>
              </Grid>
            </Grid>

            {/* Progress Bar - Reduced spacing */}
            <Box sx={{ mb: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <TrendingUp sx={{ color: theme.textLight, fontSize: 18 }} />
                  <Typography variant="body2" fontWeight={600} color={theme.textPrimary}>
                    Distribution Progress
                  </Typography>
                </Stack>
                <Typography variant="h6" fontWeight={700} color={theme.primary}>
                  {progressPercentage}%
                </Typography>
              </Stack>
              <ProgressBar>
                <ProgressFill progress={progressPercentage} />
              </ProgressBar>
            </Box>

            {/* Search Bar */}
            <Box sx={{ mb: 2.5 }}>
              <SearchField
                fullWidth
                size="small"
                placeholder="Search by name, RSBSA, contact, barangay, or item..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: theme.textLight, fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            {/* Beneficiaries List */}
            <Box mb={2}>
              <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                <Person sx={{ color: theme.textLight, fontSize: 20 }} />
                <Typography variant="h6" fontWeight={600} color={theme.textPrimary}>
                  Beneficiaries
                </Typography>
                <Chip 
                  label={filteredBeneficiaries.length} 
                  size="small"
                  sx={{ 
                    border: `1px solid ${theme.border}`,
                    backgroundColor: theme.bgLight,
                    color: theme.textSecondary,
                    fontWeight: 500
                  }}
                />
                {searchQuery && (
                  <Typography variant="caption" color={theme.textSecondary}>
                    (filtered from {program.beneficiaries?.length || 0})
                  </Typography>
                )}
              </Stack>

              {/* Beneficiary Status Summary */}
              {!searchQuery && filteredBeneficiaries.length > 0 && (
                <Box sx={{ mb: 2, p: 1.5, backgroundColor: theme.bgLight, borderRadius: 2, border: `1px solid ${theme.border}` }}>
                  <Stack direction="row" spacing={2} flexWrap="wrap">
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: theme.success }} />
                      <Typography variant="caption" color={theme.textSecondary}>
                        <strong>{filteredBeneficiaries.filter(b => {
                          const total = b.items?.length || 0;
                          const distributed = b.items?.filter(i => i.status === 'distributed' || i.status === 'delivered').length || 0;
                          return total > 0 && distributed === total;
                        }).length}</strong> Completed
                      </Typography>
                    </Stack>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: theme.info }} />
                      <Typography variant="caption" color={theme.textSecondary}>
                        <strong>{filteredBeneficiaries.filter(b => {
                          const total = b.items?.length || 0;
                          const distributed = b.items?.filter(i => i.status === 'distributed' || i.status === 'delivered').length || 0;
                          return distributed > 0 && distributed < total;
                        }).length}</strong> In Progress
                      </Typography>
                    </Stack>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: theme.warning }} />
                      <Typography variant="caption" color={theme.textSecondary}>
                        <strong>{filteredBeneficiaries.filter(b => {
                          const distributed = b.items?.filter(i => i.status === 'distributed' || i.status === 'delivered').length || 0;
                          return distributed === 0;
                        }).length}</strong> Pending
                      </Typography>
                    </Stack>
                  </Stack>
                </Box>
              )}

              {filteredBeneficiaries.length === 0 ? (
                <Alert severity="info" sx={{ borderRadius: 2 }}>
                  {searchQuery ? 'No beneficiaries found matching your search.' : 'No beneficiaries in this program.'}
                </Alert>
              ) : (
                filteredBeneficiaries.map((beneficiary) => {
                  const isExpanded = expandedBeneficiary[beneficiary.id];
                  const itemsStats = beneficiary.items?.reduce(
                    (acc, item) => {
                      if (item.status === 'distributed' || item.status === 'delivered') acc.distributed++;
                      if (item.status === 'pending') acc.pending++;
                      return acc;
                    },
                    { distributed: 0, pending: 0 }
                  ) || { distributed: 0, pending: 0 };

                  // Determine beneficiary status
                  const totalItems = beneficiary.items?.length || 0;
                  const allDelivered = totalItems > 0 && itemsStats.distributed === totalItems;
                  const hasOngoing = itemsStats.distributed > 0 && itemsStats.distributed < totalItems;
                  const noneDelivered = itemsStats.distributed === 0;

                  // Status badge configuration
                  const beneficiaryStatus = allDelivered 
                    ? { label: 'Completed', color: theme.success, bgColor: theme.successLight, icon: <CheckCircle sx={{ fontSize: 14 }} /> }
                    : hasOngoing 
                    ? { label: 'In Progress', color: theme.info, bgColor: theme.infoLight, icon: <LocalShipping sx={{ fontSize: 14 }} /> }
                    : { label: 'Pending', color: theme.warning, bgColor: theme.warningLight, icon: <HourglassEmpty sx={{ fontSize: 14 }} /> };

                  return (
                    <BeneficiaryCard key={beneficiary.id} statuscolor={beneficiaryStatus.color}>
                      <CardContent sx={{ p: 2 }}>
                        <Box
                          display="flex"
                          justifyContent="space-between"
                          alignItems="center"
                          onClick={() => toggleBeneficiary(beneficiary.id)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <Box flex={1}>
                            <Stack direction="row" spacing={1} alignItems="center" mb={1.5} flexWrap="wrap">
                              <Typography variant="subtitle1" fontWeight={600} color={theme.textPrimary}>
                                {beneficiary.full_name || 'Unknown'}
                              </Typography>
                              <Chip
                                icon={beneficiaryStatus.icon}
                                label={beneficiaryStatus.label}
                                size="small"
                                sx={{
                                  height: 22,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  backgroundColor: beneficiaryStatus.bgColor,
                                  color: beneficiaryStatus.color,
                                  border: `1px solid ${beneficiaryStatus.color}30`,
                                  '& .MuiChip-icon': {
                                    color: beneficiaryStatus.color,
                                    marginLeft: '4px'
                                  }
                                }}
                              />
                            </Stack>
                            
                            <Grid container spacing={1.5}>
                              <Grid item xs={12} sm={4}>
                                <Stack direction="row" spacing={0.5} alignItems="center">
                                  <Assignment sx={{ fontSize: 14, color: theme.textLight }} />
                                  <Typography variant="caption" color={theme.textSecondary}>
                                    {beneficiary.rsbsa_number || 'N/A'}
                                  </Typography>
                                </Stack>
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <Stack direction="row" spacing={0.5} alignItems="center">
                                  <Phone sx={{ fontSize: 14, color: theme.textLight }} />
                                  <Typography variant="caption" color={theme.textSecondary}>
                                    {beneficiary.contact_number || 'N/A'}
                                  </Typography>
                                </Stack>
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <Stack direction="row" spacing={0.5} alignItems="center">
                                  <LocationOn sx={{ fontSize: 14, color: theme.textLight }} />
                                  <Typography variant="caption" color={theme.textSecondary}>
                                    {beneficiary.barangay || 'N/A'}
                                  </Typography>
                                </Stack>
                              </Grid>
                            </Grid>
                          </Box>
                          
                          <Stack direction="row" alignItems="center" spacing={2} ml={2}>
                            <Box textAlign="center">
                              <Typography variant="h6" fontWeight={600} color={theme.textPrimary}>
                                {itemsStats.distributed}/{beneficiary.items?.length || 0}
                              </Typography>
                              <Typography variant="caption" color={theme.textSecondary}>
                                Items
                              </Typography>
                            </Box>
                            <IconButton size="small">
                              <ExpandMoreIcon 
                                sx={{
                                  transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)',
                                  transition: 'transform 0.3s ease',
                                  color: theme.textSecondary
                                }}
                              />
                            </IconButton>
                          </Stack>
                        </Box>

                        <Collapse in={isExpanded}>
                          <Divider sx={{ my: 1.5 }} />
                          <Box mb={1.5}>
                            <Typography variant="subtitle2" fontWeight={600} color={theme.textPrimary} gutterBottom>
                              Items ({beneficiary.items?.length || 0})
                            </Typography>
                            <Typography variant="caption" color={theme.textSecondary} display="block">
                              Click on any item to view its distribution timeline
                            </Typography>
                          </Box>
                          {beneficiary.items?.map((item) => {
                            const statusConfig = getStatusConfig(item.status);
                            const isItemExpanded = expandedItem[item.id];
                            const itemTrail = itemTimelines[item.id];
                            const isLoadingTimeline = timelineLoading[item.id];

                            return (
                              <Box key={item.id} mb={1}>
                                <ItemRow 
                                  isexpanded={isItemExpanded ? 1 : 0}
                                  onClick={() => toggleItem(item.id)}
                                >
                                  <Box>
                                    <Typography variant="body2" fontWeight={500} color={theme.textPrimary}>
                                      {item.item_name}
                                    </Typography>
                                    <Typography variant="caption" color={theme.textSecondary}>
                                      {item.quantity} {item.unit}
                                    </Typography>
                                  </Box>
                                  <Stack direction="row" alignItems="center" spacing={1}>
                                    <Chip
                                      icon={statusConfig.icon}
                                      label={statusConfig.label}
                                      size="small"
                                      sx={{
                                        border: `1px solid ${statusConfig.color}`,
                                        backgroundColor: 'transparent',
                                        color: statusConfig.color,
                                        fontWeight: 500,
                                        '& .MuiChip-icon': {
                                          color: statusConfig.color,
                                        }
                                      }}
                                    />
                                    <Box
                                      sx={{
                                        width: 24,
                                        height: 24,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: theme.textSecondary,
                                      }}
                                    >
                                      <ExpandMoreIcon 
                                        sx={{
                                          fontSize: 18,
                                          transform: isItemExpanded ? 'rotate(180deg)' : 'rotate(0)',
                                          transition: 'transform 0.3s ease'
                                        }}
                                      />
                                    </Box>
                                  </Stack>
                                </ItemRow>

                                {/* Timeline inside dropdown */}
                                <Collapse in={isItemExpanded}>
                                  <Box 
                                    sx={{ 
                                      ml: 2, 
                                      p: 2, 
                                      backgroundColor: theme.bg,
                                      borderRadius: 2,
                                      border: `1px solid ${theme.border}`,
                                      mb: 1
                                    }}
                                  >
                                    <ItemMovementTimeline 
                                      itemTrail={itemTrail}
                                      loading={isLoadingTimeline}
                                      error={itemTrail?.error}
                                    />
                                  </Box>
                                </Collapse>
                              </Box>
                            );
                          })}
                        </Collapse>
                      </CardContent>
                    </BeneficiaryCard>
                  );
                })
              )}
            </Box>
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, borderTop: `1px solid ${theme.border}` }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 2 }}>
          <Box>
            {/* NEW: Complete Program Button */}
            {canCompleteProgram && (
              <Button
                variant="contained"
                startIcon={completingProgram ? <CircularProgress size={16} color="inherit" /> : <CheckIcon />}
                onClick={handleCompleteClick}
                disabled={completingProgram}
                sx={{
                  backgroundColor: theme.success,
                  color: '#ffffff',
                  fontWeight: 600,
                  textTransform: 'none',
                  px: 3,
                  '&:hover': {
                    backgroundColor: '#059669',
                  },
                  '&:disabled': {
                    backgroundColor: theme.borderDark,
                    color: theme.textLight,
                  }
                }}
              >
                {completingProgram ? 'Completing...' : 'Complete Program'}
              </Button>
            )}
          </Box>
          
          <Button 
            onClick={onClose}
            disabled={completingProgram}
            sx={{
              color: theme.textSecondary,
              fontWeight: 500,
              textTransform: 'none',
              px: 3,
              '&:hover': {
                backgroundColor: theme.bgLight,
                color: theme.textPrimary
              }
            }}
          >
            Close
          </Button>
        </Box>
      </DialogActions>

      {/* NEW: Confirmation Dialog */}
      <Dialog
        open={confirmDialogOpen}
        onClose={handleCancelComplete}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>
            Complete Program?
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color={theme.textSecondary}>
            Are you sure you want to mark this program as completed? This action will change the program status to "Completed" and it cannot be undone.
          </Typography>
          {program && (
            <Box sx={{ mt: 2, p: 2, backgroundColor: theme.bgLight, borderRadius: 2 }}>
              <Typography variant="body2" fontWeight={600} gutterBottom>
                {program.title}
              </Typography>
              <Typography variant="caption" color={theme.textSecondary}>
                {stats.distributed} of {stats.total} items distributed ({progressPercentage}%)
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleCancelComplete}
            sx={{
              color: theme.textSecondary,
              fontWeight: 500,
              textTransform: 'none',
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCompleteProgram}
            startIcon={<CheckIcon />}
            sx={{
              backgroundColor: theme.success,
              color: '#ffffff',
              fontWeight: 600,
              textTransform: 'none',
              '&:hover': {
                backgroundColor: '#059669',
              }
            }}
          >
            Yes, Complete
          </Button>
        </DialogActions>
      </Dialog>

      {/* NEW: Snackbar for feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </StyledDialog>
  );
};

export default ProgramDetailsModal;