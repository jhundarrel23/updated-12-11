/* eslint-disable no-alert */
/* eslint-disable no-unused-vars */
import React, { useState, useRef } from 'react';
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
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText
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
  CalendarToday,
  TrendingUp,
  Search as SearchIcon,
  History as HistoryIcon,
  CheckCircleOutline,
  CancelOutlined,
  Download as DownloadIcon,
  Print as PrintIcon,
  Article as ArticleIcon
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import axiosInstance from '../../../api/axiosInstance';
import ItemMovementTimeline from './ItemMovementTimeline';
import ProgramReportGenerator from './ProgramReportGenerator';

// Minimalist color palette
const theme = {
  primary: '#2d5016',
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

// Styled Components
const StyledDialog = styled(Dialog)({
  '& .MuiDialog-paper': {
    borderRadius: 12,
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  }
});

const StyledDialogTitle = styled(DialogTitle)({
  padding: '20px 24px',
  borderBottom: `1px solid ${theme.border}`,
});

const HeaderCard = styled(Card)({
  border: `1px solid ${theme.border}`,
  borderRadius: 12,
  boxShadow: 'none',
  marginBottom: 20,
  '&:hover': {
    borderColor: theme.borderDark,
  }
});

const StatsCard = styled(Paper)({
  padding: '16px',
  textAlign: 'center',
  border: `1px solid ${theme.border}`,
  borderRadius: 10,
  boxShadow: 'none',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: theme.primary,
    transform: 'translateY(-2px)',
  }
});

const BeneficiaryCard = styled(Card)(({ statuscolor }) => ({
  marginBottom: 12,
  border: `1px solid ${theme.border}`,
  borderLeft: `4px solid ${statuscolor || theme.border}`,
  borderRadius: 10,
  boxShadow: 'none',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: theme.borderDark,
    borderLeftColor: statuscolor || theme.borderDark,
    transform: 'translateX(2px)',
  }
}));

const ItemRow = styled(Box)(({ isexpanded }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '12px 16px',
  border: `1px solid ${isexpanded ? theme.primary : theme.border}`,
  borderRadius: 8,
  marginBottom: 8,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: theme.primary,
  },
}));

const ProgressBar = styled(Box)({
  width: '100%',
  height: 8,
  backgroundColor: theme.bgLight,
  borderRadius: 4,
  border: `1px solid ${theme.border}`,
  overflow: 'hidden',
});

const ProgressFill = styled(Box)(({ progress }) => ({
  width: `${progress}%`,
  height: '100%',
  backgroundColor: theme.primary,
  transition: 'width 0.5s ease',
}));

const SearchField = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    borderRadius: 8,
    backgroundColor: theme.bgLight,
    '& fieldset': {
      borderColor: theme.border,
    },
    '&:hover fieldset': {
      borderColor: theme.borderDark,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.primary,
    },
  },
});

const CompletionBanner = styled(Box)(({ status }) => ({
  padding: '16px 20px',
  borderRadius: 10,
  marginBottom: 20,
  border: `2px solid ${status === 'completed' ? theme.success : theme.error}`,
  backgroundColor: status === 'completed' ? theme.successLight : theme.errorLight,
}));

// Status configurations
const getStatusConfig = (status) => {
  const configs = {
    pending: { 
      icon: <HourglassEmpty fontSize="small" />, 
      color: theme.warning, 
      label: 'Pending' 
    },
    out_for_delivery: { 
      icon: <LocalShipping fontSize="small" />, 
      color: theme.info, 
      label: 'Out for Delivery' 
    },
    distributed: { 
      icon: <CheckCircle fontSize="small" />, 
      color: theme.success, 
      label: 'Distributed' 
    },
    delivered: { 
      icon: <CheckCircle fontSize="small" />, 
      color: theme.success, 
      label: 'Delivered' 
    },
    unclaimed: { 
      icon: <Cancel fontSize="small" />, 
      color: theme.error, 
      label: 'Unclaimed' 
    },
    cancelled: { 
      icon: <Cancel fontSize="small" />, 
      color: theme.error, 
      label: 'Cancelled' 
    },
  };
  return configs[status] || { 
    icon: <HourglassEmpty fontSize="small" />, 
    color: theme.textSecondary, 
    label: status 
  };
};

const ProgramHistoryDetailsModal = ({
  open,
  onClose,
  program,
  loading,
  error,
}) => {
  const [expandedBeneficiary, setExpandedBeneficiary] = useState({});
  const [expandedItem, setExpandedItem] = useState({});
  const [itemTimelines, setItemTimelines] = useState({});
  const [timelineLoading, setTimelineLoading] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  
  // Reference for the report component
  const reportRef = useRef();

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
        // Map backend response to frontend expected structure
        const data = response.data.data;
        setItemTimelines((prev) => ({
          ...prev,
          [itemId]: {
            timeline: data.timeline || [],
            statistics: data.flow_statistics || {},
            item: data.item,
            program: data.program,
            beneficiary: data.beneficiary,
            batches: data.batches
          }
        }));
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error fetching item timeline:', err);
      setItemTimelines((prev) => ({
        ...prev,
        [itemId]: { error: err.response?.data?.message || 'Failed to load timeline' }
      }));
    } finally {
      setTimelineLoading((prev) => ({ ...prev, [itemId]: false }));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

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

  // Export to CSV functionality
  const handleExportCSV = () => {
    if (!program) return;

    setExporting(true);
    try {
      const csvRows = [];
      
      csvRows.push([
        'Beneficiary Name',
        'RSBSA Number',
        'Contact Number',
        'Barangay',
        'Item Name',
        'Quantity',
        'Unit',
        'Status',
        'Distributed At',
        'Distributed By'
      ].join(','));

      program.beneficiaries?.forEach(beneficiary => {
        beneficiary.items?.forEach(item => {
          csvRows.push([
            `"${(beneficiary.full_name || 'Unknown').replace(/"/g, '""')}"`,
            beneficiary.rsbsa_number || 'N/A',
            beneficiary.contact_number || 'N/A',
            beneficiary.barangay || 'N/A',
            `"${item.item_name.replace(/"/g, '""')}"`,
            item.quantity,
            item.unit,
            item.status,
            item.distributed_at ? formatDateTime(item.distributed_at) : 'Not distributed',
            item.distributed_by || 'N/A'
          ].join(','));
        });
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `program-history-${program.id}-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      setExportMenuAnchor(null);
    } catch (err) {
      console.error('Error exporting CSV:', err);
      alert('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  // Print functionality using native browser print
  const handlePrint = () => {
    if (!reportRef.current) return;

    // Create a new window with the report content
    const printWindow = window.open('', '', 'width=800,height=600');
    const reportHTML = reportRef.current.innerHTML;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Program Report - ${program?.title || 'Report'}</title>
          <style>
            @page {
              size: letter;
              margin: 0.5in;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: Arial, sans-serif;
            }
            @media print {
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            }
          </style>
        </head>
        <body>
          ${reportHTML}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    
    // Wait for content to load then print
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
      setExportMenuAnchor(null);
    }, 250);
  };

  // Save as PDF using browser print to PDF
  const handleSaveAsPDF = () => {
    if (!reportRef.current) return;

    // Create a new window with the report content
    const printWindow = window.open('', '', 'width=800,height=600');
    const reportHTML = reportRef.current.innerHTML;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Program Report - ${program?.title || 'Report'}</title>
          <style>
            @page {
              size: letter;
              margin: 0.5in;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: Arial, sans-serif;
            }
            @media print {
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            }
          </style>
        </head>
        <body>
          ${reportHTML}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    
    // Inform user to save as PDF
    setTimeout(() => {
      alert('Please use your browser\'s Print dialog and select "Save as PDF" as the destination.');
      printWindow.print();
      setExportMenuAnchor(null);
    }, 250);
  };

  // Filter beneficiaries based on search query
  const filteredBeneficiaries = program?.beneficiaries?.filter((beneficiary) => {
    const query = searchQuery.toLowerCase();
    return (
      beneficiary.full_name?.toLowerCase().includes(query) ||
      beneficiary.rsbsa_number?.toLowerCase().includes(query) ||
      beneficiary.contact_number?.toLowerCase().includes(query) ||
      beneficiary.barangay?.toLowerCase().includes(query) ||
      beneficiary.items?.some(item => item.item_name?.toLowerCase().includes(query))
    );
  }) || [];

  // Calculate statistics
  const stats = program?.beneficiaries?.reduce(
    (acc, ben) => {
      ben.items?.forEach((item) => {
        acc.total++;
        if (item.status === 'distributed' || item.status === 'delivered') acc.distributed++;
        if (item.status === 'pending') acc.pending++;
        if (item.status === 'out_for_delivery') acc.outForDelivery++;
        if (item.status === 'unclaimed') acc.unclaimed++;
        if (item.status === 'cancelled') acc.cancelled++;
      });
      return acc;
    },
    { total: 0, distributed: 0, pending: 0, outForDelivery: 0, unclaimed: 0, cancelled: 0 }
  ) || { total: 0, distributed: 0, pending: 0, outForDelivery: 0, unclaimed: 0, cancelled: 0 };

  const progressPercentage = stats.total > 0 
    ? Math.round((stats.distributed / stats.total) * 100) 
    : 0;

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
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={1} alignItems="center">
              <HistoryIcon sx={{ color: theme.textSecondary }} />
              <Typography variant="h6" fontWeight={600} color={theme.textPrimary}>
                Program History
              </Typography>
              <Chip 
                label="Read Only"
                size="small"
                sx={{ 
                  backgroundColor: theme.bgLight,
                  color: theme.textSecondary,
                  fontWeight: 500,
                  fontSize: 11
                }}
              />
            </Stack>
            <IconButton 
              onClick={onClose} 
              size="small"
              sx={{ 
                color: theme.textSecondary,
                '&:hover': { 
                  backgroundColor: theme.bgLight,
                  color: theme.textPrimary
                }
              }}
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </StyledDialogTitle>

        <DialogContent sx={{ p: 3, backgroundColor: theme.bg }}>
          {loading && (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
              <CircularProgress sx={{ color: theme.primary }} />
            </Box>
          )}

          {error && (
            <Alert 
              severity="error" 
              sx={{ mb: 2, borderRadius: 2 }}
            >
              {error}
            </Alert>
          )}

          {!loading && !error && program && (
            <>
              {/* Completion/Cancellation Banner */}
              <CompletionBanner status={program.status}>
                <Stack direction="row" alignItems="center" spacing={2}>
                  {program.status === 'completed' ? (
                    <CheckCircleOutline sx={{ fontSize: 32, color: theme.success }} />
                  ) : (
                    <CancelOutlined sx={{ fontSize: 32, color: theme.error }} />
                  )}
                  <Box flex={1}>
                    <Typography variant="h6" fontWeight={700} color={theme.textPrimary}>
                      {program.status === 'completed' ? 'Program Completed' : 'Program Cancelled'}
                    </Typography>
                    <Typography variant="body2" color={theme.textSecondary}>
                      {program.status === 'completed' 
                        ? `Successfully distributed ${stats.distributed} of ${stats.total} items (${progressPercentage}%)`
                        : 'This program was cancelled and is no longer active'
                      }
                    </Typography>
                  </Box>
                </Stack>
              </CompletionBanner>

              {/* Program Header */}
              <HeaderCard>
                <CardContent sx={{ p: 2.5 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="start" mb={2} flexWrap="wrap" gap={2}>
                    <Box flex={1} minWidth="250px">
                      <Typography variant="h5" gutterBottom fontWeight={600} color={theme.textPrimary}>
                        {program.title}
                      </Typography>
                      {program.description && (
                        <Typography variant="body2" color={theme.textSecondary} sx={{ mt: 1 }}>
                          {program.description}
                        </Typography>
                      )}
                    </Box>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip 
                        label={program.status} 
                        size="small"
                        sx={{ 
                          border: `1px solid ${program.status === 'completed' ? theme.success : theme.error}`,
                          backgroundColor: 'transparent',
                          color: program.status === 'completed' ? theme.success : theme.error,
                          textTransform: 'capitalize',
                          fontWeight: 500
                        }}
                      />
                      <Chip 
                        label={program.approval_status} 
                        size="small"
                        sx={{ 
                          border: `1px solid ${program.approval_status === 'approved' ? theme.success : theme.error}`,
                          backgroundColor: 'transparent',
                          color: program.approval_status === 'approved' ? theme.success : theme.error,
                          textTransform: 'capitalize',
                          fontWeight: 500
                        }}
                      />
                    </Stack>
                  </Box>

                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <LocationOn sx={{ fontSize: 16, color: theme.textLight }} />
                        <Typography variant="body2" color={theme.textSecondary}>
                          {program.barangay || 'N/A'}
                        </Typography>
                      </Stack>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CalendarToday sx={{ fontSize: 16, color: theme.textLight }} />
                        <Typography variant="body2" color={theme.textSecondary}>
                          {formatDate(program.start_date)} - {formatDate(program.end_date)}
                        </Typography>
                      </Stack>
                    </Grid>
                  </Grid>
                </CardContent>
              </HeaderCard>

              {/* Statistics */}
              <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
                <Grid item xs={6} sm={4} md={2.4}>
                  <StatsCard>
                    <Typography variant="h5" fontWeight={700} color={theme.textPrimary}>
                      {stats.total}
                    </Typography>
                    <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                      Total Items
                    </Typography>
                  </StatsCard>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                  <StatsCard>
                    <Typography variant="h5" fontWeight={700} color={theme.success}>
                      {stats.distributed}
                    </Typography>
                    <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                      Distributed
                    </Typography>
                  </StatsCard>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                  <StatsCard>
                    <Typography variant="h5" fontWeight={700} color={theme.warning}>
                      {stats.pending}
                    </Typography>
                    <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                      Pending
                    </Typography>
                  </StatsCard>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                  <StatsCard>
                    <Typography variant="h5" fontWeight={700} color={theme.error}>
                      {stats.unclaimed}
                    </Typography>
                    <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                      Unclaimed
                    </Typography>
                  </StatsCard>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                  <StatsCard>
                    <Typography variant="h5" fontWeight={700} color={theme.error}>
                      {stats.cancelled}
                    </Typography>
                    <Typography variant="caption" color={theme.textSecondary} fontWeight={500}>
                      Cancelled
                    </Typography>
                  </StatsCard>
                </Grid>
              </Grid>

              {/* Progress Bar */}
              <Box sx={{ mb: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TrendingUp sx={{ color: theme.textLight, fontSize: 18 }} />
                    <Typography variant="body2" fontWeight={600} color={theme.textPrimary}>
                      Distribution Progress
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight={700} color={theme.primary}>
                    {progressPercentage}%
                  </Typography>
                </Stack>
                <ProgressBar>
                  <ProgressFill progress={progressPercentage} />
                </ProgressBar>
              </Box>

              {/* Search Bar */}
              <Box sx={{ mb: 2.5 }}>
                <SearchField
                  fullWidth
                  size="small"
                  placeholder="Search by name, RSBSA, contact, barangay, or item..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: theme.textLight, fontSize: 20 }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>

              {/* Beneficiaries List */}
              <Box mb={2}>
                <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                  <Person sx={{ color: theme.textLight, fontSize: 20 }} />
                  <Typography variant="h6" fontWeight={600} color={theme.textPrimary}>
                    Beneficiaries
                  </Typography>
                  <Chip 
                    label={filteredBeneficiaries.length} 
                    size="small"
                    sx={{ 
                      border: `1px solid ${theme.border}`,
                      backgroundColor: theme.bgLight,
                      color: theme.textSecondary,
                      fontWeight: 500
                    }}
                  />
                  {searchQuery && (
                    <Typography variant="caption" color={theme.textSecondary}>
                      (filtered from {program.beneficiaries?.length || 0})
                    </Typography>
                  )}
                </Stack>

                {filteredBeneficiaries.length === 0 ? (
                  <Alert severity="info" sx={{ borderRadius: 2 }}>
                    {searchQuery ? 'No beneficiaries found matching your search.' : 'No beneficiaries in this program.'}
                  </Alert>
                ) : (
                  filteredBeneficiaries.map((beneficiary) => {
                    const isExpanded = expandedBeneficiary[beneficiary.id];
                    const itemsStats = beneficiary.items?.reduce(
                      (acc, item) => {
                        if (item.status === 'distributed' || item.status === 'delivered') acc.distributed++;
                        if (item.status === 'pending') acc.pending++;
                        return acc;
                      },
                      { distributed: 0, pending: 0 }
                    ) || { distributed: 0, pending: 0 };

                    const totalItems = beneficiary.items?.length || 0;
                    const allDelivered = totalItems > 0 && itemsStats.distributed === totalItems;
                    const hasOngoing = itemsStats.distributed > 0 && itemsStats.distributed < totalItems;

                    const beneficiaryStatus = allDelivered 
                      ? { label: 'Completed', color: theme.success, bgColor: theme.successLight, icon: <CheckCircle sx={{ fontSize: 14 }} /> }
                      : hasOngoing 
                      ? { label: 'Partial', color: theme.warning, bgColor: theme.warningLight, icon: <LocalShipping sx={{ fontSize: 14 }} /> }
                      : { label: 'Not Distributed', color: theme.error, bgColor: theme.errorLight, icon: <Cancel sx={{ fontSize: 14 }} /> };

                    return (
                      <BeneficiaryCard key={beneficiary.id} statuscolor={beneficiaryStatus.color}>
                        <CardContent sx={{ p: 2 }}>
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                            onClick={() => toggleBeneficiary(beneficiary.id)}
                            sx={{ cursor: 'pointer' }}
                          >
                            <Box flex={1}>
                              <Stack direction="row" spacing={1} alignItems="center" mb={1.5} flexWrap="wrap">
                                <Typography variant="subtitle1" fontWeight={600} color={theme.textPrimary}>
                                  {beneficiary.full_name || 'Unknown'}
                                </Typography>
                                <Chip
                                  icon={beneficiaryStatus.icon}
                                  label={beneficiaryStatus.label}
                                  size="small"
                                  sx={{
                                    height: 22,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    backgroundColor: beneficiaryStatus.bgColor,
                                    color: beneficiaryStatus.color,
                                    border: `1px solid ${beneficiaryStatus.color}30`,
                                    '& .MuiChip-icon': {
                                      color: beneficiaryStatus.color,
                                      marginLeft: '4px'
                                    }
                                  }}
                                />
                              </Stack>
                              
                              <Grid container spacing={1.5}>
                                <Grid item xs={12} sm={4}>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <Assignment sx={{ fontSize: 14, color: theme.textLight }} />
                                    <Typography variant="caption" color={theme.textSecondary}>
                                      {beneficiary.rsbsa_number || 'N/A'}
                                    </Typography>
                                  </Stack>
                                </Grid>
                                <Grid item xs={12} sm={4}>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <Phone sx={{ fontSize: 14, color: theme.textLight }} />
                                    <Typography variant="caption" color={theme.textSecondary}>
                                      {beneficiary.contact_number || 'N/A'}
                                    </Typography>
                                  </Stack>
                                </Grid>
                                <Grid item xs={12} sm={4}>
                                  <Stack direction="row" spacing={0.5} alignItems="center">
                                    <LocationOn sx={{ fontSize: 14, color: theme.textLight }} />
                                    <Typography variant="caption" color={theme.textSecondary}>
                                      {beneficiary.barangay || 'N/A'}
                                    </Typography>
                                  </Stack>
                                </Grid>
                              </Grid>
                            </Box>
                            
                            <Stack direction="row" alignItems="center" spacing={2} ml={2}>
                              <Box textAlign="center">
                                <Typography variant="h6" fontWeight={600} color={theme.textPrimary}>
                                  {itemsStats.distributed}/{beneficiary.items?.length || 0}
                                </Typography>
                                <Typography variant="caption" color={theme.textSecondary}>
                                  Items
                                </Typography>
                              </Box>
                              <IconButton size="small">
                                <ExpandMoreIcon 
                                  sx={{
                                    transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)',
                                    transition: 'transform 0.3s ease',
                                    color: theme.textSecondary
                                  }}
                                />
                              </IconButton>
                            </Stack>
                          </Box>

                          <Collapse in={isExpanded}>
                            <Divider sx={{ my: 1.5 }} />
                            <Box mb={1.5}>
                              <Typography variant="subtitle2" fontWeight={600} color={theme.textPrimary} gutterBottom>
                                Items ({beneficiary.items?.length || 0})
                              </Typography>
                              <Typography variant="caption" color={theme.textSecondary} display="block">
                                Click on any item to view its distribution timeline
                              </Typography>
                            </Box>
                            {beneficiary.items?.map((item) => {
                              const statusConfig = getStatusConfig(item.status);
                              const isItemExpanded = expandedItem[item.id];
                              const itemTrail = itemTimelines[item.id];
                              const isLoadingTimeline = timelineLoading[item.id];

                              return (
                                <Box key={item.id} mb={1}>
                                  <ItemRow 
                                    isexpanded={isItemExpanded ? 1 : 0}
                                    onClick={() => toggleItem(item.id)}
                                  >
                                    <Box>
                                      <Typography variant="body2" fontWeight={500} color={theme.textPrimary}>
                                        {item.item_name}
                                      </Typography>
                                      <Typography variant="caption" color={theme.textSecondary}>
                                        {item.quantity} {item.unit}
                                        {item.distributed_at && (
                                          <> • Distributed: {formatDate(item.distributed_at)}</>
                                        )}
                                      </Typography>
                                    </Box>
                                    <Stack direction="row" alignItems="center" spacing={1}>
                                      <Chip
                                        icon={statusConfig.icon}
                                        label={statusConfig.label}
                                        size="small"
                                        sx={{
                                          border: `1px solid ${statusConfig.color}`,
                                          backgroundColor: 'transparent',
                                          color: statusConfig.color,
                                          fontWeight: 500,
                                          '& .MuiChip-icon': {
                                            color: statusConfig.color,
                                          }
                                        }}
                                      />
                                      <Box
                                        sx={{
                                          width: 24,
                                          height: 24,
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          color: theme.textSecondary,
                                        }}
                                      >
                                        <ExpandMoreIcon 
                                          sx={{
                                            fontSize: 18,
                                            transform: isItemExpanded ? 'rotate(180deg)' : 'rotate(0)',
                                            transition: 'transform 0.3s ease'
                                          }}
                                        />
                                      </Box>
                                    </Stack>
                                  </ItemRow>

                                  <Collapse in={isItemExpanded}>
                                    <Box 
                                      sx={{ 
                                        ml: 2, 
                                        p: 2, 
                                        backgroundColor: theme.bg,
                                        borderRadius: 2,
                                        border: `1px solid ${theme.border}`,
                                        mb: 1
                                      }}
                                    >
                                      <ItemMovementTimeline 
                                        itemTrail={itemTrail}
                                        loading={isLoadingTimeline}
                                        error={itemTrail?.error}
                                      />
                                    </Box>
                                  </Collapse>
                                </Box>
                              );
                            })}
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

        <DialogActions sx={{ p: 2, borderTop: `1px solid ${theme.border}` }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 2 }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {/* Generate Report Button */}
              <Button
                variant="contained"
                startIcon={<ArticleIcon />}
                onClick={(e) => setExportMenuAnchor(e.currentTarget)}
                disabled={!program}
                sx={{
                  backgroundColor: theme.primary,
                  color: '#ffffff',
                  fontWeight: 600,
                  textTransform: 'none',
                  px: 3,
                  '&:hover': {
                    backgroundColor: '#1e3a0f',
                  },
                  '&:disabled': {
                    backgroundColor: theme.bgLight,
                    color: theme.textLight,
                  }
                }}
              >
                Generate Report
              </Button>

              {/* Export Menu */}
              <Menu
                anchorEl={exportMenuAnchor}
                open={Boolean(exportMenuAnchor)}
                onClose={() => setExportMenuAnchor(null)}
                anchorOrigin={{
                  vertical: 'top',
                  horizontal: 'left',
                }}
                transformOrigin={{
                  vertical: 'bottom',
                  horizontal: 'left',
                }}
              >
                <MenuItem onClick={handlePrint} disabled={exporting}>
                  <ListItemIcon>
                    <PrintIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>Print Report</ListItemText>
                </MenuItem>
                <MenuItem onClick={handleSaveAsPDF} disabled={exporting}>
                  <ListItemIcon>
                    <ArticleIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>Save as PDF</ListItemText>
                </MenuItem>
                <Divider />
                <MenuItem onClick={handleExportCSV} disabled={exporting}>
                  <ListItemIcon>
                    {exporting ? <CircularProgress size={20} /> : <DownloadIcon fontSize="small" />}
                  </ListItemIcon>
                  <ListItemText>
                    {exporting ? 'Exporting...' : 'Export as CSV'}
                  </ListItemText>
                </MenuItem>
              </Menu>
            </Box>
            
            <Button 
              onClick={onClose}
              sx={{
                color: theme.textSecondary,
                fontWeight: 500,
                textTransform: 'none',
                px: 3,
                '&:hover': {
                  backgroundColor: theme.bgLight,
                  color: theme.textPrimary
                }
              }}
            >
              Close
            </Button>
          </Box>
        </DialogActions>
      </StyledDialog>

      {/* Hidden Report Component for Printing/PDF */}
      <Box sx={{ display: 'none' }}>
        <ProgramReportGenerator ref={reportRef} program={program} />
      </Box>
    </>
  );
};

export default ProgramHistoryDetailsModal;