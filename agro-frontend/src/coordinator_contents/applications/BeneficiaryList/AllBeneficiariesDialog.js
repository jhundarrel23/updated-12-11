import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogContent,
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  TablePagination,
  Chip,
  CircularProgress,
  Alert,
  useTheme,
  useMediaQuery,
  Divider
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import { format, parseISO, isValid } from 'date-fns';
import axiosInstance from '../../../api/axiosInstance';

const DEFAULT_FILTERS = {
  application_status: 'all',
  rsbsa_status: 'all',
  barangay: '',
  user_status: 'any',
  search: ''
};

const statusPalette = {
  approved: { color: '#047857', background: 'rgba(16, 185, 129, 0.15)' },
  pending: { color: '#b45309', background: 'rgba(245, 158, 11, 0.15)' },
  rejected: { color: '#b91c1c', background: 'rgba(239, 68, 68, 0.15)' },
  cancelled: { color: '#475569', background: 'rgba(148, 163, 184, 0.2)' }
};

const formatDate = (value, formatString = 'MMM dd, yyyy') => {
  if (!value) return 'N/A';
  let date = typeof value === 'string' ? parseISO(value) : value;
  if (!isValid(date)) {
    date = new Date(value);
  }
  return isValid(date) ? format(date, formatString) : 'N/A';
};

function AllBeneficiariesDialog({ open, onClose }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('lg'));

  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [filterSummary, setFilterSummary] = useState(null);
  const [barangays, setBarangays] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchInput, setSearchInput] = useState('');

  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const filtersRef = useRef({ ...DEFAULT_FILTERS });

  const fetchBeneficiaries = useCallback(async (overrides = {}, options = { replace: false }) => {
    const base = options.replace ? { ...DEFAULT_FILTERS } : filtersRef.current;
    const nextFilters = { ...base, ...overrides };

    filtersRef.current = nextFilters;
    setFilters(nextFilters);

    const params = {};
    if (nextFilters.application_status && nextFilters.application_status !== 'all') {
      params.application_status = nextFilters.application_status;
    }
    if (nextFilters.rsbsa_status && nextFilters.rsbsa_status !== 'all') {
      params.rsbsa_status = nextFilters.rsbsa_status;
    }
    if (nextFilters.user_status && nextFilters.user_status !== 'any') {
      params.user_status = nextFilters.user_status;
    }
    if (nextFilters.barangay) {
      params.barangay = nextFilters.barangay;
    }
    if (nextFilters.search && nextFilters.search.trim()) {
      params.search = nextFilters.search.trim();
    }

    try {
      setLoading(true);
      setError(null);
      const res = await axiosInstance.get('api/rsbsa/coordinator-beneficiaries/all-beneficiaries', { params });
      setBeneficiaries(res.data?.data || []);
      setStatistics(res.data?.statistics || null);
      setFilterSummary(res.data?.filter_summary || null);
      setBarangays(res.data?.barangays || []);
      setPage(0);
    } catch (err) {
      console.error('Error fetching all beneficiaries:', err);
      setError(err.response?.data?.message || 'Failed to load beneficiaries.');
      setBeneficiaries([]);
      setStatistics(null);
      setFilterSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setSearchInput(filtersRef.current.search || '');
      fetchBeneficiaries();
    }
  }, [open, fetchBeneficiaries]);

  useEffect(() => {
    if (!open) return undefined;
    const trimmed = searchInput.trim();
    if (trimmed === (filtersRef.current.search || '')) return undefined;

    const handler = setTimeout(() => {
      fetchBeneficiaries({ search: trimmed });
    }, 450);

    return () => clearTimeout(handler);
  }, [searchInput, open, fetchBeneficiaries]);

  const paginatedData = useMemo(() => {
    const start = page * rowsPerPage;
    return beneficiaries.slice(start, start + rowsPerPage);
  }, [beneficiaries, page, rowsPerPage]);

  const handleChangePage = (_, newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    fetchBeneficiaries({ ...DEFAULT_FILTERS }, { replace: true });
  };

  const renderStatusChip = (status) => {
    const key = (status || 'pending').toLowerCase();
    const palette = statusPalette[key] || statusPalette.pending;
    return (
      <Chip
        label={status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Pending'}
        size="small"
        sx={{
          fontWeight: 600,
          fontSize: '0.75rem',
          color: palette.color,
          background: palette.background
        }}
      />
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="xl"
      scroll="paper"
    >
      <AppBar position="relative" color="inherit" elevation={0} sx={{ borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
        <Toolbar sx={{ px: { xs: 2, md: 3 } }}>
          <GroupOutlinedIcon sx={{ mr: 1, color: '#4338ca' }} />
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              All RSBSA Beneficiaries
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Monitor enrollment progress for every beneficiary in the system.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={() => fetchBeneficiaries()}
            sx={{ mr: 1 }}
          >
            Refresh
          </Button>
          <IconButton edge="end" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <DialogContent sx={{ p: { xs: 2, md: 3 } }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            <TextField
              size="small"
              label="Search by name, RSBSA or reference"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ minWidth: 260, flex: 1 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                )
              }}
            />
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Enrollment Status</InputLabel>
              <Select
                label="Enrollment Status"
                value={filters.application_status}
                onChange={(e) => fetchBeneficiaries({ application_status: e.target.value })}
              >
                <MenuItem value="all">All Statuses</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="approved">Approved</MenuItem>
                <MenuItem value="rejected">Rejected</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>RSBSA Registration</InputLabel>
              <Select
                label="RSBSA Registration"
                value={filters.rsbsa_status}
                onChange={(e) => fetchBeneficiaries({ rsbsa_status: e.target.value })}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="registered">Registered</MenuItem>
                <MenuItem value="unregistered">Unregistered</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Barangay</InputLabel>
              <Select
                label="Barangay"
                value={filters.barangay}
                onChange={(e) => fetchBeneficiaries({ barangay: e.target.value })}
              >
                <MenuItem value="">All Barangays</MenuItem>
                {barangays.map((brgy) => (
                  <MenuItem key={brgy} value={brgy}>
                    {brgy}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>User Status</InputLabel>
              <Select
                label="User Status"
                value={filters.user_status}
                onChange={(e) => fetchBeneficiaries({ user_status: e.target.value })}
              >
                <MenuItem value="any">Any</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
            <Button onClick={handleResetFilters} sx={{ textTransform: 'none' }}>
              Reset
            </Button>
          </Box>

          {statistics && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 1.5
              }}
            >
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  border: '1px solid rgba(0,0,0,0.08)',
                  background: 'rgba(67, 56, 202, 0.05)'
                }}
              >
                <Typography variant="caption" sx={{ color: '#4338ca', fontWeight: 600 }}>
                  Total Beneficiaries
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  {statistics.total_beneficiaries?.toLocaleString() || '0'}
                </Typography>
              </Box>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  border: '1px solid rgba(0,0,0,0.08)',
                  background: 'rgba(16, 185, 129, 0.05)'
                }}
              >
                <Typography variant="caption" sx={{ color: '#047857', fontWeight: 600 }}>
                  Total Farm Area (ha)
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  {statistics.total_farm_area?.toFixed(2) || '0.00'}
                </Typography>
              </Box>
            </Box>
          )}

          {filterSummary && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Chip
                label={`Pending: ${filterSummary.application_status?.pending ?? 0}`}
                size="small"
                color="warning"
                variant={filters.application_status === 'pending' ? 'filled' : 'outlined'}
              />
              <Chip
                label={`Approved: ${filterSummary.application_status?.approved ?? 0}`}
                size="small"
                color="success"
                variant={filters.application_status === 'approved' ? 'filled' : 'outlined'}
              />
              <Chip
                label={`Rejected: ${filterSummary.application_status?.rejected ?? 0}`}
                size="small"
                color="error"
                variant={filters.application_status === 'rejected' ? 'filled' : 'outlined'}
              />
              <Chip
                label={`Unregistered: ${filterSummary.rsbsa?.unregistered ?? 0}`}
                size="small"
                color="default"
                variant={filters.rsbsa_status === 'unregistered' ? 'filled' : 'outlined'}
              />
            </Box>
          )}
        </Box>

        <TableContainer sx={{ borderRadius: 2, border: '1px solid rgba(0,0,0,0.06)' }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Reference Code</TableCell>
                <TableCell>RSBSA Number</TableCell>
                <TableCell>Enrollment Status</TableCell>
                <TableCell>Beneficiary</TableCell>
                <TableCell>Barangay / Municipality</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>User Status</TableCell>
                <TableCell>Date Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Loading beneficiaries...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : paginatedData.length > 0 ? (
                paginatedData.map((row) => (
                  <TableRow key={`${row.id}-${row.enrollment_id}`}>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                        {row.systemGeneratedRsbaNumber || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={row.rsbsaNumber || 'Unregistered'}
                        size="small"
                        color={row.rsbsaNumber ? 'success' : 'warning'}
                        variant={row.rsbsaNumber ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell>{renderStatusChip(row.status)}</TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {row.name || 'N/A'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.sex || ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {[row.streetPurokBarangay, row.municipality].filter(Boolean).join(', ') || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{row.contactNo || 'N/A'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={(row.user_status || 'active').toUpperCase()}
                        size="small"
                        color={row.is_inactive ? 'default' : 'primary'}
                        variant={row.is_inactive ? 'outlined' : 'filled'}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{formatDate(row.createdAt)}</Typography>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Typography variant="h6" sx={{ mb: 1 }}>
                      No beneficiaries found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Try adjusting the filters or clearing the search.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Divider sx={{ my: 2 }} />

        <TablePagination
          component="div"
          count={beneficiaries.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
        />
      </DialogContent>
    </Dialog>
  );
}

AllBeneficiariesDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired
};

export default AllBeneficiariesDialog;

