/* eslint-disable no-unused-vars */
import { useEffect, useState, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';
import { CircularProgress, Box, Alert, Typography, Snackbar } from '@mui/material';
import ServiceEventsTable from './ServiceEventsTable';
import ServiceEventDetailsModal from './ServiceEventDetailsModal';
import { useNotifications } from '../../../contexts/NotificationContext';
import PropTypes from 'prop-types';

function ServiceEvents({ user }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Notification context
  const { addNotification } = useNotifications();

  // Notification state
  const [notification, setNotification] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // Show notification helper
  const showNotification = useCallback((message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  }, []);

  const handleCloseNotification = useCallback(() => {
    setNotification(prev => ({ ...prev, open: false }));
  }, []);

  // Fetch service events
  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data } = await axiosInstance.get('/api/service-events');
      const eventData = data?.data || data || [];
      setEvents(eventData);
    } catch (err) {
      console.error('Error fetching service events:', err);
      const errorMessage =
        err.response?.data?.message || 'Unable to load service events.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  // Schedule event
  const handleScheduleEvent = useCallback(
    async (eventId) => {
      if (!eventId) {
        showNotification('No event ID provided', 'error');
        return;
      }

      try {
        const response = await axiosInstance.post(`/api/service-events/${eventId}/mark-scheduled`);
        showNotification(response.data?.message || 'Event scheduled successfully!', 'success');

        // Update local state
        setEvents(prev =>
          prev.map(e => (e.id === eventId ? { ...e, status: 'scheduled' } : e))
        );

        if (selectedEvent?.id === eventId) {
          setSelectedEvent(prev => ({ ...prev, status: 'scheduled' }));
        }

        // Refresh to get updated data
        fetchEvents();
      } catch (error) {
        console.error('Error scheduling event:', error);
        const errorMessage =
          error.response?.data?.message || error.response?.data?.error || 'Failed to schedule event.';
        showNotification(errorMessage, 'error');
      }
    },
    [selectedEvent, showNotification, fetchEvents]
  );

  // Complete event
  const handleCompleteEvent = useCallback(
    async (eventId) => {
      if (!eventId) {
        showNotification('No event ID provided', 'error');
        return;
      }

      try {
        const response = await axiosInstance.post(`/api/service-events/${eventId}/mark-completed`);
        showNotification(response.data?.message || 'Event marked as completed!', 'success');

        // Update local state
        setEvents(prev =>
          prev.map(e => (e.id === eventId ? { ...e, status: 'completed' } : e))
        );

        if (selectedEvent?.id === eventId) {
          setSelectedEvent(prev => ({ ...prev, status: 'completed' }));
        }

        // Refresh to get updated data
        fetchEvents();
      } catch (error) {
        console.error('Error completing event:', error);
        const errorMessage =
          error.response?.data?.message || error.response?.data?.error || 'Failed to complete event.';
        showNotification(errorMessage, 'error');
      }
    },
    [selectedEvent, showNotification, fetchEvents]
  );

  // Cancel event
  const handleCancelEvent = useCallback(
    async (eventId, cancellationReason) => {
      if (!eventId) {
        showNotification('No event ID provided', 'error');
        return;
      }
      if (!cancellationReason) {
        showNotification('Cancellation reason is required', 'error');
        return;
      }

      try {
        const response = await axiosInstance.post(`/api/service-events/${eventId}/cancel`, {
          cancellation_reason: cancellationReason
        });
        showNotification(response.data?.message || 'Event cancelled successfully!', 'success');

        // Update local state
        setEvents(prev =>
          prev.map(e => (e.id === eventId ? { ...e, status: 'cancelled' } : e))
        );

        if (selectedEvent?.id === eventId) {
          setSelectedEvent(prev => ({ ...prev, status: 'cancelled' }));
        }

        // Refresh to get updated data
        fetchEvents();
      } catch (error) {
        console.error('Error cancelling event:', error);
        const errorMessage =
          error.response?.data?.message || error.response?.data?.error || 'Failed to cancel event.';
        showNotification(errorMessage, 'error');
      }
    },
    [selectedEvent, showNotification, fetchEvents]
  );

  // Modal handlers
  const handleViewEvent = useCallback((event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedEvent(null);
  }, []);

  // Load events on mount
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Loading state
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px" flexDirection="column" gap={2}>
        <CircularProgress size={40} sx={{ color: '#3B82F6' }} />
        <Typography variant="body2" sx={{ color: '#6B7280' }}>
          Loading service events...
        </Typography>
      </Box>
    );
  }

  // Error state
  if (error) {
    return (
      <Alert severity="error" sx={{ borderRadius: 2 }}>
        <Typography variant="body1" sx={{ fontWeight: 500 }}>
          {error}
        </Typography>
        <Typography variant="body2" sx={{ color: '#6B7280' }}>
          Please try refreshing the page or contact support if the problem persists.
        </Typography>
      </Alert>
    );
  }

  return (
    <>
      <ServiceEventsTable
        events={events}
        onViewEvent={handleViewEvent}
      />

      <ServiceEventDetailsModal
        open={isModalOpen}
        onClose={handleCloseModal}
        event={selectedEvent}
        onScheduleEvent={handleScheduleEvent}
        onCompleteEvent={handleCompleteEvent}
        onCancelEvent={handleCancelEvent}
        user={user}
      />

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseNotification} severity={notification.severity} variant="filled" sx={{ width: '100%' }}>
          {notification.message}
        </Alert>
      </Snackbar>
    </>
  );
}

ServiceEvents.propTypes = {
  user: PropTypes.object.isRequired,
};

export default ServiceEvents;