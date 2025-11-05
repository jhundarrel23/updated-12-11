/* eslint-disable no-alert */
import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { 
  Card, 
  CircularProgress, 
  Box, 
  Typography,
  Button,
  Alert
} from '@mui/material';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useServiceEvents } from './useServiceManagement';
import ServiceEventTable from './ServiceEventTable';
import ServiceEventHistoryTable from './ServiceEventHistoryTable';
import ServiceDetailsModal from './ServiceDetailsModal';

const ServiceList = forwardRef(({ onOperation, viewMode = 'active' }, ref) => {
  const [viewEvent, setViewEvent] = useState(null);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const { data: events, loading, error, refresh } = useServiceEvents();

  // Filter events based on viewMode prop
  useEffect(() => {
    if (events && events.length > 0) {
      if (viewMode === 'active') {
        // Active events: pending, ongoing, or scheduled
        setFilteredEvents(events.filter(e => 
          ['pending', 'ongoing', 'scheduled'].includes(e.status?.toLowerCase())
        ));
      } else if (viewMode === 'history') {
        // History: completed or cancelled
        setFilteredEvents(events.filter(e => 
          ['completed', 'cancelled'].includes(e.status?.toLowerCase())
        ));
      }
    } else {
      setFilteredEvents([]);
    }
  }, [events, viewMode]);

  useImperativeHandle(ref, () => ({
    refreshEvents: refresh
  }));

  const handleView = (event) => {
    setViewEvent(event);
  };

  const handleEdit = (event) => {
    if (event.status === 'completed') {
      onOperation?.('Cannot edit completed events', 'warning');
      return;
    }
    
    if (event.status === 'cancelled') {
      onOperation?.('Cannot edit cancelled events', 'warning');
      return;
    }
    
    setViewEvent(event);
  };

  const handleComplete = async (event) => {
    if (!['pending', 'scheduled'].includes(event.status?.toLowerCase())) {
      onOperation?.('Only pending or scheduled events can be completed', 'warning');
      return;
    }

    const confirmMessage = `Are you sure you want to complete "${event.catalog?.name}" at ${event.barangay}?\n\nThis will mark the event as completed.\n\nThis action cannot be undone.`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      const axiosInstance = (await import('../../../api/axiosInstance')).default;
      await axiosInstance.post(`/api/service-events/${event.id}/mark-completed`);
      onOperation?.(`Service event completed successfully`, 'success');
      refresh();
    } catch (error) {
      console.error('Error completing event:', error);
      onOperation?.(error.response?.data?.message || 'Failed to complete event', 'error');
    }
  };

  const handleDelete = async (event) => {
    if (event.status !== 'pending') {
      onOperation?.('Only pending events can be deleted', 'warning');
      return;
    }

    const confirmMessage = `Are you sure you want to delete "${event.catalog?.name}" at ${event.barangay}?\n\nThis action cannot be undone and will remove all associated beneficiaries and inventory items.`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      const axiosInstance = (await import('../../../api/axiosInstance')).default;
      await axiosInstance.delete(`/api/service-events/${event.id}`);
      onOperation?.(`Service event deleted successfully`, 'success');
      refresh();
    } catch (error) {
      console.error('Error deleting event:', error);
      onOperation?.(error.response?.data?.message || 'Failed to delete event', 'error');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
      onOperation?.('Events refreshed successfully', 'success');
    } catch (error) {
      onOperation?.('Failed to refresh events', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCloseModal = () => {
    setViewEvent(null);
  };

  const isHistoryView = viewMode === 'history';

  return (
    <>
      <Card>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" height={300}>
            <CircularProgress size={40} />
            <Typography variant="body2" sx={{ ml: 2 }}>
              Loading {isHistoryView ? 'event history' : 'active events'}...
            </Typography>
          </Box>
        ) : error ? (
          <Box p={3} textAlign="center">
            <Alert severity="error" icon={<AlertCircle size={20} />} sx={{ mb: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Error Loading Events
              </Typography>
              <Typography variant="body2">
                {error}
              </Typography>
            </Alert>
            <Button 
              variant="contained" 
              onClick={handleRefresh}
              disabled={refreshing}
              startIcon={refreshing ? <CircularProgress size={16} /> : <RefreshCw size={16} />}
              sx={{ mt: 2 }}
            >
              {refreshing ? 'Refreshing...' : 'Retry'}
            </Button>
          </Box>
        ) : isHistoryView ? (
          <ServiceEventHistoryTable 
            events={filteredEvents}
            onView={handleView}
            loading={loading}
            error={error}
          />
        ) : (
          <ServiceEventTable 
            events={filteredEvents}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onView={handleView}
            onComplete={handleComplete}
            loading={loading}
            error={error}
          />
        )}
      </Card>

      <ServiceDetailsModal
        open={!!viewEvent}
        onClose={handleCloseModal}
        event={viewEvent}
        onComplete={handleComplete}
        onRefresh={refresh}
        isHistoryView={isHistoryView}
        onOperation={onOperation}
      />
    </>
  );
});

ServiceList.displayName = 'ServiceList';

export default ServiceList;