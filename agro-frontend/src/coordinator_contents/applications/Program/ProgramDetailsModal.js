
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
  Search as SearchIcon,
  Check as CheckIcon,
  Timeline as TimelineIcon,
  Image as ImageIcon,
  Inventory as PackageIcon,
  AccessTime as AccessTimeIcon,
  Home,
  Inventory2,
  CheckCircleOutline,
  KeyboardReturn,
  ErrorOutline,
  WarningAmber,
  VerifiedUser,
  InfoOutlined,
  CancelOutlined
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import axiosInstance from '../../../api/axiosInstance';

const theme = {
  primary: '#2d5016',
  secondary: '#3b82f6',
  success: '#10b981',
  successLight: '#d1fae5',
  warning: '#f59e0b',
  warningLight: '#fef3c7',
  error: '#ef4444',
  errorLight: '#fee2e2',
  info: '#06b6d4',
  infoLight: '#cffafe',
  pending: '#8b5cf6',
  pendingLight: '#ede9fe',
  textPrimary: '#111827',
  textSecondary: '#6b7280',
  textLight: '#9ca3af',
  bg: '#ffffff',
  bgLight: '#f9fafb',
  bgLighter: '#f3f4f6',
  border: '#e5e7eb',
  borderDark: '#d1d5db',
};

const StyledDialog = styled(Dialog)({
  '& .MuiDialog-paper': {
    borderRadius: 16,
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
  }
});

const StyledDialogTitle = styled(DialogTitle)({
  padding: '24px',
  borderBottom: `2px solid ${theme.bgLight}`,
  backgroundColor: theme.bgLighter,
});

const HeaderCard = styled(Card)({
  border: `1px solid ${theme.border}`,
  borderRadius: 14,
  boxShadow: 'none',
  marginBottom: 24,
  backgroundColor: theme.bgLighter,
  '&:hover': {
    borderColor: theme.borderDark,
  }
});

const StatsCard = styled(Paper)({
  padding: '20px 16px',
  textAlign: 'center',
  border: `1px solid ${theme.border}`,
  borderRadius: 12,
  boxShadow: 'none',
  backgroundColor: theme.bg,
  transition: 'all 0.3s ease',
  cursor: 'pointer',
  '&:hover': {
    borderColor: theme.primary,
    transform: 'translateY(-4px)',
    boxShadow: '0 10px 20px rgba(0,0,0,0.08)',
  }
});

const BeneficiaryCard = styled(Card)(({ statuscolor }) => ({
  marginBottom: 16,
  border: `2px solid ${theme.border}`,
  borderLeft: `5px solid ${statuscolor || theme.border}`,
  borderRadius: 12,
  boxShadow: 'none',
  backgroundColor: theme.bg,
  transition: 'all 0.3s ease',
  '&:hover': {
    borderColor: statuscolor,
    borderLeftColor: statuscolor,
    boxShadow: '0 8px 16px rgba(0,0,0,0.08)',
    transform: 'translateX(2px)',
  }
}));

const ItemRow = styled(Box)(({ isexpanded }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '14px 16px',
  border: `1.5px solid ${isexpanded ? theme.primary : theme.border}`,
  borderRadius: 10,
  marginBottom: 10,
  cursor: 'pointer',
  backgroundColor: isexpanded ? theme.bgLight : theme.bg,
  transition: 'all 0.3s ease',
  '&:hover': {
    borderColor: theme.primary,
    backgroundColor: theme.bgLight,
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
  },
}));

const ProgressBar = styled(Box)({
  width: '100%',
  height: 12,
  backgroundColor: theme.bgLight,
  borderRadius: 6,
  border: `1px solid ${theme.border}`,
  overflow: 'hidden',
});

const ProgressFill = styled(Box)(({ progress }) => ({
  width: `${progress}%`,
  height: '100%',
  backgroundColor: theme.primary,
  borderRadius: 5,
  transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
}));

const SearchField = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    borderRadius: 10,
    backgroundColor: theme.bgLight,
    '& fieldset': {
      borderColor: theme.border,
    },
    '&:hover fieldset': {
      borderColor: theme.borderDark,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.primary,
      borderWidth: 2,
    },
  },
});

const TimelineContainer = styled(Box)({
  position: 'relative',
  padding: '24px',
  backgroundColor: theme.bgLighter,
  borderRadius: 12,
  border: `1px solid ${theme.border}`,
  marginTop: 16,
});

const TimelineStep = styled(Box)(({ completed }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  marginBottom: 24,
  position: 'relative',
  '&:last-child': {
    marginBottom: 0,
  },
  '&:not(:last-child)::after': {
    content: '""',
    position: 'absolute',
    left: 20,
    top: 50,
    width: 2,
    height: 'calc(100% + 24px)',
    backgroundColor: completed ? theme.success : theme.border,
    zIndex: 0,
  }
}));

const getStatusConfig = (status) => {
  const configs = {
    pending: {
      icon: <HourglassEmpty fontSize="small" />,
      color: theme.pending,
      bgColor: theme.pendingLight,
      label: 'Pending'
    },
    allocated: {
      icon: <PackageIcon fontSize="small" />,
      color: theme.info,
      bgColor: theme.infoLight,
      label: 'Allocated'
    },
    out_for_delivery: {
      icon: <LocalShipping fontSize="small" />,
      color: theme.info,
      bgColor: theme.infoLight,
      label: 'Out for Delivery'
    },
    distributed: {
      icon: <CheckCircle fontSize="small" />,
      color: theme.success,
      bgColor: theme.successLight,
      label: 'Distributed'
    },
    delivered: {
      icon: <CheckCircle fontSize="small" />,
      color: theme.success,
      bgColor: theme.successLight,
      label: 'Delivered'
    },
    returned: {
      icon: <KeyboardReturn fontSize="small" />,
      color: theme.warning,
      bgColor: theme.warningLight,
      label: 'Returned'
    },
    unclaimed: {
      icon: <Cancel fontSize="small" />,
      color: theme.error,
      bgColor: theme.errorLight,
      label: 'Unclaimed'
    },
    cancelled: {
      icon: <Cancel fontSize="small" />,
      color: theme.error,
      bgColor: theme.errorLight,
      label: 'Cancelled'
    },
    damaged: {
      icon: <ErrorOutline fontSize="small" />,
      color: theme.error,
      bgColor: theme.errorLight,
      label: 'Damaged'
    },
  };
  return configs[status] || {
    icon: <HourglassEmpty fontSize="small" />,
    color: theme.textSecondary,
    bgColor: theme.bgLight,
    label: status
  };
};

// Safely render values that might sometimes be objects
const safeText = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'object') {
    if (typeof value.name === 'string' || typeof value.name === 'number') {
      return value.name;
    }
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
};

const getEventConfig = (status) => {
  const configs = {
    allocated: { 
      icon: <PackageIcon sx={{ fontSize: 18 }} />, 
      color: '#2b1265ff', // Purple - Initial allocation
      bgColor: '#ede9fe',
      label: 'Stock Allocated',
      borderColor: '#c4b5fd'
    },
    approved_ready: { 
      icon: <CheckCircleOutline sx={{ fontSize: 18 }} />, 
      color: '#3b82f6', // Blue - Approved
      bgColor: '#dbeafe',
      label: 'Approved & Ready',
      borderColor: '#93c5fd'
    },
    packed: { 
      icon: <Inventory2 sx={{ fontSize: 18 }} />, 
      color: '#275158ff', // Cyan - In preparation
      bgColor: '#cffafe',
      label: 'Packed',
      borderColor: '#67e8f9'
    },
    out_for_delivery: { 
      icon: <LocalShipping sx={{ fontSize: 18 }} />, 
      color: '#f59e0b', // Orange - In transit
      bgColor: '#faf9f4ff',
      label: 'Out for Delivery',
      borderColor: '#f8f7f2ff'
    },
    delivered: { 
      icon: <CheckCircle sx={{ fontSize: 18 }} />, 
      color: '#1a8461ff', // Green - Success!
      bgColor: '#d1fae5',
      label: 'Delivered',
      borderColor: '#6ee7b7'
    },
    distributed: { 
      icon: <CheckCircle sx={{ fontSize: 18 }} />, 
      color: '#10b981', // Green - Success!
      bgColor: '#d1fae5',
      label: 'Distributed',
      borderColor: '#73c0a1ff'
    },
    returned: { 
      icon: <KeyboardReturn sx={{ fontSize: 18 }} />, 
      color: '#f59e0b', // Orange - Returned
      bgColor: '#fef3c7',
      label: 'Returned',
      borderColor: '#fcd34d'
    },
    unclaimed: { 
      icon: <ErrorOutline sx={{ fontSize: 18 }} />, 
      color: '#ef4444', // Red - Problem
      bgColor: '#fee2e2',
      label: 'Unclaimed',
      borderColor: '#fca5a5'
    },
    returning_to_stock_room: { 
      icon: <WarningAmber sx={{ fontSize: 18 }} />, 
      color: '#f59e0b', // Orange - In process
      bgColor: '#fef3c7',
      label: 'Returning to Stock',
      borderColor: '#fcd34d'
    },
    stock_room_verified: { 
      icon: <VerifiedUser sx={{ fontSize: 18 }} />, 
      color: '#10b981', // Green - Verified
      bgColor: '#d1fae5',
      label: 'Stock Verified',
      borderColor: '#6ee7b7'
    },
    cancelled: { 
      icon: <CancelOutlined sx={{ fontSize: 18 }} />, 
      color: '#ef4444', // Red - Cancelled
      bgColor: '#fee2e2',
      label: 'Cancelled',
      borderColor: '#fca5a5'
    },
    damaged: { 
      icon: <ErrorOutline sx={{ fontSize: 18 }} />, 
      color: '#dc2626', // Dark Red - Damaged
      bgColor: '#fee2e2',
      label: 'Damaged',
      borderColor: '#fca5a5'
    },
  };
  return configs[status] || { 
    icon: <InfoOutlined sx={{ fontSize: 18 }} />, 
    color: '#6b7280', 
    bgColor: '#f3f4f6',
    label: status?.replace(/_/g, ' ').toUpperCase() || 'Unknown',
    borderColor: '#d1d5db'
  };
};

const ItemMovementTimeline = ({ itemId, itemTimelines, timelineLoading }) => {
  const itemTrail = itemTimelines?.[itemId];
  const loading = timelineLoading?.[itemId];
  const error = itemTrail?.error;

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={4}>
        <CircularProgress size={40} sx={{ color: theme.primary }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ borderRadius: 2, mb: 2 }}>
        {error}
      </Alert>
    );
  }

  const movements = itemTrail?.timeline || [];
  const itemInfo = itemTrail?.item || {};
  
  if (movements.length === 0) {
    return (
      <Alert severity="info" sx={{ borderRadius: 2 }}>
        No movement history available yet.
      </Alert>
    );
  }

  return (
    <TimelineContainer>
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" mb={3}>
        <Stack direction="row" spacing={1} alignItems="center">
          <TimelineIcon sx={{ fontSize: 20, color: theme.primary }} />
          <Typography variant="subtitle2" fontWeight={600} color={theme.textPrimary}>
            Distribution Timeline ({movements.length} events)
          </Typography>
        </Stack>
      </Stack>

      {/* Signature Display */}
      {itemInfo.signature_url && (
        <Box
          sx={{
            mb: 3,
            p: 2,
            backgroundColor: theme.successLight,
            border: `2px solid ${theme.success}`,
            borderRadius: 2,
          }}
        >
          <Typography variant="subtitle2" fontWeight={600} color={theme.success} gutterBottom>
            Beneficiary Signature
          </Typography>
          <Paper
            sx={{
              display: 'inline-block',
              p: 1,
              backgroundColor: theme.bg,
              borderRadius: 1,
              border: `1px solid ${theme.border}`,
            }}
          >
            <img
              src={itemInfo.signature_url}
              alt="Signature"
              style={{
                maxWidth: '200px',
                height: 'auto',
                display: 'block',
              }}
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </Paper>
        </Box>
      )}

      <Box>
        {movements.map((event, index) => {
          const isCompleted = ['delivered', 'distributed', 'stock_room_verified'].includes(event.movement_status);
          const isCurrent = index === movements.length - 1;
          const isDamageEvent = event.transaction_type === 'damage' || 
                                (event.movement_status === 'stock_room_verified' && 
                                 /damaged|damage/i.test(event.remarks || ''));
          const eventConfig = isDamageEvent 
            ? getEventConfig('damaged') 
            : getEventConfig(event.movement_status);

          return (
            <TimelineStep key={event.id || index} completed={isCompleted}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 2,
                  zIndex: 1,
                  flexShrink: 0,
                  backgroundColor: eventConfig.bgColor,
                  border: `3px solid ${eventConfig.color}`,
                  color: eventConfig.color,
                  transition: 'all 0.3s ease',
                  boxShadow: isCurrent ? `0 0 0 4px ${eventConfig.color}20` : 'none',
                }}
              >
                {eventConfig.icon}
              </Box>

              <Box flex={1} minWidth={0}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" mb={1}>
                  <Typography 
                    variant="subtitle2" 
                    fontWeight={700} 
                    sx={{ color: eventConfig.color }}
                  >
                    {eventConfig.label}
                  </Typography>
                  {event.current_location && (
                    <Chip
                      label={safeText(event.current_location)}
                      icon={<Home sx={{ fontSize: 14 }} />}
                      size="small"
                      sx={{
                        backgroundColor: eventConfig.bgColor,
                        color: eventConfig.color,
                        border: `1px solid ${eventConfig.borderColor}`,
                        fontWeight: 600,
                        fontSize: 11
                      }}
                    />
                  )}
                  {isCurrent && !isCompleted && (
                    <Chip 
                      label="Current" 
                      size="small" 
                      sx={{ 
                        backgroundColor: theme.primary,
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: 10,
                        height: 20
                      }} 
                    />
                  )}
                  {isCompleted && (
                    <Chip 
                      label="Complete" 
                      size="small" 
                      icon={<CheckIcon sx={{ fontSize: 12 }} />}
                      sx={{ 
                        backgroundColor: theme.success,
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: 10,
                        height: 20
                      }} 
                    />
                  )}
                </Stack>

                <Typography variant="caption" color={theme.textSecondary} display="block" mb={1}>
                  {new Date(event.occurred_at).toLocaleString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Typography>

                {event.remarks && (
                  <Box
                    sx={{
                      p: 1.5,
                      mb: 1.5,
                      backgroundColor: eventConfig.bgColor,
                      borderRadius: 2,
                      borderLeft: `4px solid ${eventConfig.color}`,
                    }}
                  >
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontStyle: 'italic',
                        color: theme.textPrimary,
                        whiteSpace: 'pre-wrap'
                      }}
                    >
                      {safeText(event.remarks)}
                    </Typography>
                    {isDamageEvent && (
                      <Box sx={{ mt: 1.5, pt: 1.5, borderTop: `1px solid ${eventConfig.borderColor}` }}>
                        <Typography variant="caption" fontWeight={600} color={theme.error} display="block" mb={0.5}>
                          Damage Details:
                        </Typography>
                        {/* Extract damage quantity from remarks if available */}
                        {/Quantity Damaged:\s*([\d.,]+)/i.test(event.remarks) && (
                          <Typography variant="caption" color={theme.textPrimary}>
                            Quantity Damaged: {event.remarks.match(/Quantity Damaged:\s*([\d.,]+)/i)?.[1]} {itemInfo.unit || event.unit || 'units'}
                          </Typography>
                        )}
                      </Box>
                    )}
                  </Box>
                )}

                {event.batch_number && (
                  <Chip 
                    label={`Batch: ${safeText(event.batch_number)}`} 
                    size="small" 
                    variant="outlined"
                    sx={{ 
                      fontSize: 11, 
                      height: 24,
                      mb: 1,
                      borderColor: eventConfig.borderColor,
                      color: eventConfig.color
                    }}
                  />
                )}

                {event.photo_url && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" color={theme.textSecondary} display="block" mb={1} fontWeight={600}>
                      <ImageIcon sx={{ fontSize: 14, verticalAlign: 'middle', mr: 0.5 }} />
                      Photo Evidence
                    </Typography>
                    <Grid container spacing={1.5}>
                      <Grid item xs={6} sm={4} md={3}>
                        <Paper
                          sx={{
                            width: '100%',
                            paddingTop: '100%',
                            position: 'relative',
                            borderRadius: 2,
                            overflow: 'hidden',
                            border: `2px solid ${eventConfig.borderColor}`,
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              transform: 'scale(1.05)',
                              boxShadow: `0 8px 20px ${eventConfig.color}40`,
                              zIndex: 10,
                              borderColor: eventConfig.color,
                            }
                          }}
                          onClick={() => window.open(event.photo_url, '_blank')}
                        >
                          <img
                            src={event.photo_url}
                            alt="Proof"
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover'
                            }}
                          />
                        </Paper>
                      </Grid>
                    </Grid>
                  </Box>
                )}

                <Divider sx={{ my: 1.5, borderColor: eventConfig.borderColor }} />
                
                <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1}>
                  <Typography variant="caption" color={theme.textSecondary}>
                    By: <strong>{safeText(event.transacted_by?.name || event.transacted_by || 'System')}</strong>
                    {event.transacted_by?.role && (
                      <span style={{ marginLeft: 4, color: theme.textLight }}>
                        ({event.transacted_by.role})
                      </span>
                    )}
                  </Typography>
                  {event.approved_by && (
                    <Typography variant="caption" sx={{ color: theme.success, fontWeight: 600 }}>
                      Approved by: {safeText(event.approved_by)}
                    </Typography>
                  )}
                </Stack>
              </Box>
            </TimelineStep>
          );
        })}
      </Box>
    </TimelineContainer>
  );
};

const ProgramDetailsModal = ({
  open,
  onClose,
  program,
  loading,
  error,
  onDistribute,
  onUnclaim,
  onCompleteProgram
}) => {
  const [expandedBeneficiary, setExpandedBeneficiary] = useState({});
  const [expandedItem, setExpandedItem] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [completingProgram, setCompletingProgram] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  
  const [itemTimelines, setItemTimelines] = useState({});
  const [timelineLoading, setTimelineLoading] = useState({});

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

    if (!isCurrentlyExpanded && !itemTimelines[itemId]) {
      await fetchItemTimeline(itemId);
    }
  };

  const fetchItemTimeline = async (itemId) => {
    try {
      setTimelineLoading((prev) => ({ ...prev, [itemId]: true }));
      
      const response = await axiosInstance.get(`/api/inventory/stocks/distribution-flow/${itemId}`);
      
      if (response.data && response.data.success && response.data.data) {
        setItemTimelines((prev) => ({
          ...prev,
          [itemId]: response.data.data
        }));
      }
    } catch (err) {
      console.error('Error fetching timeline:', err);
      setItemTimelines((prev) => ({
        ...prev,
        [itemId]: { error: err.response?.data?.message || 'Failed to load timeline' }
      }));
    } finally {
      setTimelineLoading((prev) => ({ ...prev, [itemId]: false }));
    }
  };

  const handleCompleteProgram = async () => {
    if (!onCompleteProgram || !program) return;
    
    setCompletingProgram(true);
    const result = await onCompleteProgram(program.id);
    setCompletingProgram(false);
    setConfirmDialogOpen(false);
    
    if (result.success) {
      setSnackbar({ open: true, message: 'Program completed successfully', severity: 'success' });
      onClose();
    } else {
      setSnackbar({ open: true, message: result.error || 'Failed to complete program', severity: 'error' });
    }
  };

  if (!program) return null;

  const filteredBeneficiaries = program.beneficiaries?.filter((beneficiary) => {
    const query = searchQuery.toLowerCase();
    return (
      beneficiary.full_name?.toLowerCase().includes(query) ||
      beneficiary.rsbsa_number?.toLowerCase().includes(query) ||
      beneficiary.contact_number?.includes(query) ||
      beneficiary.barangay?.toLowerCase().includes(query)
    );
  }) || [];

  const stats = {
    total: program.beneficiaries?.length || 0,
    distributed: program.beneficiaries?.filter(b => 
      b.items?.every(i => i.status === 'distributed')
    ).length || 0,
    pending: program.beneficiaries?.filter(b => 
      b.items?.some(i => i.status === 'pending' || i.status === 'allocated')
    ).length || 0,
    unclaimed: program.beneficiaries?.filter(b => 
      b.items?.some(i => i.status === 'unclaimed')
    ).length || 0,
    damaged: program.beneficiaries?.reduce((count, b) => {
      return count + (b.items?.filter(i => i.status === 'damaged').length || 0);
    }, 0) || 0,
  };

  const completionRate = stats.total > 0 
    ? Math.round((stats.distributed / stats.total) * 100) 
    : 0;

  // FIXED: Can complete program as long as it's ongoing, regardless of completion rate
  const canCompleteProgram = program.status === 'ongoing';

  return (
    <>
      <StyledDialog
        open={open}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        scroll="paper"
      >
        <StyledDialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h5" fontWeight={700} color={theme.textPrimary} gutterBottom>
                {program.title}
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  label={program.status}
                  size="small"
                  sx={{
                    backgroundColor: getStatusConfig(program.status).bgColor,
                    color: getStatusConfig(program.status).color,
                    fontWeight: 600,
                  }}
                />
              </Stack>
            </Box>
            <IconButton onClick={onClose} sx={{ color: theme.textSecondary }}>
              <CloseIcon />
            </IconButton>
          </Stack>
        </StyledDialogTitle>

        <DialogContent sx={{ p: 3 }}>
          {loading ? (
            <Box display="flex" justifyContent="center" py={8}>
              <CircularProgress size={50} sx={{ color: theme.primary }} />
            </Box>
          ) : error ? (
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              {error}
            </Alert>
          ) : (
            <>
              <HeaderCard>
                <CardContent>
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={8}>
                      <Typography variant="body1" color={theme.textSecondary} paragraph>
                        {program.description}
                      </Typography>
                      <Stack direction="row" spacing={3}>
                        <Box>
                          <Typography variant="caption" color={theme.textLight}>
                            Start Date
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>
                            {new Date(program.start_date).toLocaleDateString()}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color={theme.textLight}>
                            End Date
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>
                            {new Date(program.end_date).toLocaleDateString()}
                          </Typography>
                        </Box>
                      </Stack>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Typography variant="caption" color={theme.textLight} gutterBottom>
                        Completion Progress
                      </Typography>
                      <Typography variant="h4" fontWeight={700} color={theme.primary} gutterBottom>
                        {completionRate}%
                      </Typography>
                      <ProgressBar>
                        <ProgressFill progress={completionRate} />
                      </ProgressBar>
                    </Grid>
                  </Grid>
                </CardContent>
              </HeaderCard>

              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}>
                  <StatsCard>
                    <Typography variant="h4" fontWeight={700} color={theme.primary}>
                      {stats.total}
                    </Typography>
                    <Typography variant="body2" color={theme.textSecondary}>
                      Total Beneficiaries
                    </Typography>
                  </StatsCard>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <StatsCard>
                    <Typography variant="h4" fontWeight={700} color={theme.success}>
                      {stats.distributed}
                    </Typography>
                    <Typography variant="body2" color={theme.textSecondary}>
                      Distributed
                    </Typography>
                  </StatsCard>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <StatsCard>
                    <Typography variant="h4" fontWeight={700} color={theme.warning}>
                      {stats.pending}
                    </Typography>
                    <Typography variant="body2" color={theme.textSecondary}>
                      Pending
                    </Typography>
                  </StatsCard>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <StatsCard>
                    <Typography variant="h4" fontWeight={700} color={theme.error}>
                      {stats.unclaimed}
                    </Typography>
                    <Typography variant="body2" color={theme.textSecondary}>
                      Unclaimed
                    </Typography>
                  </StatsCard>
                </Grid>
                {stats.damaged > 0 && (
                  <Grid item xs={6} sm={3}>
                    <StatsCard>
                      <Typography variant="h4" fontWeight={700} color={theme.error}>
                        {stats.damaged}
                      </Typography>
                      <Typography variant="body2" color={theme.textSecondary}>
                        Damaged Items
                      </Typography>
                    </StatsCard>
                  </Grid>
                )}
              </Grid>

              <SearchField
                fullWidth
                placeholder="Search by name, RSBSA, contact, or barangay..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: theme.textLight }} />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 3 }}
              />

              <Box>
                {filteredBeneficiaries.length === 0 ? (
                  <Alert severity="info">No beneficiaries found</Alert>
                ) : (
                  filteredBeneficiaries.map((beneficiary) => {
                    const allDistributed = beneficiary.items?.every(i => i.status === 'distributed');
                    const hasUnclaimed = beneficiary.items?.some(i => i.status === 'unclaimed');
                    const hasDamaged = beneficiary.items?.some(i => i.status === 'damaged');
                    const statusColor = allDistributed 
                      ? theme.success 
                      : hasDamaged 
                        ? theme.error 
                        : hasUnclaimed 
                          ? theme.error 
                          : theme.warning;

                    return (
                      <BeneficiaryCard key={beneficiary.id} statuscolor={statusColor}>
                        <CardContent>
                          <Box
                            onClick={() => toggleBeneficiary(beneficiary.id)}
                            sx={{ cursor: 'pointer' }}
                          >
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Box flex={1}>
                                <Typography variant="h6" fontWeight={600} gutterBottom>
                                  {beneficiary.full_name}
                                </Typography>
                                <Stack direction="row" spacing={2} flexWrap="wrap">
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <Assignment sx={{ fontSize: 16, color: theme.textLight }} />
                                    <Typography variant="body2" color={theme.textSecondary}>
                                      {beneficiary.rsbsa_number}
                                    </Typography>
                                  </Stack>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <Phone sx={{ fontSize: 16, color: theme.textLight }} />
                                    <Typography variant="body2" color={theme.textSecondary}>
                                      {beneficiary.contact_number}
                                    </Typography>
                                  </Stack>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <LocationOn sx={{ fontSize: 16, color: theme.textLight }} />
                                    <Typography variant="body2" color={theme.textSecondary}>
                                      {beneficiary.barangay}
                                    </Typography>
                                  </Stack>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <PackageIcon sx={{ fontSize: 16, color: theme.textLight }} />
                                    <Typography variant="body2" color={theme.textSecondary}>
                                      {beneficiary.items?.length || 0} items
                                    </Typography>
                                  </Stack>
                                </Stack>
                              </Box>
                              <IconButton
                                sx={{
                                  transform: expandedBeneficiary[beneficiary.id] ? 'rotate(180deg)' : 'rotate(0deg)',
                                  transition: 'transform 0.3s',
                                }}
                              >
                                <ExpandMoreIcon />
                              </IconButton>
                            </Stack>
                          </Box>

                          <Collapse in={expandedBeneficiary[beneficiary.id]} timeout="auto" unmountOnExit>
                            <Divider sx={{ my: 2 }} />
                            <Box>
                              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                                Allocated Items
                              </Typography>
                              {beneficiary.items?.map((item) => {
                                    const isDamaged = item.status === 'damaged';
                                    return (
                                      <Box key={item.id}>
                                        <ItemRow
                                          isexpanded={expandedItem[item.id] ? 1 : 0}
                                          onClick={() => toggleItem(item.id)}
                                          sx={{
                                            ...(isDamaged && {
                                              borderLeft: `4px solid ${theme.error}`,
                                              backgroundColor: theme.errorLight + '20',
                                            })
                                          }}
                                        >
                                          <Box flex={1}>
                                            <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                                              <Typography variant="body2" fontWeight={600}>
                                                {item.item_name}
                                              </Typography>
                                              {isDamaged && (
                                                <Chip
                                                  label="DAMAGED"
                                                  size="small"
                                                  sx={{
                                                    height: 20,
                                                    fontSize: '0.65rem',
                                                    backgroundColor: theme.error,
                                                    color: '#fff',
                                                    fontWeight: 700,
                                                  }}
                                                />
                                              )}
                                            </Stack>
                                            <Typography variant="caption" color={theme.textSecondary}>
                                              Qty: {item.quantity} {item.unit} • Batch: {item.batch_number}
                                            </Typography>
                                            {isDamaged && item.remarks && (
                                              <Typography 
                                                variant="caption" 
                                                color={theme.error}
                                                sx={{ 
                                                  display: 'block', 
                                                  mt: 0.5,
                                                  fontStyle: 'italic'
                                                }}
                                              >
                                                {item.remarks.length > 100 
                                                  ? item.remarks.substring(0, 100) + '...' 
                                                  : item.remarks}
                                              </Typography>
                                            )}
                                          </Box>
                                          <Stack direction="row" spacing={1} alignItems="center">
                                            <Chip
                                              label={getStatusConfig(item.status).label}
                                              size="small"
                                              sx={{
                                                backgroundColor: getStatusConfig(item.status).bgColor,
                                                color: getStatusConfig(item.status).color,
                                                fontWeight: 600,
                                              }}
                                            />
                                            <IconButton size="small">
                                              <ExpandMoreIcon
                                                sx={{
                                                  transform: expandedItem[item.id] ? 'rotate(180deg)' : 'rotate(0deg)',
                                                  transition: 'transform 0.3s',
                                                }}
                                              />
                                            </IconButton>
                                          </Stack>
                                        </ItemRow>

                                        <Collapse in={expandedItem[item.id]} timeout="auto" unmountOnExit>
                                          <Box sx={{ pl: 4, pr: 2, pb: 2 }}>
                                            <ItemMovementTimeline
                                              itemId={item.id}
                                              itemTimelines={itemTimelines}
                                              timelineLoading={timelineLoading}
                                            />
                                          </Box>
                                        </Collapse>
                                      </Box>
                                    );
                                  })}
                            </Box>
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

        <DialogActions sx={{ 
          p: 3, 
          borderTop: `1px solid ${theme.border}`,
          justifyContent: 'space-between'
        }}>
          <Button onClick={onClose} sx={{ color: theme.textSecondary }}>
            Close
          </Button>
          {/* FIXED: This button will now appear for all ongoing programs */}
          {canCompleteProgram && (
            <Button
              variant="contained"
              sx={{
                backgroundColor: theme.primary,
                '&:hover': { backgroundColor: '#1f3a0e' },
              }}
              onClick={() => setConfirmDialogOpen(true)}
            >
              Complete Program
            </Button>
          )}
        </DialogActions>
      </StyledDialog>

      <Dialog
        open={confirmDialogOpen}
        onClose={() => !completingProgram && setConfirmDialogOpen(false)}
      >
        <DialogTitle>Complete Program?</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to mark this program as completed? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialogOpen(false)} disabled={completingProgram}>
            Cancel
          </Button>
          <Button
            onClick={handleCompleteProgram}
            variant="contained"
            disabled={completingProgram}
            sx={{
              backgroundColor: theme.primary,
              '&:hover': { backgroundColor: '#1f3a0e' },
            }}
          >
            {completingProgram ? <CircularProgress size={20} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default ProgramDetailsModal;