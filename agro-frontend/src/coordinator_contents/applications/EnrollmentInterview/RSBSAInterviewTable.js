/* eslint-disable no-unused-vars */
import React, { useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Button,
  Chip,
  Typography,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  Stack,
  Card,
  Paper,
  Avatar,
  Divider,
  Badge,
  Grid,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Search as SearchIcon,
  Assignment as AssignmentIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
  CalendarToday as CalendarIcon,
  FilterList as FilterListIcon,
  Refresh as RefreshIcon,
  PendingActions as PendingIcon,
} from '@mui/icons-material';

const Label = ({ color, children }) => {
  const colorMap = {
    warning: { bg: '#fff4e5', text: '#ed6c02', border: '#ed6c02' },
    success: { bg: '#edf7ed', text: '#2e7d32', border: '#2e7d32' },
    error: { bg: '#fdeded', text: '#d32f2f', border: '#d32f2f' },
    default: { bg: '#f5f5f5', text: '#616161', border: '#9e9e9e' },
  };
  
  const colors = colorMap[color] || colorMap.default;
  
  return (
    <Chip
      label={children}
      size="small"
      sx={{
        backgroundColor: colors.bg,
        color: colors.text,
        borderColor: colors.border,
        border: '1px solid',
        fontWeight: 600,
        fontSize: '0.75rem',
      }}
    />
  );
};

const RSBSAInterviewTable = ({
  enrollments = [],
  loading = false,
  error = null,
  onCompleteInterview, 
  onViewInterview,
  user,
  onRefresh,
}) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Filter and search enrollments
  const filteredEnrollments = useMemo(() => {
    if (!enrollments) return [];
    
    return enrollments.filter((enrollment) => {
      if (!enrollment) return false;
      
      // Status filter
      if (statusFilter !== 'all') {
        const isCompleted = !!enrollment.interview_completed_at;
        if (statusFilter === 'completed' && !isCompleted) return false;
        if (statusFilter === 'pending' && isCompleted) return false;
      }
      
      // Search filter
      const searchLower = searchTerm.toLowerCase();
      const userInfo = enrollment.user || {};
      const beneficiaryDetails = enrollment.beneficiary_detail || {};
      
      return (
        enrollment.application_reference_code?.toLowerCase().includes(searchLower) ||
        `${userInfo.fname} ${userInfo.lname}`.toLowerCase().includes(searchLower) ||
        beneficiaryDetails.contact_number?.toLowerCase().includes(searchLower) ||
        enrollment.enrollment_type?.toLowerCase().includes(searchLower) ||
        enrollment.application_status?.toLowerCase().includes(searchLower)
      );
    });
  }, [enrollments, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const total = enrollments.length;
    const completed = enrollments.filter(e => e.interview_completed_at).length;
    const pending = total - completed;
    return { total, completed, pending };
  }, [enrollments]);

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getStatusLabel = (status) => {
    const colors = {
      pending: 'warning',
      approved: 'success',
      rejected: 'error',
      cancelled: 'default'
    };
    return <Label color={colors[status] || 'default'}>{status?.toUpperCase()}</Label>;
  };

  const getInterviewStatusLabel = (enrollment) => {
    if (enrollment.interview_completed_at) {
      return <Label color="success">COMPLETED</Label>;
    }
    return <Label color="warning">PENDING</Label>;
  };

  const handleViewInterviewClick = (enrollment) => {
    if (onViewInterview && typeof onViewInterview === 'function') {
      onViewInterview(enrollment);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedEnrollments = filteredEnrollments.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (loading) {
    return (
      <Card elevation={0} sx={{ border: '1px solid #e0e0e0' }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px" flexDirection="column" gap={2}>
          <CircularProgress size={50} />
          <Typography variant="body2" color="textSecondary">Loading interviews...</Typography>
        </Box>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert 
        severity="error" 
        sx={{ 
          borderRadius: 2,
          border: '1px solid #f44336',
        }}
      >
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Paper 
            elevation={0} 
            sx={{ 
              p: 2.5, 
              border: '1px solid #e0e0e0',
              borderLeft: '4px solid #1976d2',
              borderRadius: 2,
            }}
          >
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Total Interviews
                </Typography>
                <Typography variant="h4" fontWeight="bold" color="primary">
                  {stats.total}
                </Typography>
              </Box>
              <Avatar sx={{ bgcolor: '#e3f2fd', width: 56, height: 56 }}>
                <AssignmentIcon sx={{ color: '#1976d2', fontSize: 32 }} />
              </Avatar>
            </Box>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={4}>
          <Paper 
            elevation={0} 
            sx={{ 
              p: 2.5, 
              border: '1px solid #e0e0e0',
              borderLeft: '4px solid #2e7d32',
              borderRadius: 2,
            }}
          >
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Completed
                </Typography>
                <Typography variant="h4" fontWeight="bold" color="success.main">
                  {stats.completed}
                </Typography>
              </Box>
              <Avatar sx={{ bgcolor: '#e8f5e9', width: 56, height: 56 }}>
                <CheckCircleIcon sx={{ color: '#2e7d32', fontSize: 32 }} />
              </Avatar>
            </Box>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={4}>
          <Paper 
            elevation={0} 
            sx={{ 
              p: 2.5, 
              border: '1px solid #e0e0e0',
              borderLeft: '4px solid #ed6c02',
              borderRadius: 2,
            }}
          >
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Pending
                </Typography>
                <Typography variant="h4" fontWeight="bold" color="warning.main">
                  {stats.pending}
                </Typography>
              </Box>
              <Avatar sx={{ bgcolor: '#fff4e5', width: 56, height: 56 }}>
                <PendingIcon sx={{ color: '#ed6c02', fontSize: 32 }} />
              </Avatar>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Main Table Card */}
      <Card elevation={0} sx={{ border: '1px solid #e0e0e0', borderRadius: 2 }}>
        {/* Header Section */}
        <Box sx={{ p: 3, pb: 2 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
            <Box display="flex" alignItems="center" gap={1.5}>
              <Avatar sx={{ bgcolor: '#1976d2', width: 40, height: 40 }}>
                <AssignmentIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="bold">
                  Interview Management
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {filteredEnrollments.length} interview{filteredEnrollments.length !== 1 ? 's' : ''} found
                </Typography>
              </Box>
            </Box>
            
            {onRefresh && (
              <Tooltip title="Refresh data">
                <IconButton onClick={onRefresh} color="primary">
                  <RefreshIcon />
                </IconButton>
              </Tooltip>
            )}
          </Box>
          
          <Divider sx={{ my: 2 }} />
          
          {/* Search and Filter */}
          <Box display="flex" gap={2} flexWrap="wrap">
            <TextField
              size="small"
              placeholder="Search by name, reference code, contact..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ 
                flex: 1, 
                minWidth: 280,
                '& .MuiOutlinedInput-root': {
                  backgroundColor: '#fafafa',
                }
              }}
            />
            
            <TextField
              select
              size="small"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              SelectProps={{
                native: true,
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <FilterListIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ 
                minWidth: 180,
                '& .MuiOutlinedInput-root': {
                  backgroundColor: '#fafafa',
                }
              }}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </TextField>
          </Box>
        </Box>
        
        {/* Table */}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#fafafa' }}>
                <TableCell sx={{ fontWeight: 700, color: '#616161' }}>Reference Code</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#616161' }}>Beneficiary Information</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#616161' }}>Contact</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#616161' }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#616161' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#616161' }}>Interview</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#616161' }}>Date Applied</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, color: '#616161' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedEnrollments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Box py={6}>
                      <AssignmentIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                      <Typography variant="h6" color="textSecondary" gutterBottom>
                        {searchTerm || statusFilter !== 'all' ? 'No interviews match your criteria' : 'No interviews available'}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {searchTerm || statusFilter !== 'all' ? 'Try adjusting your search or filters' : 'Interviews will appear here once enrolled'}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedEnrollments.map((enrollment, index) => {
                  const userInfo = enrollment.user || {};
                  const beneficiaryDetails = enrollment.beneficiary_detail || {};
                  const isCompleted = !!enrollment.interview_completed_at;
                  const fullName = `${userInfo.fname || ''} ${userInfo.mname ? `${userInfo.mname} ` : ''}${userInfo.lname || ''} ${userInfo.extension_name || ''}`.trim();

                  return (
                    <TableRow 
                      key={enrollment.id} 
                      hover
                      sx={{
                        '&:hover': {
                          backgroundColor: '#f5f5f5',
                        },
                        borderLeft: isCompleted ? '3px solid #2e7d32' : '3px solid #ed6c02',
                      }}
                    >
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <Avatar 
                            sx={{ 
                              bgcolor: isCompleted ? '#e8f5e9' : '#fff4e5',
                              width: 36,
                              height: 36,
                              fontSize: '0.875rem',
                              fontWeight: 'bold',
                              color: isCompleted ? '#2e7d32' : '#ed6c02',
                            }}
                          >
                            {index + 1 + page * rowsPerPage}
                          </Avatar>
                          <Typography variant="body2" fontWeight="bold" color="primary">
                            {enrollment.application_reference_code}
                          </Typography>
                        </Box>
                      </TableCell>
                      
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Avatar sx={{ bgcolor: '#e3f2fd', color: '#1976d2' }}>
                            <PersonIcon />
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight="600">
                              {fullName || 'N/A'}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              Beneficiary
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <PhoneIcon sx={{ fontSize: 18, color: '#757575' }} />
                          <Typography variant="body2">
                            {beneficiaryDetails.contact_number || userInfo.phone_number || 'N/A'}
                          </Typography>
                        </Box>
                      </TableCell>
                      
                      <TableCell>
                        <Chip 
                          label={enrollment.enrollment_type?.toUpperCase() || 'N/A'} 
                          size="small" 
                          sx={{
                            fontWeight: 600,
                            bgcolor: enrollment.enrollment_type === 'new' ? '#e3f2fd' : '#e8f5e9',
                            color: enrollment.enrollment_type === 'new' ? '#1976d2' : '#2e7d32',
                            border: '1px solid',
                            borderColor: enrollment.enrollment_type === 'new' ? '#1976d2' : '#2e7d32',
                          }}
                        />
                      </TableCell>
                      
                      <TableCell>
                        {getStatusLabel(enrollment.application_status)}
                      </TableCell>
                      
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          {getInterviewStatusLabel(enrollment)}
                          {isCompleted && (
                            <CheckCircleIcon sx={{ fontSize: 18, color: '#2e7d32' }} />
                          )}
                        </Box>
                      </TableCell>
                      
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <CalendarIcon sx={{ fontSize: 18, color: '#757575' }} />
                          <Typography variant="body2">
                            {enrollment.created_at ? formatDate(enrollment.created_at) : 'N/A'}
                          </Typography>
                        </Box>
                      </TableCell>
                      
                      <TableCell align="center">
                        <Tooltip title={isCompleted ? "View Interview Details" : "View and Complete Interview"}>
                          <Button
                            size="small"
                            variant={isCompleted ? "outlined" : "contained"}
                            color={isCompleted ? "success" : "primary"}
                            startIcon={isCompleted ? <CheckCircleIcon /> : <VisibilityIcon />}
                            onClick={() => handleViewInterviewClick(enrollment)}
                            sx={{ 
                              minWidth: 140,
                              fontWeight: 600,
                              textTransform: 'none',
                            }}
                          >
                            {isCompleted ? 'View Details' : 'Complete'}
                          </Button>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        {/* Pagination */}
        <Box sx={{ borderTop: '1px solid #e0e0e0' }}>
          <TablePagination
            component="div"
            count={filteredEnrollments.length}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25, 50]}
            labelRowsPerPage="Interviews per page:"
            sx={{
              '.MuiTablePagination-toolbar': {
                paddingLeft: 3,
                paddingRight: 2,
              }
            }}
          />
        </Box>
      </Card>
    </Box>
  );
};

RSBSAInterviewTable.propTypes = {
  enrollments: PropTypes.array,
  loading: PropTypes.bool,
  error: PropTypes.string,
  onCompleteInterview: PropTypes.func,
  onViewInterview: PropTypes.func.isRequired,
  user: PropTypes.object.isRequired,
  onRefresh: PropTypes.func,
};

RSBSAInterviewTable.defaultProps = {
  enrollments: [],
  loading: false,
  error: null,
  onCompleteInterview: null,
  onRefresh: null,
};

export default RSBSAInterviewTable;