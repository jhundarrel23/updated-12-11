/* eslint-disable import/no-named-as-default-member */
/* eslint-disable import/named */
/* eslint-disable consistent-return */
/* eslint-disable no-unused-vars */
/* eslint-disable no-alert */
import { useState, useRef, useMemo, useEffect } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import PropTypes from 'prop-types';
import {
  Divider,
  Box,
  FormControl,
  InputLabel,
  Card,
  Checkbox,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TableContainer,
  Select,
  MenuItem,
  Typography,
  CardHeader,
  Menu,
  ListItemText,
  ListItem,
  List,
  ListItemIcon,
  Grid,
  Paper,
  TextField,
  InputAdornment,
  Tooltip,
  Chip
} from '@mui/material';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

import pdfReportGenerator from './pdfReportGenerator';
import RsbsaNumberEditModal from './RsbsaNumberEditModal';
import BeneficiaryDetailsModal from './BeneficiaryDetailsModal';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import MoreVertTwoToneIcon from '@mui/icons-material/MoreVertTwoTone';
import AssignmentTwoToneIcon from '@mui/icons-material/AssignmentTwoTone';
import PrintTwoToneIcon from '@mui/icons-material/PrintTwoTone';
import PictureAsPdfTwoToneIcon from '@mui/icons-material/PictureAsPdfTwoTone';
import VisibilityTwoToneIcon from '@mui/icons-material/VisibilityTwoTone';
import GroupIcon from '@mui/icons-material/Group';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import BadgeTwoToneIcon from '@mui/icons-material/BadgeTwoTone';
import { Wheat, Sprout, Flower2, Beef, Fish, Tractor, MapPin, Users, TrendingUp } from 'lucide-react';

/* ----------------- Helpers ------------------ */
const formatDate = (dateValue, formatString = 'MMM dd, yyyy') => {
  if (!dateValue) return 'N/A';
  let date;
  if (typeof dateValue === 'string') {
    date = parseISO(dateValue);
    if (!isValid(date)) date = new Date(dateValue);
  } else if (dateValue instanceof Date) date = dateValue;
  else return 'N/A';
  return isValid(date) ? format(date, formatString) : 'Invalid Date';
};

const formatFullName = (b) => {
  const parts = [b.lastName, b.firstName, b.middleName, b.suffixExtension].filter(Boolean);
  return parts.join(', ') || b.name || 'N/A';
};

const formatFullAddress = (b) => {
  const parts = [b.streetPurokBarangay, b.municipality, b.province].filter(Boolean);
  return parts.join(', ') || 'N/A';
};

/* ----------------- Print & PDF ------------------ */
const printRecords = (beneficiaries, options = {}) => {
  pdfReportGenerator.printDetailedReport(beneficiaries, {
    includeStats: true,
    includeFilters: false,
    title: 'RSBSA Beneficiaries Report',
    logoPath: '/static/images/logo.png',
    ...options
  });
};

const exportToPDF = (beneficiaries, options = {}) => {
  pdfReportGenerator.exportDetailedToPDF(beneficiaries, {
    includeStats: true,
    includeFilters: false,
    title: 'RSBSA Beneficiaries PDF Export',
    logoPath: '/static/images/logo.png',
    ...options
  });
};

/* ----------------- Glassmorphic Stat Card ------------------ */
function GlassmorphicStatCard({ icon: Icon, value, label, subValue, gradient, iconColor }) {
  return (
    <Box
      sx={{
        position: 'relative',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
        borderRadius: 3,
        border: '1px solid rgba(0, 0, 0, 0.08)',
        boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.06)',
        overflow: 'hidden',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 30px 0 rgba(0, 0, 0, 0.1)',
        },
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: gradient,
        }
      }}
    >
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 2,
              background: gradient,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px 0 rgba(0, 0, 0, 0.1)',
            }}
          >
            <Icon size={28} color="white" />
          </Box>
          <Box sx={{ 
            width: 40, 
            height: 40, 
            borderRadius: 2,
            background: `${iconColor}15`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <TrendingUp size={20} color={iconColor} />
          </Box>
        </Box>
        
        <Typography variant="h3" sx={{ fontWeight: 800, color: '#1a1a1a', mb: 0.5, letterSpacing: '-0.02em' }}>
          {value}
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600, mb: 1 }}>
          {label}
        </Typography>
        {subValue && (
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 500 }}>
            {subValue}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

/* ----------------- Bulk Actions ------------------ */
function BulkActions({ selectedCount = 0, onBulkAction }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const moreRef = useRef(null);

  const handleBulkAction = (action) => { 
    if (onBulkAction) onBulkAction(action); 
    setMenuOpen(false); 
  };

  return (
    <>
      <Box 
        display="flex" 
        alignItems="center" 
        justifyContent="space-between" 
        sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          mx: 3,
          my: 2,
          px: 3,
          py: 2,
          borderRadius: 2,
          boxShadow: '0 4px 20px 0 rgba(102, 126, 234, 0.3)',
        }}
      >
        <Typography variant="body1" sx={{ color: 'white', fontWeight: 600 }}>
          <strong>{selectedCount}</strong> items selected
        </Typography>
        <IconButton 
          sx={{ color: 'white', '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }} 
          onClick={() => setMenuOpen(true)} 
          ref={moreRef}
        >
          <MoreVertTwoToneIcon />
        </IconButton>
      </Box>
      <Menu
        keepMounted
        anchorEl={moreRef.current}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.12)',
            mt: 1
          }
        }}
      >
        <List sx={{ p: 1 }}>
          <ListItem button onClick={() => handleBulkAction('edit')} sx={{ borderRadius: 1, mb: 0.5 }}>
            <ListItemIcon><EditTwoToneIcon fontSize="small"/></ListItemIcon>
            <ListItemText primary="Bulk Edit" />
          </ListItem>
          <ListItem button onClick={() => handleBulkAction('generate-rsbsa')} sx={{ borderRadius: 1, mb: 0.5 }}>
            <ListItemIcon><AssignmentTwoToneIcon fontSize="small"/></ListItemIcon>
            <ListItemText primary="Generate RSBSA" />
          </ListItem>
          <Divider sx={{ my: 1 }} />
          <ListItem button onClick={() => handleBulkAction('print')} sx={{ borderRadius: 1, mb: 0.5 }}>
            <ListItemIcon><PrintTwoToneIcon fontSize="small"/></ListItemIcon>
            <ListItemText primary="Print" />
          </ListItem>
          <ListItem button onClick={() => handleBulkAction('export-pdf')} sx={{ borderRadius: 1, mb: 0.5 }}>
            <ListItemIcon><PictureAsPdfTwoToneIcon fontSize="small"/></ListItemIcon>
            <ListItemText primary="Export PDF" />
          </ListItem>
          <Divider sx={{ my: 1 }} />
          <ListItem button onClick={() => handleBulkAction('delete')} sx={{ borderRadius: 1, color: 'error.main' }}>
            <ListItemIcon><DeleteTwoToneIcon fontSize="small" color="error"/></ListItemIcon>
            <ListItemText primary="Delete" />
          </ListItem>
        </List>
      </Menu>
    </>
  );
}
BulkActions.propTypes = { selectedCount: PropTypes.number, onBulkAction: PropTypes.func };

/* ----------------- Main Table Component ------------------ */
export default function RecentBeneficiaryTable({ 
  beneficiaries = [], 
  statistics = null, 
  coordinatorInfo = null,
  filters = { rsbsa_status: 'all', application_status: 'all' },
  filterSummary = null,
  onFilterChange = null
}) {
  const [selected, setSelected] = useState([]);
  const [list, setList] = useState(beneficiaries);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(0);
  const [barangayFilter, setBarangayFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [rsbsaModalOpen, setRsbsaModalOpen] = useState(false);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedBeneficiaryForDetails, setSelectedBeneficiaryForDetails] = useState(null);

  const registrationSummary = filterSummary?.rsbsa || null;

  useEffect(() => { setList(beneficiaries); }, [beneficiaries]);

  const filteredData = useMemo(() => {
    return list.filter(b => {
      if (barangayFilter && b.streetPurokBarangay !== barangayFilter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const fullName = formatFullName(b).toLowerCase();
        const barangay = (b.streetPurokBarangay || '').toLowerCase();
        const rsbsa = (b.rsbsaNumber || b.rsbsa_number || '').toLowerCase();
        const refCode = (b.systemGeneratedRsbaNumber || b.reference_code || '').toLowerCase();
        return fullName.includes(query) || barangay.includes(query) || 
               rsbsa.includes(query) || refCode.includes(query);
      }
      return true;
    });
  }, [list, searchQuery, barangayFilter]);

  const paginatedData = filteredData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const barangays = [...new Set(list.map(b => b.streetPurokBarangay).filter(Boolean))].sort();

  const formatToggleLabel = (label, count) => 
    typeof count === 'number' ? `${label} (${count})` : label;

  const getStatusChipStyles = (status) => {
    const palette = {
      approved: { color: '#047857', background: 'rgba(16, 185, 129, 0.15)' },
      pending: { color: '#b45309', background: 'rgba(245, 158, 11, 0.15)' },
      rejected: { color: '#b91c1c', background: 'rgba(239, 68, 68, 0.15)' },
      cancelled: { color: '#475569', background: 'rgba(148, 163, 184, 0.2)' }
    };
    return palette[status] || palette.pending;
  };

  const getSectorIcon = (sectorKey) => {
    const icons = {
      rice: Wheat,
      corn: Sprout,
      hvc: Flower2,
      livestock: Beef,
      fisheries: Fish,
      other: Tractor
    };
    return icons[sectorKey] || Tractor;
  };

  const getSectorColor = (sectorKey) => {
    const colors = {
      rice: '#10b981',
      corn: '#f59e0b',
      hvc: '#a855f7',
      livestock: '#8b5cf6',
      fisheries: '#06b6d4',
      other: '#6366f1'
    };
    return colors[sectorKey] || '#6366f1';
  };

  const getSectorGradient = (sectorKey) => {
    const gradients = {
      rice: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      corn: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      hvc: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
      livestock: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
      fisheries: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
      other: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)'
    };
    return gradients[sectorKey] || gradients.other;
  };

  // Handlers
  const handleSelectAll = (e) => setSelected(e.target.checked ? paginatedData.map(b => b.id) : []);
  const handleSelectOne = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); };
  const handleBarangayFilterChange = (e) => { 
    setBarangayFilter(e.target.value); 
    setPage(0); 
    setSelected([]);
  };
  const handleSearchChange = (e) => { setSearchQuery(e.target.value); setPage(0); setSelected([]); };
  const handleClearSearch = () => { setSearchQuery(''); setPage(0); setSelected([]); };

  const handleEditRsbsa = (beneficiary) => {
    setSelectedBeneficiary(beneficiary);
    setRsbsaModalOpen(true);
  };

  const handleCloseRsbsaModal = () => {
    setRsbsaModalOpen(false);
    setSelectedBeneficiary(null);
  };

  const handleViewDetails = (beneficiary) => {
    setSelectedBeneficiaryForDetails(beneficiary);
    setDetailsModalOpen(true);
  };

  const handleCloseDetailsModal = () => {
    setDetailsModalOpen(false);
    setSelectedBeneficiaryForDetails(null);
  };

  const handleRsbsaSuccess = (updatedBeneficiary) => {
    setList(prev => prev.map(b => {
      if (b.id !== updatedBeneficiary.id) return b;
      return { 
        ...b, 
        rsbsaNumber: updatedBeneficiary.rsbsa_number || updatedBeneficiary.rsbsaNumber,
        rsbsa_number: updatedBeneficiary.rsbsa_number || updatedBeneficiary.rsbsaNumber
      };
    }));
    setToast({ open: true, message: 'RSBSA number saved successfully', severity: 'success' });
    setRsbsaModalOpen(false);
    setSelectedBeneficiary(null);
  };

  const handleRsbsaError = (message) => {
    setToast({ open: true, message: message || 'Failed to save RSBSA number', severity: 'error' });
  };

  const handleBulkAction = (action) => {
    const selectedBeneficiaries = list.filter(b => selected.includes(b.id));
    switch (action) {
      case 'edit':
      case 'generate-rsbsa':
        alert(`Bulk action: ${action} on ${selected.length} records`);
        break;
      case 'print': printRecords(selectedBeneficiaries, { 
        title: 'Selected Beneficiaries Report',
        coordinatorName: coordinatorInfo?.name,
        coordinatorSector: coordinatorInfo?.sector,
        coordinatorDesignation: coordinatorInfo?.designation || '',
        municipality: 'OPOL',
        province: 'MISAMIS ORIENTAL'
      }); break;
      case 'export-pdf': exportToPDF(selectedBeneficiaries, { 
        title: 'Selected Beneficiaries PDF Export',
        coordinatorName: coordinatorInfo?.name,
        coordinatorSector: coordinatorInfo?.sector,
        coordinatorDesignation: coordinatorInfo?.designation || '',
        municipality: 'OPOL',
        province: 'MISAMIS ORIENTAL'
      }); break;
      case 'delete':
        if (window.confirm(`Delete ${selected.length} selected records?`)) alert('Deleted (simulate)');
        break;
      default: break;
    }
  };

  const handlePrintAll = () => {
    if (filteredData.length === 0) { alert('No data available for printing'); return; }
    printRecords(filteredData, { 
      title: 'RSBSA Beneficiaries List Report',
      coordinatorName: coordinatorInfo?.name,
      coordinatorSector: coordinatorInfo?.sector,
      coordinatorDesignation: coordinatorInfo?.designation || '',
      municipality: 'OPOL',
      province: 'MISAMIS ORIENTAL',
      daLogoUrl: `${window.location.origin}/static/images/logo/logo.png`,
      municipalLogoUrl: `${window.location.origin}/static/images/logo/opol_logo.png`
    });
  };

  const handleExportAllToPDF = () => {
    if (filteredData.length === 0) { alert('No data available for export'); return; }
    exportToPDF(filteredData, { 
      title: 'RSBSA Beneficiaries Complete PDF Export',
      coordinatorName: coordinatorInfo?.name,
      coordinatorSector: coordinatorInfo?.sector,
      coordinatorDesignation: coordinatorInfo?.designation || '',
      municipality: 'OPOL',
      province: 'MISAMIS ORIENTAL',
      daLogoUrl: `${window.location.origin}/static/images/logo/logo.png`,
      municipalLogoUrl: `${window.location.origin}/static/images/logo/opol_logo.png`
    });
  };

  return (
    <Box>
      <Snackbar
        open={toast.open}
        autoHideDuration={3500}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={() => setToast(prev => ({ ...prev, open: false }))} severity={toast.severity} variant="filled">
          {toast.message}
        </Alert>
      </Snackbar>

      {/* Glassmorphic Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4}>
          <GlassmorphicStatCard
            icon={Users}
            value={statistics?.total_beneficiaries?.toLocaleString() || list.length.toLocaleString()}
            label="Total Beneficiaries"
            gradient="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
            iconColor="#667eea"
          />
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <GlassmorphicStatCard
            icon={MapPin}
            value={(statistics?.total_farm_area?.toFixed(2) || '0.00')}
            label="Total Farm Area"
            subValue="hectares"
            gradient="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)"
            iconColor="#f5576c"
          />
        </Grid>

        {statistics && statistics.sectors && Object.entries(statistics.sectors)
          .filter(([_, sector]) => sector.count > 0)
          .slice(0, 1)
          .map(([key, sector]) => {
            const Icon = getSectorIcon(key);
            return (
              <Grid item xs={12} sm={6} md={4} key={key}>
                <GlassmorphicStatCard
                  icon={Icon}
                  value={sector.count.toLocaleString()}
                  label={sector.label}
                  subValue={sector.unit === 'heads' 
                    ? `${sector.total_heads?.toLocaleString() || 0} ${sector.unit}`
                    : `${sector.total_area?.toFixed(2) || 0} ${sector.unit}`
                  }
                  gradient={getSectorGradient(key)}
                  iconColor={getSectorColor(key)}
                />
              </Grid>
            );
          })}
      </Grid>

      {/* Main Table Card - Glassmorphic */}
      <Card
        sx={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          borderRadius: 3,
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.08)',
          overflow: 'hidden',
        }}
      >
        {/* Table Header */}
        <Box sx={{ 
          p: 3, 
          borderBottom: '1px solid rgba(0,0,0,0.08)',
        }}>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: { lg: 'center' }, justifyContent: 'space-between', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#1a1a1a' }}>
                My Beneficiaries
              </Typography>
              <Chip 
                label={filteredData.length} 
                sx={{ 
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  fontSize: '0.875rem'
                }} 
              />
            </Box>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%' }}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
                <TextField
                  size="small"
                  placeholder="Search by name, RSBSA, barangay..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  sx={{ 
                    minWidth: 280,
                    '& .MuiOutlinedInput-root': {
                      background: 'white',
                      borderRadius: 2,
                      '&:hover': {
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: '#667eea',
                        }
                      }
                    }
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" sx={{ color: '#94a3b8' }} />
                      </InputAdornment>
                    ),
                    endAdornment: searchQuery && (
                      <InputAdornment position="end">
                        <IconButton size="small" onClick={handleClearSearch}>
                          <ClearIcon fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel>Barangay</InputLabel>
                  <Select 
                    value={barangayFilter} 
                    label="Barangay" 
                    onChange={handleBarangayFilterChange}
                    sx={{
                      background: 'white',
                      borderRadius: 2,
                    }}
                  >
                    <MenuItem value="">All Barangays</MenuItem>
                    {barangays.map(barangay => <MenuItem key={barangay} value={barangay}>{barangay}</MenuItem>)}
                  </Select>
                </FormControl>
                
                <Tooltip title="Print All">
                  <IconButton 
                    size="small" 
                    onClick={handlePrintAll}
                    sx={{ 
                      background: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: 2,
                      '&:hover': { 
                        background: '#f8fafc',
                        borderColor: '#667eea'
                      }
                    }}
                  >
                    <PrintTwoToneIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Export PDF">
                  <IconButton 
                    size="small" 
                    onClick={handleExportAllToPDF}
                    sx={{ 
                      background: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: 2,
                      '&:hover': { 
                        background: '#f8fafc',
                        borderColor: '#f5576c'
                      }
                    }}
                  >
                    <PictureAsPdfTwoToneIcon sx={{ color: '#f5576c' }} />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Box>
        </Box>

        {selected.length > 0 && <BulkActions selectedCount={selected.length} onBulkAction={handleBulkAction} />}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'rgba(0,0,0,0.02)' }}>
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={selected.length === paginatedData.length && paginatedData.length > 0}
                    indeterminate={selected.length > 0 && selected.length < paginatedData.length}
                    onChange={handleSelectAll}
                    sx={{
                      color: '#667eea',
                      '&.Mui-checked': { color: '#667eea' },
                      '&.MuiCheckbox-indeterminate': { color: '#667eea' }
                    }}
                  />
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Reference Code</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>RSBSA Number</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Enrollment Status</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Address</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Sex</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contact</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Farm Type</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Commodity / Area</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date Assigned</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map(b => {
                  const statusValue = (b.status || 'pending').toLowerCase();
                  const statusStyle = getStatusChipStyles(statusValue);

                  return (
                  <TableRow 
                    key={b.id} 
                    hover 
                    selected={selected.includes(b.id)}
                    sx={{
                      '&:hover': { background: 'rgba(102, 126, 234, 0.04)' },
                      '&.Mui-selected': { 
                        background: 'rgba(102, 126, 234, 0.08)',
                        '&:hover': { background: 'rgba(102, 126, 234, 0.12)' }
                      }
                    }}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox 
                        checked={selected.includes(b.id)} 
                        onChange={() => handleSelectOne(b.id)}
                        sx={{
                          color: '#667eea',
                          '&.Mui-checked': { color: '#667eea' }
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={b.systemGeneratedRsbaNumber || b.reference_code || 'N/A'}
                        size="small"
                        sx={{ 
                          fontFamily: 'monospace', 
                          fontSize: '0.75rem',
                          background: 'rgba(0,0,0,0.05)',
                          fontWeight: 600
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      {b.rsbsaNumber || b.rsbsa_number ? (
                        <Chip 
                          label={b.rsbsaNumber || b.rsbsa_number}
                          size="small"
                          sx={{ 
                            fontFamily: 'monospace', 
                            fontSize: '0.75rem',
                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                            color: 'white',
                            fontWeight: 600
                          }}
                        />
                      ) : (
                        <Chip 
                          label="NOT SET"
                          size="small"
                          sx={{ 
                            fontFamily: 'sans-serif', 
                            fontSize: '0.75rem',
                            background: 'rgba(245, 158, 11, 0.15)',
                            color: '#b45309',
                            fontWeight: 600
                          }}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={b.statusLabel || b.status || 'Pending'}
                        size="small"
                        sx={{ 
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          background: statusStyle.background,
                          color: statusStyle.color
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#1e293b' }}>
                        {formatFullName(b)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>
                        {formatFullAddress(b)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>
                        {b.sex || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>
                        {b.contactNo || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {b.farmTypes && b.farmTypes.length > 0 ? (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {b.farmTypes.map((ft, idx) => (
                            <Chip 
                              key={idx} 
                              label={ft} 
                              size="small" 
                              sx={{ 
                                fontSize: '0.7rem',
                                background: 'rgba(102, 126, 234, 0.1)',
                                color: '#667eea',
                                fontWeight: 600
                              }} 
                            />
                          ))}
                        </Box>
                      ) : (
                        <Typography variant="caption" sx={{ color: '#94a3b8' }}>N/A</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {b.commodities && b.commodities.length > 0 ? (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {b.commodities.map((c, idx) => (
                            <Chip
                              key={idx}
                              size="small"
                              label={
                                c.numberOfHeads > 0 
                                  ? `${c.name} (${c.numberOfHeads} heads)` 
                                  : `${c.name} (${c.parcelArea} ha)`
                              }
                              sx={{ 
                                fontSize: '0.7rem',
                                background: 'rgba(245, 87, 108, 0.1)',
                                color: '#f5576c',
                                fontWeight: 600
                              }}
                            />
                          ))}
                        </Box>
                      ) : (
                        <Typography variant="caption" sx={{ color: '#94a3b8' }}>N/A</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>
                        {formatDate(b.createdAt)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" gap={1}>
                        <Tooltip title="View Details">
                          <IconButton 
                            size="small" 
                            onClick={() => handleViewDetails(b)}
                            sx={{
                              '&:hover': {
                                background: 'rgba(16, 185, 129, 0.1)',
                                color: '#10b981'
                              }
                            }}
                          >
                            <VisibilityTwoToneIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit RSBSA">
                          <IconButton 
                            size="small" 
                            onClick={() => handleEditRsbsa(b)}
                            sx={{
                              '&:hover': {
                                background: 'rgba(102, 126, 234, 0.1)',
                                color: '#667eea'
                              }
                            }}
                          >
                            <BadgeTwoToneIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 8 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                      <Box
                        sx={{
                          width: 80,
                          height: 80,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Users size={40} style={{ color: '#667eea' }} />
                      </Box>
                      <Typography variant="h6" sx={{ color: '#475569', fontWeight: 600 }}>
                        {searchQuery || barangayFilter 
                          ? 'No beneficiaries match your search' 
                          : 'No beneficiaries assigned yet'}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                        {searchQuery || barangayFilter 
                          ? 'Try adjusting your filters or search terms' 
                          : 'Start by adding beneficiaries to your registry'}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        {/* Glassmorphic Pagination */}
        <Box
          sx={{
            p: 2,
            borderTop: '1px solid rgba(0,0,0,0.08)',
          }}
        >
          <TablePagination
            component="div"
            count={filteredData.length}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25, 50, 100]}
            sx={{
              '& .MuiTablePagination-select': {
                borderRadius: 1,
                border: '1px solid rgba(0,0,0,0.1)',
                background: 'white'
              },
              '& .MuiTablePagination-actions button': {
                borderRadius: 1,
                '&:hover': {
                  background: 'rgba(102, 126, 234, 0.1)',
                  color: '#667eea'
                },
                '&.Mui-disabled': {
                  opacity: 0.3
                }
              }
            }}
          />
        </Box>
      </Card>

      <RsbsaNumberEditModal
        open={rsbsaModalOpen}
        onClose={handleCloseRsbsaModal}
        beneficiary={selectedBeneficiary}
        onSuccess={handleRsbsaSuccess}
        onError={handleRsbsaError}
      />

      <BeneficiaryDetailsModal
        open={detailsModalOpen}
        onClose={handleCloseDetailsModal}
        beneficiaryId={selectedBeneficiaryForDetails?.id}
        beneficiaryData={selectedBeneficiaryForDetails}
      />
    </Box>
  );
}

RecentBeneficiaryTable.propTypes = { 
  beneficiaries: PropTypes.array,
  statistics: PropTypes.object,
  coordinatorInfo: PropTypes.object,
  filters: PropTypes.shape({
    rsbsa_status: PropTypes.string,
    application_status: PropTypes.string
  }),
  filterSummary: PropTypes.object,
  onFilterChange: PropTypes.func
};