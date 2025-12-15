/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  Divider,
  Chip,
  Avatar,
  Card,
  CardContent,
  Grid
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineOppositeContent
} from '@mui/lab';
import CloseIcon from '@mui/icons-material/Close';
import PersonIcon from '@mui/icons-material/Person';
import InventoryIcon from '@mui/icons-material/Inventory';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoIcon from '@mui/icons-material/Info';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';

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

const getActionIcon = (movementStatus) => {
  switch (movementStatus) {
    case 'out_for_delivery':
      return <LocalShippingIcon />;
    case 'delivered':
      return <CheckCircleIcon />;
    case 'returning_to_stock_room':
      return <AssignmentReturnIcon />;
    case 'stock_room_verified':
      return <CheckCircleIcon />;
    default:
      return <InfoIcon />;
  }
};

const getActionColor = (movementStatus) => {
  switch (movementStatus) {
    case 'out_for_delivery':
      return 'primary';
    case 'delivered':
      return 'success';
    case 'returning_to_stock_room':
      return 'warning';
    case 'stock_room_verified':
      return 'success';
    default:
      return 'grey';
  }
};

const ViewDetailsModal = ({ open, onClose, item, onVerify }) => {
  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2, maxHeight: '90vh' }
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" fontWeight="bold">
            Return Details
          </Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 3 }}>
        {/* Item Information Card */}
        <Card sx={{ mb: 3, bgcolor: 'primary.lighter', border: '1px solid', borderColor: 'primary.light' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                <InventoryIcon />
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  {item.item_name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Chip 
                    label={`${item.quantity} ${item.unit}`}
                    size="small"
                    color="primary"
                  />
                  <Chip 
                    label={`Status: ${item.status}`}
                    size="small"
                    variant="outlined"
                  />
                </Box>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* Beneficiary & Program Info */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <PersonIcon color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Beneficiary Information
                  </Typography>
                </Box>
                <Typography variant="body2" gutterBottom>
                  <strong>Name:</strong> {item.beneficiary?.name || '—'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>RSBSA:</strong> {item.beneficiary?.rsbsa_number || '—'}
                </Typography>
                <Typography variant="body2">
                  <strong>Barangay:</strong> {item.beneficiary?.barangay || '—'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <LocationOnIcon color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Program Information
                  </Typography>
                </Box>
                <Typography variant="body2" gutterBottom>
                  <strong>Program:</strong> {item.program?.title || '—'}
                </Typography>
                <Typography variant="body2">
                  <strong>Location:</strong> {item.program?.barangay || '—'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Cancellation Details */}
        <Card variant="outlined" sx={{ mb: 3, bgcolor: 'warning.lighter' }}>
          <CardContent>
            <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
              Cancellation Details
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Reason:</strong> {item.cancellation?.reason || 'Not specified'}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Cancelled By:</strong> {item.cancellation?.cancelled_by || 'Unknown'}
            </Typography>
            <Typography variant="body2" gutterBottom>
              <strong>Date:</strong> {formatDateTime(item.cancellation?.cancelled_at)}
            </Typography>
            
            {item.cancellation?.photo_url && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>
                  Cancellation Photo:
                </Typography>
                <Box 
                  component="img"
                  src={item.cancellation.photo_url}
                  alt="Cancellation proof"
                  sx={{
                    width: '100%',
                    maxWidth: 300,
                    height: 'auto',
                    borderRadius: 1,
                    mt: 1,
                    border: '2px solid',
                    borderColor: 'grey.300'
                  }}
                />
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Batch Information */}
        {item.batches && item.batches.length > 0 && (
          <Card variant="outlined" sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Batch Information
              </Typography>
              {item.batches.map((batch, index) => (
                <Box 
                  key={index}
                  sx={{ 
                    p: 1.5, 
                    bgcolor: 'grey.50', 
                    borderRadius: 1,
                    mb: 1
                  }}
                >
                  <Typography variant="body2">
                    <strong>Batch #{batch.batch_number}</strong>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Quantity: {batch.quantity} • Location: {batch.location}
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Timeline/History */}
        {item.history && item.history.timeline && item.history.timeline.length > 0 && (
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom sx={{ mb: 2 }}>
                Movement Timeline
              </Typography>
              <Timeline position="right">
                {item.history.timeline.map((event, index) => (
                  <TimelineItem key={event.id || index}>
                    <TimelineOppositeContent color="text.secondary" sx={{ flex: 0.3 }}>
                      <Typography variant="caption">
                        {formatDateTime(event.timestamp)}
                      </Typography>
                    </TimelineOppositeContent>
                    <TimelineSeparator>
                      <TimelineDot color={getActionColor(event.movement_status)}>
                        {getActionIcon(event.movement_status)}
                      </TimelineDot>
                      {index < item.history.timeline.length - 1 && <TimelineConnector />}
                    </TimelineSeparator>
                    <TimelineContent>
                      <Typography variant="body2" fontWeight="500">
                        {event.action}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        By: {event.person} {event.person_role && `(${event.person_role})`}
                      </Typography>
                      {event.location && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          📍 {event.location}
                        </Typography>
                      )}
                      {event.remarks && (
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                          {event.remarks}
                        </Typography>
                      )}
                    </TimelineContent>
                  </TimelineItem>
                ))}
              </Timeline>
            </CardContent>
          </Card>
        )}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button 
          onClick={onClose}
          variant="outlined"
        >
          Close
        </Button>
        {onVerify && item.status === 'cancelled' && (
          <Button 
            onClick={onVerify}
            variant="contained"
            color="success"
            startIcon={<CheckCircleIcon />}
          >
            Verify Return
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

ViewDetailsModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  item: PropTypes.object.isRequired,
  onVerify: PropTypes.func
};

export default ViewDetailsModal;