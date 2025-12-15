/* eslint-disable no-alert */
import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { 
  Card, 
  CircularProgress, 
  Box, 
  Typography,
  Button,
  Tabs,
  Tab
} from '@mui/material';
import axiosInstance from '../../../api/axiosInstance';
import ProgramTable from './ProgramTable';
import ProgramHistoryTable from './ProgramHistoryTable';
import ProgramDetailsModal from './ProgramDetailsModal';
import useProgramDetailsModal from './useProgramDetailsModal';

const ProgramList = forwardRef(({ onOperation }, ref) => {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0
  });

  const [activeTab, setActiveTab] = useState('active');

  // ✅ Get fetchItemTrail from the hook
  const {
    open: modalOpen,
    program: selectedProgram,
    loading: modalLoading,
    error: modalError,
    openModal,
    closeModal,
    handleDistribute,
    handleUnclaim,
    handleCompleteProgram,
    fetchItemTrail, // ✅ ADDED: Get this from hook
  } = useProgramDetailsModal();

  // ✅ NEW: State for managing item trails
  const [itemTrails, setItemTrails] = useState({});
  const [itemTrailsLoading, setItemTrailsLoading] = useState({});

  // ✅ NEW: Handler to fetch item trails
  const handleFetchItemTrail = async (itemId) => {
    console.log('🔍 [ProgramList] Fetching trail for item:', itemId);
    
    // Set loading state
    setItemTrailsLoading(prev => ({ ...prev, [itemId]: true }));
    
    try {
      // Call the hook's fetch function
      const result = await fetchItemTrail(itemId);
      
      console.log('📥 [ProgramList] Result:', result);
      
      if (result.success && result.data) {
        console.log('✅ [ProgramList] Success! Storing data...');
        console.log('📦 [ProgramList] Data keys:', Object.keys(result.data));
        console.log('📦 [ProgramList] Timeline events:', result.data.timeline?.length || 0);
        
        // Store the complete trail data
        setItemTrails(prev => ({
          ...prev,
          [itemId]: result.data
        }));
      } else {
        console.log('❌ [ProgramList] Error:', result.error);
        // Store error
        setItemTrails(prev => ({
          ...prev,
          [itemId]: { error: result.error || 'Failed to load timeline' }
        }));
      }
    } catch (err) {
      console.error('❌ [ProgramList] Exception:', err);
      setItemTrails(prev => ({
        ...prev,
        [itemId]: { error: err.message || 'An unexpected error occurred' }
      }));
    } finally {
      // Clear loading state
      setItemTrailsLoading(prev => ({ ...prev, [itemId]: false }));
      console.log('✅ [ProgramList] Loading finished for item:', itemId);
    }
  };

  const getFilterStatus = () => {
    if (activeTab === 'active') {
      return ['pending', 'ongoing'];
    }
    if (activeTab === 'history') {
      return ['completed', 'cancelled'];
    }
    return null;
  };

  const isHistoryView = activeTab === 'history';

  const fetchPrograms = async (page = 1, perPage = 10, filters = {}) => {
    try {
      setLoading(true);
      setError('');
      
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: perPage.toString(),
        ...filters
      });

      let endpoint;
      if (activeTab === 'history') {
        endpoint = `/api/subsidy-programs/history?${params}`;
      } else {
        const filterStatus = getFilterStatus();
        if (filterStatus && filterStatus.length > 0) {
          params.append('status', filterStatus.join(','));
        }
        endpoint = `/api/subsidy-programs?${params}`;
      }

      const response = await axiosInstance.get(endpoint);
      
      let programsData = response.data.data || response.data;
      setPrograms(programsData);
      
      if (response.data.data) {
        setPagination({
          current_page: response.data.current_page,
          last_page: response.data.last_page,
          per_page: response.data.per_page,
          total: response.data.total
        });
      }
      
    } catch (err) {
      console.error('Error fetching programs:', err);
      
      if (err.response) {
        const status = err.response.status;
        if (status === 401) {
          setError('Unauthorized access. Please login again.');
        } else if (status === 403) {
          setError('Access forbidden. You do not have permission to view programs.');
        } else if (status >= 500) {
          setError('Server error. Please try again later.');
        } else {
          setError(err.response.data?.message || `Server responded with status ${status}`);
        }
      } else if (err.request) {
        setError('Cannot connect to server. Please check your internet connection.');
      } else {
        setError('An unexpected error occurred while fetching programs.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
  }, [activeTab]);

  useImperativeHandle(ref, () => ({
    refreshPrograms: () => fetchPrograms(pagination.current_page, pagination.per_page)
  }));

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    setPagination(prev => ({ ...prev, current_page: 1 }));
  };

  // ✅ UPDATED: Clear item trails when opening a new program
  const handleView = async (program) => {
    console.log('👁️ [ProgramList] Opening program:', program.id);
    // Clear previous item trails
    setItemTrails({});
    setItemTrailsLoading({});
    await openModal(program);
  };

  const handleEdit = (program) => {
    if (program.approval_status === 'approved') {
      onOperation?.('Cannot edit approved programs', 'warning');
      return;
    }
    
    onOperation?.('Edit functionality not implemented yet', 'info');
  };

  const handleComplete = async (program) => {
    if (program.status !== 'ongoing') {
      onOperation?.('Only ongoing programs can be completed', 'warning');
      return;
    }

    const confirmMessage = `Are you sure you want to complete the program "${program.title}"?`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      setLoading(true);
      await axiosInstance.post(`/api/subsidy-programs/${program.id}/complete`);
      onOperation?.(`Program "${program.title}" completed successfully`, 'success');
      await fetchPrograms(pagination.current_page, pagination.per_page);
    } catch (error) {
      console.error('Error completing program:', error);
      onOperation?.(error.response?.data?.error || 'Failed to complete program', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (program) => {
    if (program.approval_status === 'approved') {
      onOperation?.('Cannot delete approved programs', 'warning');
      return;
    }

    const confirmMessage = `Are you sure you want to delete the program "${program.title}"?`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      setLoading(true);
      await axiosInstance.delete(`/api/subsidy-programs/${program.id}`);
      onOperation?.(`Program "${program.title}" deleted successfully`, 'success');
      await fetchPrograms(pagination.current_page, pagination.per_page);
    } catch (error) {
      console.error('Error deleting program:', error);
      onOperation?.(error.response?.data?.message || 'Failed to delete program', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    fetchPrograms(newPage + 1, pagination.per_page);
  };

  const handleRowsPerPageChange = (newRowsPerPage) => {
    fetchPrograms(1, newRowsPerPage);
  };

  const handleFiltersChange = (filters) => {
    fetchPrograms(1, pagination.per_page, filters);
  };

  const handleDistributeItem = async (itemId) => {
    const result = await handleDistribute(itemId);
    if (result.success) {
      onOperation?.('Item marked as distributed successfully', 'success');
    } else {
      onOperation?.(result.error || 'Failed to distribute item', 'error');
    }
    return result;
  };

  const handleUnclaimItem = async (itemId, reason) => {
    const result = await handleUnclaim(itemId, reason);
    if (result.success) {
      onOperation?.('Item marked as unclaimed successfully', 'success');
    } else {
      onOperation?.(result.error || 'Failed to unclaim item', 'error');
    }
    return result;
  };

  const handleCompleteProgramFromModal = async (programId) => {
    console.log('🟣 handleCompleteProgramFromModal called in ProgramList');
    console.log('🟣 programId:', programId);
    
    const result = await handleCompleteProgram(programId);
    console.log('🟣 Result from handleCompleteProgram:', result);
    
    if (result.success) {
      onOperation?.('Program completed successfully', 'success');
      await fetchPrograms(pagination.current_page, pagination.per_page);
    } else {
      onOperation?.(result.error || 'Failed to complete program', 'error');
    }
    return result;
  };

  return (
    <>
      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange}
            aria-label="program management tabs"
          >
            <Tab 
              label="Active Programs" 
              value="active"
              sx={{ textTransform: 'none' }}
            />
            <Tab 
              label="Program History" 
              value="history"
              sx={{ textTransform: 'none' }}
            />
          </Tabs>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" height={300}>
            <CircularProgress size={40} />
            <Typography variant="body2" sx={{ ml: 2 }}>
              Loading {activeTab === 'active' ? 'active programs' : 'program history'}...
            </Typography>
          </Box>
        ) : error ? (
          <Box p={3} textAlign="center">
            <Typography color="error" variant="h6" gutterBottom>
              Error Loading Programs
            </Typography>
            <Typography color="text.secondary" paragraph>
              {error}
            </Typography>
            <Button 
              variant="contained" 
              onClick={() => fetchPrograms()}
              sx={{ mt: 2 }}
            >
              Retry
            </Button>
          </Box>
        ) : isHistoryView ? (
          <ProgramHistoryTable 
            programs={programs}
            pagination={pagination}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
          />
        ) : (
          <ProgramTable 
            programs={programs}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onView={handleView}
            onComplete={handleComplete}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
            onFiltersChange={handleFiltersChange}
            pagination={pagination}
            loading={loading}
            isHistoryView={isHistoryView}
          />
        )}
      </Card>

      {/* ✅ UPDATED: Pass the three required props */}
      <ProgramDetailsModal
        open={modalOpen}
        onClose={closeModal}
        program={selectedProgram}
        loading={modalLoading}
        error={modalError}
        onDistribute={handleDistributeItem}
        onUnclaim={handleUnclaimItem}
        onCompleteProgram={handleCompleteProgramFromModal}
        // ✅ CRITICAL: These three props are required for timeline to work
        itemTrails={itemTrails}
        onFetchItemTrail={handleFetchItemTrail}
        itemTrailsLoading={itemTrailsLoading}
      />
    </>
  );
});

ProgramList.displayName = 'ProgramList';
export default ProgramList;