import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  TextField,
  MenuItem,
  Typography,
  Stack,
  Alert,
  Checkbox,
  InputAdornment,
  IconButton,
  Chip,
  CircularProgress,
  Button
} from '@mui/material';
import { Search, X, MapPin } from 'lucide-react';

const OPOL_BARANGAYS = [
  'Awang', 'Bagocboc', 'Barra', 'Bonbon', 'Cauyonan', 'Igpit', 'Limonda',
  'Luyong Bonbon', 'Malanang', 'Nangcaon', 'Patag', 'Poblacion', 'Taboc', 'Tingalan'
];

// Sample data for demonstration
const SAMPLE_BENEFICIARIES = [
  { id: 1, full_name: 'Juan Dela Cruz', reference_code: 'REF-2024-001', rsbsa_number: 'RSBSA-12345', barangay: 'Poblacion' },
  { id: 2, full_name: 'Maria Santos', reference_code: 'REF-2024-002', rsbsa_number: 'RSBSA-12346', barangay: 'Awang' },
  { id: 3, full_name: 'Pedro Reyes', reference_code: 'REF-2024-003', rsbsa_number: null, barangay: 'Barra' },
  { id: 4, full_name: 'Ana Mendoza', reference_code: 'REF-2024-004', rsbsa_number: 'RSBSA-12348', barangay: 'Poblacion' },
  { id: 5, full_name: 'Carlos Ramos', reference_code: 'REF-2024-005', rsbsa_number: 'RSBSA-12349', barangay: 'Bonbon' },
];

function BeneficiariesStep({
  beneficiaryOptions = SAMPLE_BENEFICIARIES,
  beneficiariesLoading = false,
  beneficiariesError = null,
  selectedBeneficiaryIds = new Set(),
  toggleBeneficiary = (id) => console.log('Toggle:', id),
  error = null
}) {
  const [beneficiarySearch, setBeneficiarySearch] = useState('');
  const [barangayFilter, setBarangayFilter] = useState('');

  const filteredBeneficiaries = useMemo(() => {
    const q = beneficiarySearch.trim().toLowerCase();
    return beneficiaryOptions.filter((b) => {
      const inQuery = !q || (
        b.full_name?.toLowerCase().includes(q) || 
        b.reference_code?.toLowerCase().includes(q) ||
        b.rsbsa_number?.toLowerCase().includes(q)
      );
      const inBarangay = !barangayFilter || 
        (b.barangay || '').toLowerCase() === barangayFilter.toLowerCase();
      return inQuery && inBarangay;
    });
  }, [beneficiaryOptions, beneficiarySearch, barangayFilter]);

  const selectedCount = selectedBeneficiaryIds.size;
  const allFilteredSelected = filteredBeneficiaries.length > 0 && 
    filteredBeneficiaries.every(b => selectedBeneficiaryIds.has(b.id));

  const handleSelectAll = () => {
    filteredBeneficiaries.forEach(b => {
      if (!selectedBeneficiaryIds.has(b.id)) {
        toggleBeneficiary(b.id);
      }
    });
  };

  const handleDeselectAll = () => {
    filteredBeneficiaries.forEach(b => {
      if (selectedBeneficiaryIds.has(b.id)) {
        toggleBeneficiary(b.id);
      }
    });
  };

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', p: 3 }}>
      {/* Errors */}
      {(error || beneficiariesError) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || beneficiariesError}
        </Alert>
      )}

      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={600} gutterBottom>
            Select Beneficiaries
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Choose farmers who will receive assistance
          </Typography>
        </Box>
        <Chip 
          label={`${selectedCount} selected`} 
          color="primary"
          sx={{ fontWeight: 600 }}
        />
      </Stack>

      {/* Search & Filters */}
      <Stack spacing={2} sx={{ mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            fullWidth
            placeholder="Search by name, reference code, or RSBSA..."
            value={beneficiarySearch}
            onChange={(e) => setBeneficiarySearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={20} />
                </InputAdornment>
              ),
              endAdornment: beneficiarySearch && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setBeneficiarySearch('')}>
                    <X size={18} />
                  </IconButton>
                </InputAdornment>
              )
            }}
          />
          <TextField
            select
            value={barangayFilter}
            onChange={(e) => setBarangayFilter(e.target.value)}
            sx={{ minWidth: 200 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <MapPin size={20} />
                </InputAdornment>
              )
            }}
          >
            <MenuItem value="">All Barangays</MenuItem>
            {OPOL_BARANGAYS.map((brgy) => (
              <MenuItem key={brgy} value={brgy}>{brgy}</MenuItem>
            ))}
          </TextField>
        </Stack>

        {/* Bulk Actions */}
        {filteredBeneficiaries.length > 0 && (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="body2" color="text.secondary">
              Bulk:
            </Typography>
            <Button
              size="small"
              variant="outlined"
              onClick={handleSelectAll}
              disabled={allFilteredSelected}
            >
              Select All ({filteredBeneficiaries.length})
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="error"
              onClick={handleDeselectAll}
              disabled={selectedCount === 0}
            >
              Clear
            </Button>
          </Stack>
        )}
      </Stack>

      {/* Beneficiary List */}
      {beneficiariesLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : filteredBeneficiaries.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
          <Typography variant="h6" gutterBottom>
            No beneficiaries found
          </Typography>
          <Typography variant="body2">
            Try adjusting your search or filter
          </Typography>
        </Box>
      ) : (
        <Box sx={{ maxHeight: '60vh', overflow: 'auto' }}>
          <Stack spacing={1}>
            {filteredBeneficiaries.map((beneficiary) => {
              const isSelected = selectedBeneficiaryIds.has(beneficiary.id);
              return (
                <Box
                  key={beneficiary.id}
                  onClick={() => toggleBeneficiary(beneficiary.id)}
                  sx={{
                    p: 2,
                    borderRadius: 1,
                    border: 1,
                    borderColor: isSelected ? 'primary.main' : 'divider',
                    bgcolor: isSelected ? 'primary.lighter' : 'background.paper',
                    cursor: 'pointer'
                  }}
                >
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Checkbox
                      checked={isSelected}
                      tabIndex={-1}
                      disableRipple
                    />
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body1" fontWeight={600} gutterBottom>
                        {beneficiary.full_name}
                      </Typography>
                      <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ gap: 0.5 }}>
                        <Chip
                          label={beneficiary.reference_code || 'N/A'}
                          size="small"
                          variant="outlined"
                        />
                        <Chip
                          label={`RSBSA: ${beneficiary.rsbsa_number || 'Not Set'}`}
                          size="small"
                          variant="outlined"
                          color={beneficiary.rsbsa_number ? 'success' : 'default'}
                        />
                        {beneficiary.barangay && (
                          <Chip
                            label={beneficiary.barangay}
                            size="small"
                            variant="outlined"
                            icon={<MapPin size={14} />}
                          />
                        )}
                      </Stack>
                    </Box>
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        </Box>
      )}
    </Box>
  );
}

BeneficiariesStep.propTypes = {
  beneficiaryOptions: PropTypes.array,
  beneficiariesLoading: PropTypes.bool,
  beneficiariesError: PropTypes.string,
  selectedBeneficiaryIds: PropTypes.instanceOf(Set),
  toggleBeneficiary: PropTypes.func,
  error: PropTypes.string
};

export default BeneficiariesStep;