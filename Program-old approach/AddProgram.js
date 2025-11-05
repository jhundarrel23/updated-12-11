import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  Typography,
  Alert
} from '@mui/material';
import { useState } from 'react';
import PropTypes from 'prop-types';
import axiosInstance from '../../../api/axiosInstance';

const AddProgramModal = ({ open, onClose, onSubmit, sectorOptions }) => {
  const [form, setForm] = useState({
    program_name: '',
    description: '',
    sector_id: '',
    status: 'active'
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.program_name.trim()) newErrors.program_name = 'Program name is required';
    if (!form.description.trim()) newErrors.description = 'Description is required';
    if (!form.sector_id) newErrors.sector_id = 'Sector is required';
    return Object.keys(newErrors).length === 0 ? null : newErrors;
  };

  const handleSubmit = async () => {
    const validationErrors = validate();
    if (validationErrors) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        program_name: form.program_name,
        description: form.description,
        sector_id: form.sector_id,
        status: form.status
      };

      const response = await axiosInstance.post('/api/programs', payload);

      if (onSubmit) onSubmit(response.data);

      setSuccessInfo({
        program_name: form.program_name
      });

      setForm({
        program_name: '',
        description: '',
        sector_id: '',
        status: 'active'
      });
      setErrors({});
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setForm({
      program_name: '',
      description: '',
      sector_id: '',
      status: 'active'
    });
    setErrors({});
    setSuccessInfo(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Typography variant="h5" fontWeight="bold">
          Add New Program
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        {successInfo && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Program <strong>{successInfo.program_name}</strong> created successfully!
          </Alert>
        )}

        <Grid container spacing={2} mt={1}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              required
              label="Program Name"
              name="program_name"
              value={form.program_name}
              onChange={handleChange}
              error={!!errors.program_name}
              helperText={errors.program_name}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              required
              multiline
              minRows={3}
              label="Description"
              name="description"
              value={form.description}
              onChange={handleChange}
              error={!!errors.description}
              helperText={errors.description}
            />
          </Grid>
          <Grid item xs={12}>
            <FormControl fullWidth required error={!!errors.sector_id}>
              <InputLabel>Sector</InputLabel>
              <Select
                label="Sector"
                name="sector_id"
                value={form.sector_id}
                onChange={handleChange}
              >
                {sectorOptions.map((sector) => (
                  <MenuItem key={sector.value} value={sector.value}>
                    {sector.label}
                  </MenuItem>
                ))}
              </Select>
              {errors.sector_id && (
                <Typography variant="caption" color="error">
                  {errors.sector_id}
                </Typography>
              )}
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          {successInfo ? 'Close' : 'Cancel'}
        </Button>
        {!successInfo && (
          <Button onClick={handleSubmit} variant="contained" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

AddProgramModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func,
  sectorOptions: PropTypes.array.isRequired
};

export default AddProgramModal;
