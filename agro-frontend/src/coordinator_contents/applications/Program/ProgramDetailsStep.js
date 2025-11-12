import PropTypes from 'prop-types';
import {
  Box,
  TextField,
  MenuItem,
  Typography,
  Paper,
  Stack,
  Alert
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Calendar, MapPin, FileText } from 'lucide-react';

const OPOL_BARANGAYS = [
  'Awang', 'Bagocboc', 'Barra', 'Bonbon', 'Cauyonan', 'Igpit', 'Limonda',
  'Luyong Bonbon', 'Malanang', 'Nangcaon', 'Patag', 'Poblacion', 'Taboc', 'Tingalan'
];

function ProgramDetailsStep({ programInfo, setProgramInfo, error }) {
  const handleChange = (field, value) => {
    setProgramInfo(prev => ({ ...prev, [field]: value }));
  };

  // Get today's date at midnight (start of day)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ maxWidth: 700, mx: 'auto', py: 2 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
          <Stack spacing={3}>
            {/* Title */}
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <FileText size={20} color="#2d5016" />
                <Typography variant="subtitle2" fontWeight={600} color="text.secondary">
                  Program Title
                </Typography>
              </Stack>
              <TextField
                fullWidth
                required
                placeholder="Enter program title"
                value={programInfo.title}
                onChange={(e) => handleChange('title', e.target.value)}
                variant="outlined"
                size="medium"
              />
            </Box>

            {/* Description */}
            <Box>
              <Typography variant="subtitle2" fontWeight={600} color="text.secondary" sx={{ mb: 1.5 }}>
                Description
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder="Enter program description (optional)"
                value={programInfo.description}
                onChange={(e) => handleChange('description', e.target.value)}
                variant="outlined"
              />
            </Box>

            {/* Date Range */}
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <Calendar size={20} color="#2d5016" />
                <Typography variant="subtitle2" fontWeight={600} color="text.secondary">
                  Program Duration
                </Typography>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                {/* Start Date */}
                <DatePicker
                  label="Start Date *"
                  value={programInfo.start_date}
                  onChange={(newValue) => handleChange('start_date', newValue)}
                  minDate={today}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      required
                    />
                  )}
                  slotProps={{
                    textField: {
                      helperText: 'Cannot select past dates'
                    }
                  }}
                />
                
                {/* End Date */}
                <DatePicker
                  label="End Date *"
                  value={programInfo.end_date}
                  onChange={(newValue) => handleChange('end_date', newValue)}
                  minDate={programInfo.start_date || today}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      required
                    />
                  )}
                  slotProps={{
                    textField: {
                      helperText: 'Must be after start date'
                    }
                  }}
                />
              </Stack>
            </Box>

            {/* Barangay */}
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <MapPin size={20} color="#2d5016" />
                <Typography variant="subtitle2" fontWeight={600} color="text.secondary">
                  Target Barangay
                </Typography>
              </Stack>
              <TextField
                fullWidth
                select
                value={programInfo.barangay}
                onChange={(e) => handleChange('barangay', e.target.value)}
                placeholder="Select barangay (optional)"
                helperText="Leave empty to target all barangays"
              >
                <MenuItem value="">All Barangays</MenuItem>
                {OPOL_BARANGAYS.map((brgy) => (
                  <MenuItem key={brgy} value={brgy}>
                    {brgy}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
          </Stack>
        </Paper>

        <Box sx={{ mt: 3, p: 2, bgcolor: 'info.lighter', borderRadius: 1 }}>
          <Typography variant="caption" color="text.secondary">
            * Required fields must be filled before proceeding to the next step
          </Typography>
        </Box>
      </Box>
    </LocalizationProvider>
  );
}

ProgramDetailsStep.propTypes = {
  programInfo: PropTypes.shape({
    title: PropTypes.string,
    description: PropTypes.string,
    start_date: PropTypes.any,
    end_date: PropTypes.any,
    barangay: PropTypes.string
  }).isRequired,
  setProgramInfo: PropTypes.func.isRequired,
  error: PropTypes.string
};

export default ProgramDetailsStep;