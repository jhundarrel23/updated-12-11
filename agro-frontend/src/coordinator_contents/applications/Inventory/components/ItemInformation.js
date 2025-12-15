/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import { Grid, TextField, FormControl, Select, MenuItem, Typography, Box } from '@mui/material';


function ItemInformation({ formData, setFormData }) {
  const categoryOptions = [
    { value: 'seeds', label: 'Seeds' },
    { value: 'fertilizer', label: 'Fertilizer' },
    { value: 'pesticide', label: 'Pesticide/Herbicide' },
    { value: 'equipment', label: 'Equipment' },
    { value: 'machinery', label: 'Machinery' },
    { value: 'tools', label: 'Tools' },
    { value: 'feeds', label: 'Animal Feeds' },
    { value: 'vaccines', label: 'Veterinary Vaccines/Medicine' },
    { value: 'others', label: 'Others' }
  ];

  // Define which units are appropriate for each category
  const categoryUnitMapping = {
    seeds: ['kg', 'g', 'bag', 'sack', 'piece'],
    fertilizer: ['kg', 'g', 'bag', 'sack', 'liter', 'ml'],
    pesticide: ['liter', 'ml', 'bottle', 'kg', 'g'],
    equipment: ['piece', 'set'],
    machinery: ['piece', 'set'],
    tools: ['piece', 'set'],
    feeds: ['kg', 'g', 'bag', 'sack'],
    vaccines: ['piece', 'bottle', 'ml', 'liter'],
    others: ['bag', 'sack', 'piece', 'kg', 'g', 'liter', 'ml', 'bottle', 'set'] // All units available
  };

  const allUnitOptions = [
    { value: 'bag', label: 'Bag' },
    { value: 'sack', label: 'Sack' },
    { value: 'piece', label: 'Piece' },
    { value: 'kg', label: 'Kilogram (kg)' },
    { value: 'g', label: 'Gram (g)' },
    { value: 'liter', label: 'Liter (L)' },
    { value: 'ml', label: 'Milliliter (mL)' },
    { value: 'bottle', label: 'Bottle' },
    { value: 'set', label: 'Set' }
  ];

  // Filter units based on selected category
  const getAvailableUnits = () => {
    if (!formData.category || formData.category === 'others') {
      return allUnitOptions;
    }
    const allowedUnits = categoryUnitMapping[formData.category] || [];
    return allUnitOptions.filter(unit => allowedUnits.includes(unit.value));
  };

  const unitOptions = getAvailableUnits();

  return (
    <Box>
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
            placeholder="e.g., AGRI-001"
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
            placeholder="e.g., Hybrid Rice Seeds"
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
              onChange={(e) => {
                const newCategory = e.target.value;
                const allowedUnits = categoryUnitMapping[newCategory] || [];
                // Clear unit if it's not valid for the new category
                const newUnit = allowedUnits.includes(formData.unit) ? formData.unit : '';
                setFormData({ ...formData, category: newCategory, unit: newUnit, categoryOther: '' });
              }}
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