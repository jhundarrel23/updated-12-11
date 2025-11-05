/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  Typography,
  Box,
  Tooltip,
  Chip,
  Button,
  Card,
  CardContent,
  Stack,
  Avatar,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Collapse,
  Grid,
} from '@mui/material';
import {
  Eye,
  User,
  MapPin,
  Calendar,
  CheckCircle,
  Clock,
  X,
  AlertCircle,
  TreePine,
  Building2,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  XCircle,
} from 'lucide-react';

function ProgramTable({ programs, onViewProgram }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [barangayFilter, setBarangayFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  // Professional color palette
  const colors = {
    primary: '#1976d2',
    primaryDark: '#115293',
    success: '#2e7d32',
    warning: '#ed6c02',
    error: '#d32f2f',
    info: '#0288d1',
    neutral: '#546e7a',
    text: {
      primary: '#1a1a1a',
      secondary: '#666666',
    },
    background: {
      light: '#f8f9fa',
      white: '#ffffff',
      hover: '#f5f5f5',
    },
    border: '#e0e0e0',
  };

  const alpha = (color, opacity) => {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  // Get unique barangays for filter
  const uniqueBarangays = [...new Set(
    programs.map(p => p.barangay || p.creator?.sector?.sector_name).filter(Boolean)
  )].sort();

  // Filter programs
  const filteredPrograms = programs.filter(program => {
    const matchesSearch = 
      program.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      program.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${program.creator?.fname} ${program.creator?.lname}`.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesApproval = approvalFilter === 'all' || program.approval_status === approvalFilter;
    const matchesStatus = statusFilter === 'all' || program.status === statusFilter;
    
    const programBarangay = program.barangay || program.creator?.sector?.sector_name;
    const matchesBarangay = barangayFilter === 'all' || programBarangay === barangayFilter;

    return matchesSearch && matchesApproval && matchesStatus && matchesBarangay;
  });

  const handleClearFilters = () => {
    setSearchQuery('');
    setApprovalFilter('all');
    setStatusFilter('all');
    setBarangayFilter('all');
  };

  const activeFiltersCount = 
    (searchQuery ? 1 : 0) +
    (approvalFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (barangayFilter !== 'all' ? 1 : 0);

  if (!programs || programs.length === 0) {
    return (
      <Card 
        elevation={0} 
        sx={{ 
          p: 6, 
          textAlign: 'center', 
          bgcolor: colors.background.light,
          border: `2px dashed ${colors.border}`,
          borderRadius: 2,
        }}
      >
        <Box 
          sx={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            bgcolor: alpha(colors.neutral, 0.1),
          }}
        >
          <TreePine size={36} color={colors.neutral} />
        </Box>
        <Typography variant="h6" sx={{ color: colors.text.primary, fontWeight: 600, mb: 1 }}>
          No Programs Found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          There are no subsidy programs to display at the moment.
        </Typography>
      </Card>
    );
  }

  const renderStatusChip = (status) => {
    const statusConfig = {
      pending: { 
        label: 'Pending',
        icon: <Clock size={14} />, 
        color: colors.warning,
        bgcolor: alpha(colors.warning, 0.1),
      },
      ongoing: { 
        label: 'Ongoing',
        icon: <CheckCircle size={14} />, 
        color: colors.info,
        bgcolor: alpha(colors.info, 0.1),
      },
      completed: { 
        label: 'Completed',
        icon: <CheckCircle size={14} />, 
        color: colors.success,
        bgcolor: alpha(colors.success, 0.1),
      },
      cancelled: { 
        label: 'Cancelled',
        icon: <X size={14} />, 
        color: colors.error,
        bgcolor: alpha(colors.error, 0.1),
      },
    };

    const config = statusConfig[status] || { 
      label: status,
      icon: <AlertCircle size={14} />,
      color: colors.neutral,
      bgcolor: alpha(colors.neutral, 0.1),
    };

    return (
      <Chip
        label={config.label}
        size="small"
        icon={config.icon}
        sx={{
          fontWeight: 600,
          fontSize: '0.75rem',
          color: config.color,
          bgcolor: config.bgcolor,
          border: `1px solid ${alpha(config.color, 0.3)}`,
          '& .MuiChip-icon': { 
            fontSize: 14,
            color: config.color,
          },
        }}
      />
    );
  };

  const renderApprovalChip = (status) => {
    const approvalConfig = {
      pending: { 
        label: 'Pending Review',
        icon: <Clock size={14} />, 
        color: colors.warning,
        bgcolor: alpha(colors.warning, 0.1),
      },
      approved: { 
        label: 'Approved',
        icon: <CheckCircle size={14} />, 
        color: colors.success,
        bgcolor: alpha(colors.success, 0.1),
      },
      rejected: { 
        label: 'Rejected',
        icon: <X size={14} />, 
        color: colors.error,
        bgcolor: alpha(colors.error, 0.1),
      },
    };

    const config = approvalConfig[status] || { 
      label: status,
      icon: <AlertCircle size={14} />,
      color: colors.neutral,
      bgcolor: alpha(colors.neutral, 0.1),
    };

    return (
      <Chip
        label={config.label}
        size="small"
        icon={config.icon}
        sx={{
          fontWeight: 600,
          fontSize: '0.75rem',
          color: config.color,
          bgcolor: config.bgcolor,
          border: `1px solid ${alpha(config.color, 0.3)}`,
          '& .MuiChip-icon': { 
            fontSize: 14,
            color: config.color,
          },
        }}
      />
    );
  };

  const formatDate = (dateStr) => {
    return dateStr ? new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }) : '—';
  };

  return (
    <Box>
      {/* Filter Section */}
      <Card elevation={0} sx={{ mb: 2, border: `1px solid ${colors.border}`, borderRadius: 2 }}>
        <CardContent sx={{ p: 2 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between" mb={showFilters ? 2 : 0}>
            <Box display="flex" alignItems="center" gap={1}>
              <Filter size={20} color={colors.primary} />
              <Typography variant="subtitle2" fontWeight={600} color={colors.text.primary}>
                Filters
              </Typography>
              {activeFiltersCount > 0 && (
                <Chip 
                  label={activeFiltersCount} 
                  size="small" 
                  sx={{ 
                    height: 20, 
                    bgcolor: colors.primary, 
                    color: 'white',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }} 
                />
              )}
            </Box>
            <Box display="flex" gap={1}>
              {activeFiltersCount > 0 && (
                <Button
                  size="small"
                  startIcon={<XCircle size={16} />}
                  onClick={handleClearFilters}
                  sx={{ 
                    textTransform: 'none',
                    color: colors.error,
                    '&:hover': { bgcolor: alpha(colors.error, 0.1) }
                  }}
                >
                  Clear
                </Button>
              )}
              <IconButton 
                size="small" 
                onClick={() => setShowFilters(!showFilters)}
                sx={{ color: colors.primary }}
              >
                {showFilters ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </IconButton>
            </Box>
          </Box>

          <Collapse in={showFilters}>
            <Grid container spacing={2}>
              {/* Search */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search by title, description, or coordinator..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search size={18} color={colors.neutral} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: colors.background.white,
                    }
                  }}
                />
              </Grid>

              {/* Barangay Filter */}
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Barangay</InputLabel>
                  <Select
                    value={barangayFilter}
                    onChange={(e) => setBarangayFilter(e.target.value)}
                    label="Barangay"
                    sx={{ bgcolor: colors.background.white }}
                  >
                    <MenuItem value="all">All Barangays</MenuItem>
                    {uniqueBarangays.map((barangay) => (
                      <MenuItem key={barangay} value={barangay}>
                        {barangay}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Approval Filter */}
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Approval</InputLabel>
                  <Select
                    value={approvalFilter}
                    onChange={(e) => setApprovalFilter(e.target.value)}
                    label="Approval"
                    sx={{ bgcolor: colors.background.white }}
                  >
                    <MenuItem value="all">All Status</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="approved">Approved</MenuItem>
                    <MenuItem value="rejected">Rejected</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Status Filter */}
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    label="Status"
                    sx={{ bgcolor: colors.background.white }}
                  >
                    <MenuItem value="all">All Status</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="ongoing">Ongoing</MenuItem>
                    <MenuItem value="completed">Completed</MenuItem>
                    <MenuItem value="cancelled">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {/* Results Count */}
            <Box mt={2} pt={2} borderTop={`1px solid ${colors.border}`}>
              <Typography variant="body2" color="text.secondary">
                Showing <strong>{filteredPrograms.length}</strong> of <strong>{programs.length}</strong> programs
              </Typography>
            </Box>
          </Collapse>
        </CardContent>
      </Card>

      {/* Table */}
      {filteredPrograms.length === 0 ? (
        <Card 
          elevation={0} 
          sx={{ 
            p: 6, 
            textAlign: 'center', 
            bgcolor: colors.background.light,
            border: `2px dashed ${colors.border}`,
            borderRadius: 2,
          }}
        >
          <Box 
            sx={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              bgcolor: alpha(colors.neutral, 0.1),
            }}
          >
            <Search size={36} color={colors.neutral} />
          </Box>
          <Typography variant="h6" sx={{ color: colors.text.primary, fontWeight: 600, mb: 1 }}>
            No Programs Match Your Filters
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Try adjusting your search criteria or clear the filters.
          </Typography>
          <Button
            variant="outlined"
            startIcon={<XCircle size={16} />}
            onClick={handleClearFilters}
            sx={{ textTransform: 'none' }}
          >
            Clear All Filters
          </Button>
        </Card>
      ) : (
        <TableContainer 
          component={Paper} 
          elevation={0}
          sx={{ 
            borderRadius: 2,
            border: `1px solid ${colors.border}`,
            overflow: 'hidden',
          }}
        >
          <Table sx={{ minWidth: 1000 }}>
            <TableHead 
              sx={{ 
                bgcolor: colors.background.light,
                borderBottom: `2px solid ${colors.border}`,
              }}
            >
              <TableRow>
                <TableCell sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  minWidth: 200,
                }}>
                  Program Title
                </TableCell>
                <TableCell sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  minWidth: 180,
                }}>
                  Coordinator
                </TableCell>
                <TableCell sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  minWidth: 140,
                }}>
                  Barangay
                </TableCell>
                <TableCell sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  minWidth: 140,
                }}>
                  Approval
                </TableCell>
                <TableCell sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  minWidth: 120,
                }}>
                  Status
                </TableCell>
                <TableCell sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  minWidth: 160,
                }}>
                  Duration
                </TableCell>
                <TableCell sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                  minWidth: 120,
                }}>
                  Created
                </TableCell>
                <TableCell align="center" sx={{ 
                  fontWeight: 700, 
                  fontSize: '0.75rem', 
                  py: 2, 
                  width: 100, 
                  color: colors.text.secondary, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.5px',
                }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredPrograms.map((program) => (
                <TableRow 
                  key={program.id}
                  sx={{ 
                    '&:hover': { 
                      bgcolor: colors.background.hover,
                    },
                    transition: 'background-color 0.2s ease',
                    borderBottom: `1px solid ${colors.border}`,
                  }}
                >
                  <TableCell sx={{ py: 2.5 }}>
                    <Typography variant="body2" fontWeight={600} sx={{ color: colors.text.primary }}>
                      {program.title}
                    </Typography>
                  </TableCell>
                  
                  <TableCell sx={{ py: 2.5 }}>
                    {program.creator ? (
                      <Box display="flex" alignItems="center" gap={1.5}>
                        <Avatar 
                          sx={{ 
                            width: 36, 
                            height: 36, 
                            bgcolor: colors.primary,
                            fontSize: '0.875rem',
                            fontWeight: 600,
                          }}
                        >
                          {program.creator.fname?.charAt(0)}{program.creator.lname?.charAt(0)}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600} sx={{ color: colors.text.primary }}>
                            {program.creator.fname} {program.creator.lname}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <MapPin size={11} />
                            {program.creator.sector?.sector_name || 'No Sector'}
                          </Typography>
                        </Box>
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">—</Typography>
                    )}
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Building2 size={16} color={colors.primary} />
                      <Typography variant="body2" fontWeight={500} sx={{ color: colors.text.primary }}>
                        {program.barangay || program.creator?.sector?.sector_name || 'N/A'}
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    {renderApprovalChip(program.approval_status)}
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    {renderStatusChip(program.status)}
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    <Box>
                      <Typography variant="body2" fontWeight={600} sx={{ color: colors.text.primary }}>
                        {formatDate(program.start_date)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        to {formatDate(program.end_date)}
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    <Typography variant="body2" color="text.secondary" fontWeight={500}>
                      {formatDate(program.created_at)}
                    </Typography>
                  </TableCell>

                  <TableCell align="center" sx={{ py: 2.5 }}>
                    <Tooltip title="View Details" placement="top">
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => onViewProgram(program)}
                        sx={{
                          minWidth: 'auto',
                          px: 2,
                          py: 0.75,
                          borderRadius: 1.5,
                          bgcolor: colors.primary,
                          boxShadow: 'none',
                          fontWeight: 600,
                          textTransform: 'none',
                          '&:hover': {
                            bgcolor: colors.primaryDark,
                            boxShadow: `0 2px 8px ${alpha(colors.primary, 0.3)}`,
                          }
                        }}
                      >
                        <Eye size={16} />
                      </Button>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}

ProgramTable.propTypes = {
  programs: PropTypes.array.isRequired,
  onViewProgram: PropTypes.func.isRequired,
};

export default ProgramTable;