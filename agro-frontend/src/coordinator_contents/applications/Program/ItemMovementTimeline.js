/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Grid,
  Stack,
  Divider,
  Paper,
  Chip,
  Stepper,
  Step,
  StepLabel,
  StepConnector,
  Modal,
  IconButton
} from '@mui/material';
import {
  CheckCircle,
  LocalShipping,
  KeyboardReturn,
  ErrorOutline,
  CancelOutlined,
  ReportProblemOutlined,
  Schedule,
  InfoOutlined,
  Inventory,
  Inventory2,
  AccessTime,
  Home,
  Timeline as TimelineIcon,
  Close as CloseIcon,
  CheckCircleOutline
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';

// Enhanced color palette
const theme = {
  primary: '#2d5016',
  primaryLight: '#4a7c2a',
  border: '#e5e7eb',
  borderDark: '#d1d5db',
  success: '#10b981',
  successLight: '#d1fae5',
  warning: '#f59e0b',
  warningLight: '#fef3c7',
  error: '#ef4444',
  errorLight: '#fee2e2',
  info: '#3b82f6',
  infoLight: '#dbeafe',
  textPrimary: '#111827',
  textSecondary: '#6b7280',
  textLight: '#9ca3af',
  bg: '#ffffff',
  bgLight: '#f9fafb'
};

// Enhanced Styled Components
const StatusCard = styled(Paper)(({ statuscolor }) => ({
  padding: '20px',
  borderRadius: 12,
  background: `linear-gradient(135deg, ${statuscolor}15 0%, ${statuscolor}05 100%)`,
  border: `2px solid ${statuscolor}40`,
  marginBottom: 24,
}));

const ProgressTracker = styled(Box)({
  marginBottom: 32,
  padding: '24px',
  backgroundColor: theme.bgLight,
  borderRadius: 12,
  border: `1px solid ${theme.border}`,
});

const CustomStepConnector = styled(StepConnector)(() => ({
  '& .MuiStepConnector-line': {
    borderColor: theme.border,
    borderTopWidth: 3,
    borderRadius: 1,
  },
}));

const TimelineContainer = styled(Box)(() => ({
  position: 'relative',
  paddingLeft: '40px',
  marginTop: '24px',
  '&::before': {
    content: '""',
    position: 'absolute',
    left: '19px',
    top: 0,
    bottom: 0,
    width: '3px',
    background: `linear-gradient(180deg, ${theme.primary}40 0%, ${theme.border} 100%)`,
    borderRadius: 2,
  },
}));

const TimelineItem = styled(Box)({
  position: 'relative',
  marginBottom: '24px',
  '&:last-child': {
    marginBottom: 0,
  },
});

const TimelineIconWrapper = styled(Box)(({ iconcolor, pulse }) => ({
  position: 'absolute',
  left: '-28px',
  top: '6px',
  width: '24px',
  height: '24px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '6px',
  backgroundColor: iconcolor,
  color: '#ffffff',
  zIndex: 1,
  boxShadow: `0 0 0 4px ${iconcolor}20`,
  animation: pulse ? 'pulse 2s infinite' : 'none',
  '@keyframes pulse': {
    '0%, 100%': {
      boxShadow: `0 0 0 0 ${iconcolor}40`,
    },
    '50%': {
      boxShadow: `0 0 0 8px ${iconcolor}10`,
    },
  },
}));

const TimelineCard = styled(Box)(({ bordercolor, isactive }) => ({
  backgroundColor: isactive ? '#ffffff' : theme.bgLight,
  border: `2px solid ${bordercolor || theme.border}`,
  borderRadius: 12,
  padding: '16px',
  transition: 'all 0.3s ease',
  boxShadow: isactive ? '0 4px 12px rgba(0,0,0,0.08)' : 'none',
  '&:hover': {
    transform: 'translateX(4px)',
    boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
  },
}));

const ProofImage = styled('img')({
  width: '100%',
  height: '120px',
  objectFit: 'cover',
  borderRadius: 8,
  cursor: 'pointer',
  border: `2px solid ${theme.border}`,
  transition: 'all 0.2s ease',
  '&:hover': {
    transform: 'scale(1.05)',
    borderColor: theme.primary,
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
  },
});

const ModalImage = styled('img')({
  maxWidth: '90vw',
  maxHeight: '90vh',
  borderRadius: 8,
  boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
});

// Status configurations with icons
const getStatusConfig = (status) => {
  const configs = {
    allocated: { 
      icon: <Inventory sx={{ fontSize: 16 }} />, 
      color: theme.info, 
      label: 'Allocated',
      stepIcon: <Inventory sx={{ fontSize: 18 }} />
    },
    packed: { 
      icon: <Inventory2 sx={{ fontSize: 16 }} />, 
      color: theme.info, 
      label: 'Packed',
      stepIcon: <Inventory2 sx={{ fontSize: 18 }} />
    },
    out_for_delivery: { 
      icon: <LocalShipping sx={{ fontSize: 16 }} />, 
      color: theme.info, 
      label: 'Out for Delivery',
      stepIcon: <LocalShipping sx={{ fontSize: 18 }} />
    },
    delivered: { 
      icon: <CheckCircle sx={{ fontSize: 16 }} />, 
      color: theme.success, 
      label: 'Delivered',
      stepIcon: <CheckCircle sx={{ fontSize: 18 }} />
    },
    distributed: { 
      icon: <CheckCircle sx={{ fontSize: 16 }} />, 
      color: theme.success, 
      label: 'Delivered',  // Changed label to "Delivered" instead of "Distributed"
      stepIcon: <CheckCircle sx={{ fontSize: 18 }} />
    },
    returned: { 
      icon: <KeyboardReturn sx={{ fontSize: 16 }} />, 
      color: theme.warning, 
      label: 'Returned'
    },
    unclaimed: { 
      icon: <ErrorOutline sx={{ fontSize: 16 }} />, 
      color: theme.error, 
      label: 'Unclaimed'
    },
    cancelled: { 
      icon: <CancelOutlined sx={{ fontSize: 16 }} />, 
      color: theme.error, 
      label: 'Cancelled'
    },
    damaged: { 
      icon: <ReportProblemOutlined sx={{ fontSize: 16 }} />, 
      color: theme.error, 
      label: 'Damaged'
    },
    rescheduled: { 
      icon: <Schedule sx={{ fontSize: 16 }} />, 
      color: theme.warning, 
      label: 'Rescheduled'
    },
  };
  return configs[status] || { 
    icon: <InfoOutlined sx={{ fontSize: 16 }} />, 
    color: theme.textSecondary, 
    label: status
  };
};

const ItemTimeline = ({ itemTrail, loading, error }) => {
  const [modalImage, setModalImage] = useState(null);

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const handleImageClick = (url) => {
    setModalImage(url);
  };

  const getCurrentStatus = () => {
    if (!itemTrail?.timeline || itemTrail.timeline.length === 0) return null;
    // Get the most recent status (highest priority status)
    // Priority: distributed > delivered > out_for_delivery > packed > allocated
    const statusPriority = {
      'distributed': 5,
      'delivered': 4,
      'out_for_delivery': 3,
      'packed': 2,
      'allocated': 1,
      'returned': 0,
      'unclaimed': 0,
      'cancelled': 0,
      'damaged': 0,
      'rescheduled': 0
    };
    
    let currentStatus = itemTrail.timeline[0];
    let highestPriority = statusPriority[currentStatus.movement_status] || 0;
    
    itemTrail.timeline.forEach(event => {
      const priority = statusPriority[event.movement_status] || 0;
      if (priority > highestPriority) {
        currentStatus = event;
        highestPriority = priority;
      }
    });
    
    return currentStatus;
  };

  const getProgressSteps = () => {
    const stepStatuses = ['allocated', 'packed', 'out_for_delivery', 'delivered'];
    const timeline = itemTrail?.timeline || [];
    
    const statusMap = {
      'allocated': 0,
      'packed': 1,
      'out_for_delivery': 2,
      'delivered': 3,
      'distributed': 3  // Map distributed to delivered step
    };

    let currentStep = -1;
    timeline.forEach(event => {
      const stepIndex = statusMap[event.movement_status];
      if (stepIndex !== undefined && stepIndex > currentStep) {
        currentStep = stepIndex;
      }
    });

    return { stepStatuses, currentStep };
  };

  if (loading) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" py={8}>
        <CircularProgress size={40} sx={{ color: theme.primary, mb: 2 }} />
        <Typography variant="body2" color={theme.textSecondary}>Loading timeline...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert 
        severity="error" 
        sx={{ 
          borderRadius: 3, 
          border: `1px solid ${theme.error}`,
          '& .MuiAlert-icon': { color: theme.error }
        }}
      >
        {error}
      </Alert>
    );
  }

  if (!itemTrail) {
    return null;
  }

  const currentStatus = getCurrentStatus();
  const statusConfig = currentStatus ? getStatusConfig(currentStatus.movement_status) : null;
  const { stepStatuses, currentStep } = getProgressSteps();

  return (
    <Box>
      {/* Current Status Card */}
      {statusConfig && (
        <StatusCard statuscolor={statusConfig.color} elevation={0}>
          <Stack spacing={2}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 2,
                    backgroundColor: `${statusConfig.color}20`,
                    color: statusConfig.color,
                  }}
                >
                  {statusConfig.icon}
                </Box>
                <Box>
                  <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                    Current Status
                  </Typography>
                  <Typography variant="h6" fontWeight={700} color={theme.textPrimary}>
                    {statusConfig.label}
                  </Typography>
                </Box>
              </Stack>
              <Chip
                label={formatTimeAgo(currentStatus.occurred_at)}
                size="small"
                sx={{
                  backgroundColor: `${statusConfig.color}20`,
                  color: statusConfig.color,
                  fontWeight: 600,
                  border: `1px solid ${statusConfig.color}30`
                }}
              />
            </Stack>

            {currentStatus.current_location && (
              <Stack direction="row" alignItems="center" spacing={1}>
                <Home sx={{ fontSize: 18, color: theme.textSecondary }} />
                <Typography variant="body2" color={theme.textSecondary}>
                  {currentStatus.current_location}
                </Typography>
              </Stack>
            )}
          </Stack>
        </StatusCard>
      )}

      {/* Progress Tracker with Icons */}
      <ProgressTracker>
        <Stack direction="row" spacing={1} alignItems="center" mb={3}>
          <TimelineIcon sx={{ color: theme.primary, fontSize: 20 }} />
          <Typography variant="subtitle2" fontWeight={700} color={theme.textPrimary}>
            Delivery Progress
          </Typography>
        </Stack>
        
        <Stepper activeStep={currentStep} connector={<CustomStepConnector />}>
          {stepStatuses.map((status, index) => {
            const config = getStatusConfig(status);
            const isCompleted = index <= currentStep;
            const isActive = index === currentStep;
            
            return (
              <Step key={status}>
                <StepLabel
                  StepIconComponent={() => (
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isCompleted ? config.color : theme.bgLight,
                        border: `2px solid ${isCompleted ? config.color : theme.border}`,
                        color: isCompleted ? '#fff' : theme.textLight,
                        transition: 'all 0.3s ease',
                        transform: isActive ? 'scale(1.1)' : 'scale(1)',
                        boxShadow: isCompleted ? `0 0 0 4px ${config.color}20` : 'none',
                      }}
                    >
                      {config.stepIcon}
                    </Box>
                  )}
                >
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      fontWeight: isCompleted ? 600 : 400,
                      color: isCompleted ? theme.textPrimary : theme.textLight,
                      mt: 1,
                      display: 'block'
                    }}
                  >
                    {config.label}
                  </Typography>
                </StepLabel>
              </Step>
            );
          })}
        </Stepper>

        {itemTrail.distributed_at && (
          <Box 
            sx={{ 
              mt: 3,
              p: 1.5,
              backgroundColor: theme.successLight,
              borderRadius: 2,
              border: `1px solid ${theme.success}40`
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <CheckCircle sx={{ fontSize: 18, color: theme.success }} />
              <Typography variant="caption" fontWeight={600} color={theme.success}>
                Distributed on {formatDateTime(itemTrail.distributed_at)}
              </Typography>
            </Stack>
          </Box>
        )}
      </ProgressTracker>

      {/* Detailed Timeline with Icons */}
      <Box sx={{ mb: 3 }}>
        <Stack direction="row" spacing={1} alignItems="center" mb={2}>
          <AccessTime sx={{ color: theme.textLight, fontSize: 18 }} />
          <Typography variant="subtitle2" fontWeight={700} color={theme.textPrimary}>
            Activity History
          </Typography>
        </Stack>

        {itemTrail.timeline && itemTrail.timeline.length > 0 ? (
          <TimelineContainer>
            {[...itemTrail.timeline]
              .sort((a, b) => new Date(a.occurred_at) - new Date(b.occurred_at))
              .map((event, index, sortedArray) => {
              const eventConfig = getStatusConfig(event.movement_status);
              const isLatest = index === sortedArray.length - 1;
              const isCompleted = ['delivered', 'distributed'].includes(event.movement_status);

              return (
                <TimelineItem key={index}>
                  <TimelineIconWrapper 
                    iconcolor={eventConfig.color}
                    pulse={isLatest && !isCompleted}
                  >
                    {eventConfig.icon}
                  </TimelineIconWrapper>
                  <TimelineCard 
                    bordercolor={eventConfig.color}
                    isactive={isLatest}
                  >
                    {/* Event Header */}
                    <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5} flexWrap="wrap" gap={1}>
                      <Box>
                        <Typography variant="body2" fontWeight={700} color={theme.textPrimary}>
                          {eventConfig.label}
                        </Typography>
                        <Typography variant="caption" color={theme.textSecondary}>
                          {formatDateTime(event.occurred_at)}
                        </Typography>
                      </Box>
                      {isLatest && (
                        <Chip 
                          label="Latest" 
                          size="small" 
                          sx={{ 
                            backgroundColor: theme.primary,
                            color: '#fff',
                            fontWeight: 600,
                            fontSize: 10,
                            height: 20
                          }} 
                        />
                      )}
                    </Stack>

                    {/* Location */}
                    {event.current_location && (
                      <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                        <Home sx={{ fontSize: 16, color: theme.textLight }} />
                        <Typography variant="body2" color={theme.textSecondary}>
                          {event.current_location}
                        </Typography>
                      </Stack>
                    )}

                    {/* Remarks */}
                    {event.remarks && (
                      <Box
                        sx={{
                          p: 1.5,
                          mb: 1.5,
                          backgroundColor: theme.bgLight,
                          borderRadius: 2,
                          borderLeft: `3px solid ${eventConfig.color}`,
                        }}
                      >
                        <Typography 
                          variant="body2" 
                          color={theme.textPrimary}
                          fontStyle="italic"
                        >
                          "{event.remarks}"
                        </Typography>
                      </Box>
                    )}

                    {/* Photo */}
                    {event.photo_url && (
                      <Box sx={{ mt: 1.5 }}>
                        <Typography variant="caption" display="block" gutterBottom fontWeight={600} color={theme.textSecondary}>
                          Proof Photo
                        </Typography>
                        <ProofImage
                          src={event.photo_url}
                          alt="Movement Proof"
                          onClick={() => handleImageClick(event.photo_url)}
                        />
                      </Box>
                    )}

                    {/* Meta Info */}
                    <Divider sx={{ my: 1.5, borderColor: theme.border }} />
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: theme.textSecondary,
                        fontWeight: 600
                      }}
                    >
                      By: {event.transacted_by || 'System'}
                    </Typography>
                  </TimelineCard>
                </TimelineItem>
              );
            })}
          </TimelineContainer>
        ) : (
          <Alert 
            severity="info" 
            sx={{ 
              borderRadius: 3, 
              border: `1px solid ${theme.info}`,
              backgroundColor: theme.infoLight
            }}
          >
            No activity history available yet
          </Alert>
        )}
      </Box>

      {/* Final Proof Section */}
      {(itemTrail.photo_proof_url || itemTrail.signature_url) && (
        <Box sx={{ mt: 3, p: 3, backgroundColor: theme.bgLight, borderRadius: 3, border: `1px solid ${theme.border}` }}>
          <Typography 
            variant="subtitle2" 
            sx={{ 
              color: theme.textPrimary,
              fontWeight: 700,
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}
          >
            <CheckCircle sx={{ color: theme.success, fontSize: 18 }} />
            Final Distribution Proof
          </Typography>
          <Grid container spacing={2}>
            {itemTrail.photo_proof_url && (
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" display="block" gutterBottom fontWeight={600} color={theme.textSecondary}>
                  Photo Proof
                </Typography>
                <ProofImage
                  src={itemTrail.photo_proof_url}
                  alt="Distribution Proof"
                  onClick={() => handleImageClick(itemTrail.photo_proof_url)}
                />
              </Grid>
            )}
            {itemTrail.signature_url && (
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" display="block" gutterBottom fontWeight={600} color={theme.textSecondary}>
                  Recipient Signature
                </Typography>
                <ProofImage
                  src={itemTrail.signature_url}
                  alt="Signature"
                  onClick={() => handleImageClick(itemTrail.signature_url)}
                />
              </Grid>
            )}
          </Grid>
        </Box>
      )}

      {/* Image Modal */}
      <Modal
        open={!!modalImage}
        onClose={() => setModalImage(null)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box sx={{ position: 'relative', outline: 'none' }}>
          <IconButton
            onClick={() => setModalImage(null)}
            sx={{
              position: 'absolute',
              top: -50,
              right: -50,
              backgroundColor: 'rgba(255,255,255,0.9)',
              '&:hover': { backgroundColor: '#fff' }
            }}
          >
            <CloseIcon />
          </IconButton>
          {modalImage && <ModalImage src={modalImage} alt="Full size" />}
        </Box>
      </Modal>
    </Box>
  );
};

export default ItemTimeline;