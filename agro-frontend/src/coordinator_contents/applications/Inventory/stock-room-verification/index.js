/* eslint-disable no-unused-vars */
import { useState, useCallback } from 'react';
import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  Button,
  TextField,
  InputAdornment,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';

import useStockRoomVerification from './useStockRoomVerification';
import PendingReturnsTable from './PendingReturnsTable';
import VerifyReturnModal from './VerifyReturnModal';
import ViewDetailsModal from './ViewDetailsModal';

const StockRoomVerification = () => {
  const { 
    pendingReturns, 
    loading, 
    error, 
    verifying,
    verifyReturn, 
    refreshReturns,
    getVerificationHistory
  } = useStockRoomVerification();

  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Modal states
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // Handle view details
  const handleView = useCallback(async (item) => {
    setSelectedItem(item);
    
    // Fetch verification history for the item
    const historyResult = await getVerificationHistory(item.item_id);
    
    if (historyResult.success) {
      setSelectedItem({
        ...item,
        history: historyResult.data
      });
    }
    
    setViewModalOpen(true);
  }, [getVerificationHistory]);

  // Handle verify
  const handleVerify = useCallback((item) => {
    setSelectedItem(item);
    setVerifyModalOpen(true);
  }, []);

  // Handle verify submit
  const handleVerifySubmit = async (verificationData) => {
    if (!selectedItem) return;

    const result = await verifyReturn(selectedItem.item_id, verificationData);

    if (result.success) {
      setSnackbar({
        open: true,
        message: result.message || 'Return verified successfully!',
        severity: 'success'
      });
      setVerifyModalOpen(false);
      setSelectedItem(null);
      // Refresh list is handled automatically by the hook
    } else {
      setSnackbar({
        open: true,
        message: result.error || 'Failed to verify return',
        severity: 'error'
      });
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    refreshReturns();
  };

  // Close snackbar
  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  // Error state
  if (error && !loading && pendingReturns.length === 0) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Card sx={{ maxWidth: 600, mx: 'auto' }}>
          <CardContent sx={{ py: 6 }}>
            <Typography color="error" variant="h6" gutterBottom>
              Error Loading Pending Returns
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {error}
            </Typography>
            <Button 
              onClick={handleRefresh} 
              variant="outlined"
              startIcon={<RefreshIcon />}
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header Section */}
      <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 1 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <AssignmentReturnIcon sx={{ fontSize: 32, color: 'primary.main' }} />
              <Box>
                <Typography variant="h5" fontWeight="bold">
                  Stock Room Verification
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Verify and process returned items from field distribution
                </Typography>
              </Box>
            </Box>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={handleRefresh}
              disabled={loading}
            >
              Refresh
            </Button>
          </Box>

          {/* Stats Cards */}
          <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
            <Card sx={{ flex: 1, bgcolor: 'warning.lighter', border: '1px solid', borderColor: 'warning.light' }}>
              <CardContent>
                <Typography variant="h4" fontWeight="bold" color="warning.dark">
                  {pendingReturns.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Pending Verifications
                </Typography>
              </CardContent>
            </Card>
            <Card sx={{ flex: 1, bgcolor: 'info.lighter', border: '1px solid', borderColor: 'info.light' }}>
              <CardContent>
                <Typography variant="h4" fontWeight="bold" color="info.dark">
                  {pendingReturns.reduce((sum, item) => sum + (item.quantity || 0), 0)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Items to Verify
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </CardContent>
      </Card>

      {/* Search Bar */}
      <Box sx={{ mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Search by beneficiary name, RSBSA number, item name, or program..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              backgroundColor: 'white'
            }
          }}
        />
      </Box>

      {/* Pending Returns Table */}
      <PendingReturnsTable
        returns={pendingReturns}
        loading={loading}
        onView={handleView}
        onVerify={handleVerify}
        searchTerm={searchTerm}
      />

      {/* Verify Return Modal */}
      {verifyModalOpen && selectedItem && (
        <VerifyReturnModal
          open={verifyModalOpen}
          onClose={() => {
            setVerifyModalOpen(false);
            setSelectedItem(null);
          }}
          item={selectedItem}
          onSubmit={handleVerifySubmit}
          loading={verifying}
        />
      )}

      {/* View Details Modal */}
      {viewModalOpen && selectedItem && (
        <ViewDetailsModal
          open={viewModalOpen}
          onClose={() => {
            setViewModalOpen(false);
            setSelectedItem(null);
          }}
          item={selectedItem}
          onVerify={() => {
            setViewModalOpen(false);
            handleVerify(selectedItem);
          }}
        />
      )}

      {/* Success/Error Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default StockRoomVerification;