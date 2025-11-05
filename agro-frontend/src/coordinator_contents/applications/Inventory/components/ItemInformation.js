/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import { Grid, TextField, FormControl, InputLabel, Select, MenuItem, Typography, Box } from '@mui/material';

function ItemInformation({ formData, setFormData }) {
  const categoryOptions = [
    { value: 'aid', label: 'Aid Items' },
    { value: 'monetary', label: 'Monetary Assistance' },
    { value: 'service', label: 'Service/Support' }
  ];

  const unitOptions = [
    { value: 'bag', label: 'Bag' },
    { value: 'sack', label: 'Sack' },
    { value: 'piece', label: 'Piece' },
    { value: 'kg', label: 'Kilogram (kg)' },
    { value: 'g', label: 'Gram (g)' },
    { value: 'liter', label: 'Liter (L)' },
    { value: 'ml', label: 'Milliliter (mL)' },
    { value: 'can', label: 'Can' },
    { value: 'bottle', label: 'Bottle' },
    { value: 'set', label: 'Set' },
    { value: 'roll', label: 'Roll' },
    { value: 'php', label: 'PHP' }
  ];

  return (
    <Box>
      {/* Title - Exact match to sample */}
      <Typography variant="body2" fontWeight="600" sx={{ mb: 2, fontSize: '0.875rem', color: '#111827' }}>
        Item Information
      </Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Item Code *
          </Typography>
          <TextField
            fullWidth
            required
            value={formData.code || ''}
            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
            placeholder="e.g., MED-001"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                px: 1.5,
                py: 1,
                border: '1px solid',
                borderColor: '#d1d5db',
                '&:focus-within': {
                  borderColor: '#2563eb',
                  boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.1)'
                }
              },
              '& .MuiOutlinedInput-notchedOutline': {
                border: 'none'
              }
            }}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Item Name *
          </Typography>
          <TextField
            fullWidth
            required
            value={formData.name || ''}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Paracetamol 500mg"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                px: 1.5,
                py: 1,
                border: '1px solid',
                borderColor: '#d1d5db',
                '&:focus-within': {
                  borderColor: '#2563eb',
                  boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.1)'
                }
              },
              '& .MuiOutlinedInput-notchedOutline': {
                border: 'none'
              }
            }}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Category
          </Typography>
          <FormControl fullWidth>
            <Select
              value={formData.category || ''}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              sx={{
                borderRadius: 2,
                border: '1px solid',
                borderColor: '#d1d5db',
                '&:focus-within': {
                  borderColor: '#2563eb',
                  boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.1)'
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  border: 'none'
                }
              }}
            >
              {categoryOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Unit
          </Typography>
          <FormControl fullWidth>
            <Select
              value={formData.unit || ''}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              sx={{
                borderRadius: 2,
                border: '1px solid',
                borderColor: '#d1d5db',
                '&:focus-within': {
                  borderColor: '#2563eb',
                  boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.1)'
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  border: 'none'
                }
              }}
            >
              {unitOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>
    </Box>
  );
}

ItemInformation.propTypes = {
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired
};

export default ItemInformation;

