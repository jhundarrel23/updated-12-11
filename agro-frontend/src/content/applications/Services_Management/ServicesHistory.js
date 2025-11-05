/* eslint-disable react/jsx-no-undef */
/* eslint-disable no-unused-vars */
import { useEffect, useState, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';
import { 
  CircularProgress, 
  Box, 
  Alert, 
  Typography, 
  Snackbar,
  TextField,
  MenuItem,
  Button,
  InputAdornment,
  Container,
  Divider,
} from '@mui/material';
import { Search, Download, Calendar, RefreshCw, ArrowLeft } from 'lucide-react';
import ServiceHistoryTable from './ServiceHistoryTable';
import ServiceHistorySummary from './ServicesHistorySummary';
import ServiceEventHistoryModal from './ServiceEventHistoryModal';
import { useNotifications } from '../../../contexts/NotificationContext'; 
import { useNavigate } from 'react-router-dom';
import PageTitleWrapper from 'src/components/PageTitleWrapper';
import Footer from 'src/components/Footer';
import PropTypes from 'prop-types';

function ServiceHistory({ user }) {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0
  });

  // Filters state
  const [filters, setFilters] = useState({
    status: '',
    search: '',
    date_from: '',
    date_to: '',
    sort_by: 'service_date',
    sort_order: 'desc',
    per_page: 10
  });

  const { addNotification } = useNotifications();

  const [notification, setNotification] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  const showNotification = useCallback((message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  }, []);

  const handleCloseNotification = useCallback(() => {
    setNotification(prev => ({ ...prev, open: false }));
  }, []);

  // Fetch service history
  const fetchHistory = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: page.toString(),
        per_page: filters.per_page.toString(),
        sort_by: filters.sort_by,
        sort_order: filters.sort_order
      });

      if (filters.status) params.append('status', filters.status);
      if (filters.search) params.append('search', filters.search);
      if (filters.date_from) params.append('date_from', filters.date_from);
      if (filters.date_to) params.append('date_to', filters.date_to);

      const { data } = await axiosInstance.get(`/api/service-events?${params.toString()}`);
      
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const historyEvents = (data?.data || []).filter(event => {
        const serviceDate = new Date(event.service_date);
        return event.status === 'cancelled' || 
               (event.status === 'completed' && serviceDate < thirtyDaysAgo);
      });

      setEvents(historyEvents);
      
      if (data.current_page) {
        setPagination({
          current_page: data.current_page,
          last_page: data.last_page,
          per_page: data.per_page,
          total: data.total
        });
      }
    } catch (err) {
      console.error('Error fetching service history:', err);
      const errorMessage = err.response?.data?.message || 'Unable to load service history.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [
    filters.status, 
    filters.search, 
    filters.date_from, 
    filters.date_to, 
    filters.per_page, 
    filters.sort_by, 
    filters.sort_order
  ]);

  const handleFilterChange = useCallback((field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSearch = useCallback(() => {
    fetchHistory(1);
  }, [fetchHistory]);

  const handleResetFilters = useCallback(() => {
    setFilters({
      status: '',
      search: '',
      date_from: '',
      date_to: '',
      sort_by: 'service_date',
      sort_order: 'desc',
      per_page: 10
    });
    setTimeout(() => fetchHistory(1), 0);
  }, [fetchHistory]);

  const handlePageChange = useCallback((newPage) => {
    fetchHistory(newPage);
  }, [fetchHistory]);

  const handleRowsPerPageChange = useCallback((newPerPage) => {
    setFilters(prev => ({ ...prev, per_page: newPerPage }));
    setTimeout(() => fetchHistory(1), 0);
  }, [fetchHistory]);

  const handleViewEvent = useCallback((event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedEvent(null);
  }, []);

  const handleExport = useCallback(() => {
    try {
      const csvContent = [
        ['Service Name', 'Sector', 'Location', 'Coordinator', 'Status', 'Service Date', 'Total Participants'],
        ...events.map(event => {
          const totalParticipants = (event.beneficiaries_count || 0) + (event.walk_ins_count || 0);
          
          return [
            event.catalog?.name || 'N/A',
            event.catalog?.sector?.name || 'N/A',
            event.barangay,
            `${event.coordinator?.fname || ''} ${event.coordinator?.lname || ''}`.trim() || 'N/A',
            event.status,
            new Date(event.service_date).toLocaleDateString(),
            totalParticipants
          ];
        })
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `service-history-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      showNotification('History exported successfully', 'success');
    } catch (error) {
      console.error('Export error:', error);
      showNotification('Failed to export history', 'error');
    }
  }, [events, showNotification]);

  useEffect(() => {
    fetchHistory(1);
  }, [fetchHistory]);

  const activeFilterCount = [
    filters.status,
    filters.search,
    filters.date_from,
    filters.date_to
  ].filter(Boolean).length;

  if (loading && events.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px" flexDirection="column" gap={2}>
        <CircularProgress size={40} sx={{ color: '#3B82F6' }} />
        <Typography variant="body2" sx={{ color: '#6B7280' }}>
          Loading service history...
        </Typography>
      </Box>
    );
  }

  if (error && events.length === 0) {
    return (
      <Container maxWidth="xl">
        <Alert severity="error" sx={{ borderRadius: 2, mb: 3 }}>
          <Typography variant="body1" sx={{ fontWeight: 500 }}>
            {error}
          </Typography>
        </Alert>
      </Container>
    );
  }

  return (
    <>
      <PageTitleWrapper>
        <Box display="flex" alignItems="center" gap={2} mb={2}>
          <Button
            startIcon={<ArrowLeft size={18} />}
            onClick={() => navigate(-1)}
            sx={{ 
              color: '#6B7280', 
              textTransform: 'none',
              '&:hover': {
                backgroundColor: 'rgba(107, 114, 128, 0.08)'
              }
            }}
          >
            Back
          </Button>
        </Box>

        <Typography variant="h3" sx={{ fontWeight: 600, mb: 1 }}>
          Service Events History
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Completed and cancelled service events
        </Typography>
      </PageTitleWrapper>

      <Container maxWidth="xl">
        {/* Summary Statistics */}
        <Box mb={4}>
          <ServiceHistorySummary 
            user={user}
            dateRange={
              filters.date_from || filters.date_to 
                ? { from: filters.date_from, to: filters.date_to }
                : null
            }
          />
        </Box>

        <Divider sx={{ mb: 4 }} />

        {/* Compact Filter Row */}
        <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search */}
          <TextField
            placeholder="Search by service or location..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} color="#6B7280" />
                </InputAdornment>
              )
            }}
            size="small"
            sx={{ 
              flexGrow: 1,
              minWidth: 300,
              maxWidth: 600,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2
              }
            }}
          />

          {/* Status */}
          <TextField
            select
            size="small"
            label="Status"
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            sx={{ 
              minWidth: 140,
              '& .MuiOutlinedInput-root': { borderRadius: 2 }
            }}
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
          </TextField>

          {/* Date From */}
          <TextField
            size="small"
            type="date"
            label="From Date"
            value={filters.date_from}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Calendar size={14} color="#6B7280" />
                </InputAdornment>
              )
            }}
            sx={{ 
              minWidth: 160,
              '& .MuiOutlinedInput-root': { borderRadius: 2 }
            }}
          />

          {/* Date To */}
          <TextField
            size="small"
            type="date"
            label="To Date"
            value={filters.date_to}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Calendar size={14} color="#6B7280" />
                </InputAdornment>
              )
            }}
            sx={{ 
              minWidth: 160,
              '& .MuiOutlinedInput-root': { borderRadius: 2 }
            }}
          />

          {/* Action Buttons */}
          <Button
            variant="contained"
            size="small"
            onClick={handleSearch}
            sx={{
              textTransform: 'none',
              borderRadius: 2,
              px: 2.5,
              fontWeight: 500
            }}
          >
            Search
          </Button>

          {activeFilterCount > 0 && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshCw size={14} />}
              onClick={handleResetFilters}
              sx={{
                textTransform: 'none',
                borderRadius: 2,
                px: 2,
                borderColor: '#E5E7EB',
                color: '#374151'
              }}
            >
              Reset ({activeFilterCount})
            </Button>
          )}

          <Button
            variant="outlined"
            size="small"
            startIcon={<Download size={14} />}
            onClick={handleExport}
            disabled={events.length === 0}
            sx={{
              textTransform: 'none',
              borderRadius: 2,
              px: 2,
              ml: 'auto'
            }}
          >
            Export CSV
          </Button>
        </Box>

        {/* Results Summary */}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2, ml: 1 }}>
          Showing {events.length} of {pagination.total} historical service events
        </Typography>

        {/* History Table */}
        <ServiceHistoryTable
          events={events}
          onViewEvent={handleViewEvent}
          pagination={pagination}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          loading={loading}
        />
      </Container>

      {/* Event History Details Modal */}
      <ServiceEventHistoryModal
        open={isModalOpen}
        onClose={handleCloseModal}
        event={selectedEvent}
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

      <Footer />
    </>
  );
}

ServiceHistory.propTypes = {
  user: PropTypes.object.isRequired,
};

export default ServiceHistory;