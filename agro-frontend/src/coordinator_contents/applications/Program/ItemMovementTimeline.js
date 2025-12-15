/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Stack,
  Divider,
  Chip,
  Modal,
  IconButton
} from '@mui/material';
import {
  CheckCircle,
  LocalShipping,
  KeyboardReturn,
  ErrorOutline,
  CancelOutlined,
  WarningAmber,
  VerifiedUser,
  InfoOutlined,
  Inventory,
  Inventory2,
  AccessTime,
  Home,
  Close as CloseIcon,
  CheckCircleOutline
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';

// Color palette
const theme = {
  primary: '#2d5016',
  border: '#e5e7eb',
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
const TimelineContainer = styled(Box)(() => ({
  position: 'relative',
  paddingLeft: '40px',
  marginTop: '16px',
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
  marginBottom: '20px',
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
  padding: '14px',
  transition: 'all 0.3s ease',
  boxShadow: isactive ? '0 4px 12px rgba(0,0,0,0.08)' : 'none',
  '&:hover': {
    transform: 'translateX(4px)',
    boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
  },
}));

const ProofImage = styled('img')({
  width: '100%',
  height: '100px',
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

// Status configurations
const getStatusConfig = (status) => {
  const configs = {
    allocated: { 
      icon: <Inventory sx={{ fontSize: 14 }} />, 
      color: theme.info, 
      label: 'Stock Allocated'
    },
    approved_ready: { 
      icon: <CheckCircleOutline sx={{ fontSize: 14 }} />, 
      color: theme.success, 
      label: 'Approved & Ready'
    },
    packed: { 
      icon: <Inventory2 sx={{ fontSize: 14 }} />, 
      color: theme.info, 
      label: 'Packed'
    },
    out_for_delivery: { 
      icon: <LocalShipping sx={{ fontSize: 14 }} />, 
      color: theme.info, 
      label: 'Out for Delivery'
    },
    delivered: { 
      icon: <CheckCircle sx={{ fontSize: 14 }} />, 
      color: theme.success, 
      label: 'Delivered'
    },
    distributed: { 
      icon: <CheckCircle sx={{ fontSize: 14 }} />, 
      color: theme.success, 
      label: 'Delivered'
    },
    returned: { 
      icon: <KeyboardReturn sx={{ fontSize: 14 }} />, 
      color: theme.warning, 
      label: 'Returned'
    },
    unclaimed: { 
      icon: <ErrorOutline sx={{ fontSize: 14 }} />, 
      color: theme.error, 
      label: 'Unclaimed'
    },
    returning_to_stock_room: { 
      icon: <WarningAmber sx={{ fontSize: 14 }} />, 
      color: theme.warning, 
      label: 'Returning to Stock'
    },
    stock_room_verified: { 
      icon: <VerifiedUser sx={{ fontSize: 14 }} />, 
      color: theme.success, 
      label: 'Stock Verified'
    },
    cancelled: { 
      icon: <CancelOutlined sx={{ fontSize: 14 }} />, 
      color: theme.error, 
      label: 'Cancelled'
    },
  };
  return configs[status] || { 
    icon: <InfoOutlined sx={{ fontSize: 14 }} />, 
    color: theme.textSecondary, 
    label: status?.replace(/_/g, ' ').toUpperCase() || 'Unknown'
  };
};

const ItemMovementTimeline = ({ itemTrail, loading, error }) => {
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

  if (loading) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" py={6}>
        <CircularProgress size={32} sx={{ color: theme.primary, mb: 1.5 }} />
        <Typography variant="body2" color={theme.textSecondary}>Loading timeline...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert 
        severity="error" 
        sx={{ 
          borderRadius: 2, 
          border: `1px solid ${theme.error}`,
        }}
      >
        {error}
      </Alert>
    );
  }

  if (!itemTrail || (!itemTrail.timeline && !itemTrail.error)) {
    return (
      <Alert severity="info" sx={{ borderRadius: 2 }}>
        No timeline data available
      </Alert>
    );
  }

  // Handle both statistics and flow_statistics (for backward compatibility)
  const stats = itemTrail.statistics || itemTrail.flow_statistics || {};
  const isCancelled = stats.is_cancelled;
  const isVerifiedReturn = stats.is_verified_return;

  return (
    <Box>
      {/* Cancellation Banner */}
      {isCancelled && (
        <Alert 
          severity={isVerifiedReturn ? "success" : "warning"}
          sx={{ 
            mb: 2,
            borderRadius: 2,
            fontSize: '0.875rem'
          }}
        >
          {isVerifiedReturn 
            ? "✅ Item cancelled and returned to stock"
            : "⚠️ Item cancelled, awaiting verification"}
        </Alert>
      )}

      {/* Timeline Header */}
      <Stack direction="row" spacing={1} alignItems="center" mb={2}>
        <AccessTime sx={{ color: theme.textLight, fontSize: 18 }} />
        <Typography variant="subtitle2" fontWeight={600} color={theme.textPrimary}>
          Movement History ({itemTrail.timeline?.length || 0} events)
        </Typography>
      </Stack>

      {/* Timeline Events */}
      {itemTrail.timeline && itemTrail.timeline.length > 0 ? (
        <TimelineContainer>
          {[...itemTrail.timeline]
            .sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at))
            .map((event, index) => {
            const eventConfig = getStatusConfig(event.movement_status);
            const isLatest = index === 0;
            const isCompleted = ['delivered', 'distributed', 'stock_room_verified'].includes(event.movement_status);

            return (
              <TimelineItem key={event.id || index}>
                <TimelineIconWrapper 
                  iconcolor={eventConfig.color}
                  pulse={isLatest && !isCompleted}
                >
                  {eventConfig.icon}
                </TimelineIconWrapper>
                <TimelineCard 
                  bordercolor={eventConfig.color}
                  isactive={isLatest ? 1 : 0}
                >
                  {/* Event Header */}
                  <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1} flexWrap="wrap" gap={1}>
                    <Box>
                      <Typography variant="body2" fontWeight={600} color={theme.textPrimary}>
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
                          height: 18
                        }} 
                      />
                    )}
                  </Stack>

                  {/* Batch & Location */}
                  <Stack direction="row" spacing={1} mb={1} flexWrap="wrap">
                    {event.batch_number && (
                      <Chip 
                        label={`Batch: ${event.batch_number}`} 
                        size="small" 
                        variant="outlined"
                        sx={{ fontSize: '0.7rem', height: 22 }}
                      />
                    )}
                    {event.current_location && (
                      <Chip 
                        icon={<Home sx={{ fontSize: 12 }} />}
                        label={event.current_location} 
                        size="small" 
                        variant="outlined"
                        sx={{ fontSize: '0.7rem', height: 22 }}
                      />
                    )}
                  </Stack>

                  {/* Remarks */}
                  {event.remarks && (
                    <Box
                      sx={{
                        p: 1.5,
                        mb: 1,
                        backgroundColor: theme.bgLight,
                        borderRadius: 1.5,
                        borderLeft: `3px solid ${eventConfig.color}`,
                      }}
                    >
                      <Typography 
                        variant="caption" 
                        color={theme.textPrimary}
                        sx={{ fontStyle: 'italic' }}
                      >
                        {event.remarks}
                      </Typography>
                    </Box>
                  )}

                  {/* Photo */}
                  {event.photo_url && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" display="block" gutterBottom fontWeight={600} color={theme.textSecondary}>
                        📸 Photo
                      </Typography>
                      <ProofImage
                        src={event.photo_url}
                        alt="Proof"
                        onClick={() => handleImageClick(event.photo_url)}
                      />
                    </Box>
                  )}

                    {/* Meta Info */}
                    <Divider sx={{ my: 1, borderColor: theme.border }} />
                    <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1}>
                      <Typography variant="caption" color={theme.textSecondary}>
                        By: {event.transacted_by?.name || event.transacted_by || 'System'}
                        {event.transacted_by?.role && (
                          <span style={{ marginLeft: '4px', color: theme.textLight }}>
                            ({event.transacted_by.role})
                          </span>
                        )}
                      </Typography>
                      {event.approved_by && (
                        <Typography variant="caption" color={theme.success}>
                          ✅ {event.approved_by?.name || event.approved_by}
                        </Typography>
                      )}
                    </Stack>
                </TimelineCard>
              </TimelineItem>
            );
          })}
        </TimelineContainer>
      ) : (
        <Alert 
          severity="info" 
          sx={{ 
            borderRadius: 2, 
            border: `1px solid ${theme.info}`,
          }}
        >
          No movement history yet
        </Alert>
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

export default ItemMovementTimeline;