import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Card, 
  CircularProgress, 
  Box, 
  Typography,
  Alert,
  Button
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import RecentBeneficiaryTable from './RecentBeneficiaryTable';
import axiosInstance from '../../../api/axiosInstance';

const DEFAULT_FILTERS = Object.freeze({
  rsbsa_status: 'all',
  application_status: 'all'
});

function RecentBeneficiary() {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [coordinatorInfo, setCoordinatorInfo] = useState(null);
  const [activeFilters, setActiveFilters] = useState(DEFAULT_FILTERS);
  const [filterSummary, setFilterSummary] = useState(null);
  const filtersRef = useRef(DEFAULT_FILTERS);

  const fetchBeneficiaries = useCallback(async (overrides = null) => {
    const effectiveFilters = overrides 
      ? { ...filtersRef.current, ...overrides }
      : filtersRef.current;

    if (overrides) {
      filtersRef.current = effectiveFilters;
      setActiveFilters(effectiveFilters);
    }

    const params = {};
    if (effectiveFilters.rsbsa_status && effectiveFilters.rsbsa_status !== 'all') {
      params.rsbsa_status = effectiveFilters.rsbsa_status;
    }
    if (effectiveFilters.application_status && effectiveFilters.application_status !== 'all') {
      params.application_status = effectiveFilters.application_status;
    }

    try {
      setLoading(true);
      setError(null);
      
      const res = await axiosInstance.get('api/rsbsa/coordinator-beneficiaries/my-beneficiaries', { params });

      if (res.data?.success) {
        setBeneficiaries(res.data.data || []);
        setStatistics(res.data.statistics || null);
        setFilterSummary(res.data.filter_summary || null);
        
        if (res.data.coordinator_info) {
          setCoordinatorInfo(res.data.coordinator_info);
        }
      } else {
        setBeneficiaries([]);
        setStatistics(null);
        setFilterSummary(res.data?.filter_summary || null);
        setError(res.data?.message || 'No beneficiaries found');
      }
    } catch (err) {
      console.error('Error fetching beneficiaries:', err);
      setBeneficiaries([]);
      setStatistics(null);
      setFilterSummary(null);
      
      if (err.response?.status === 403) {
        setError('Access denied. Please check your coordinator permissions.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to load beneficiaries. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ NEW: Fetch single beneficiary by ID
  const fetchBeneficiaryById = async (id) => {
    try {
      const res = await axiosInstance.get(`api/rsbsa/coordinator-beneficiaries/${id}`);
      
      if (res.data?.success) {
        return {
          success: true,
          data: res.data.data,
          message: res.data.message
        };
      } 
        return {
          success: false,
          data: null,
          message: res.data?.message || 'Beneficiary not found'
        };
      
    } catch (err) {
      console.error('Error fetching beneficiary by ID:', err);
      return {
        success: false,
        data: null,
        message: err.response?.data?.message || 'Failed to fetch beneficiary details'
      };
    }
  };

  // ✅ NEW: Remove beneficiary
  const removeBeneficiary = async (id) => {
    try {
      const res = await axiosInstance.delete(`api/rsbsa/coordinator-beneficiaries/${id}`);
      
      if (res.data?.success) {
        // Refresh the list after successful removal
        await fetchBeneficiaries();
        return {
          success: true,
          message: res.data.message || 'Beneficiary removed successfully'
        };
      } 
        return {
          success: false,
          message: res.data?.message || 'Failed to remove beneficiary'
        };
      
    } catch (err) {
      console.error('Error removing beneficiary:', err);
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to remove beneficiary'
      };
    }
  };

  useEffect(() => {
    fetchBeneficiaries();
  }, [fetchBeneficiaries]);

  const handleRefresh = () => {
    fetchBeneficiaries();
  };

  if (loading) {
    return (
      <Card sx={{ p: 4 }}>
        <Box 
          display="flex" 
          flexDirection="column"
          justifyContent="center" 
          alignItems="center" 
          minHeight={300}
          gap={2}
        >
          <CircularProgress size={48} />
          <Typography variant="body1" color="text.secondary">
            Loading your assigned beneficiaries...
          </Typography>
        </Box>
      </Card>
    );
  }

  return (
    <Box>
      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
          {beneficiaries.length === 0 && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              If you believe this is an error, please verify your sector assignment is properly configured, 
              your account has coordinator permissions, and beneficiaries have been assigned to your sector.
            </Typography>
          )}
        </Alert>
      )}

      {!error && beneficiaries.length === 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                No beneficiaries assigned yet
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                Beneficiaries matching your sector will appear here once they are assigned to you.
              </Typography>
            </Box>
            <Button 
              variant="outlined" 
              size="small"
              startIcon={<RefreshIcon />} 
              onClick={handleRefresh}
            >
              Refresh
            </Button>
          </Box>
        </Alert>
      )}

      <RecentBeneficiaryTable 
        beneficiaries={beneficiaries} 
        statistics={statistics}
        coordinatorInfo={coordinatorInfo}
        onFetchById={fetchBeneficiaryById}
        onRemove={removeBeneficiary}
        filters={activeFilters}
        filterSummary={filterSummary}
        onFilterChange={fetchBeneficiaries}
      />
    </Box>
  );
}

export default RecentBeneficiary;