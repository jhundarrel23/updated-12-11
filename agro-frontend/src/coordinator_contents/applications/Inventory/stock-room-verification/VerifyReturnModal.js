/* eslint-disable no-restricted-globals */
/* eslint-disable react/jsx-no-duplicate-props */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  IconButton,
  Divider,
  CircularProgress,
  Paper,
  Chip
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InventoryIcon from '@mui/icons-material/Inventory';

const VerifyReturnModal = ({ open, onClose, item, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    photo: '',
    damaged_quantity: '',
    remarks: ''
  });
  const [photoPreview, setPhotoPreview] = useState(null);
  const [errors, setErrors] = useState({});

  // Reset form when item changes
  useEffect(() => {
    if (item && open) {
      setFormData({
        photo: '',
        damaged_quantity: '',
        remarks: ''
      });
      setPhotoPreview(null);
      setErrors({});
    }
  }, [item, open]);

  // Calculate derived values
  const originalQuantity = item?.quantity || 0;
  const damagedQuantityValue = formData.damaged_quantity === '' 
    ? 0 
    : Math.max(0, Math.min(parseFloat(formData.damaged_quantity) || 0, originalQuantity));
  const damagedQuantity = Math.max(0, Math.min(damagedQuantityValue, originalQuantity));
  const goodQuantity = originalQuantity - damagedQuantity;
  
  // Determine condition
  const condition = formData.damaged_quantity === '' || damagedQuantity === 0
    ? 'good' 
    : damagedQuantity === originalQuantity 
      ? 'damaged' 
      : 'partial';

  // Generalized unit display
  const unitDisplay = goodQuantity === 1 || damagedQuantity === 1 ? 'item' : 'items';

  // Handle photo upload
  const handlePhotoChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, photo: 'Photo size must be less than 5MB' }));
        return;
      }

      if (!file.type.startsWith('image/')) {
        setErrors(prev => ({ ...prev, photo: 'Please upload an image file' }));
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setFormData(prev => ({ ...prev, photo: base64String }));
        setPhotoPreview(base64String);
        setErrors(prev => ({ ...prev, photo: null }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle form field changes
  const handleChange = (field, value) => {
    if (field === 'damaged_quantity') {
      if (value === '') {
        setFormData(prev => ({ ...prev, damaged_quantity: '' }));
      } else {
        let cleanedValue = value.toString().replace(/[^0-9.]/g, '');
        const parts = cleanedValue.split('.');
        if (parts.length > 2) {
          cleanedValue = parts[0] + '.' + parts.slice(1).join('');
        }
        setFormData(prev => ({ ...prev, damaged_quantity: cleanedValue }));
      }
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
    setErrors(prev => ({ ...prev, [field]: null }));
  };

  // Handle blur - validate and clamp value
  const handleBlur = () => {
    if (formData.damaged_quantity === '') {
      return;
    }
    const numValue = parseFloat(formData.damaged_quantity);
    if (isNaN(numValue)) {
      setFormData(prev => ({ ...prev, damaged_quantity: '' }));
      return;
    }
    const clampedValue = Math.max(0, Math.min(numValue, originalQuantity));
    setFormData(prev => ({
      ...prev,
      damaged_quantity: clampedValue.toString()
    }));
  };

  // Quick action buttons
  const handleQuickAction = (action) => {
    if (action === 'all_good') {
      setFormData(prev => ({ ...prev, damaged_quantity: '' }));
    } else if (action === 'all_damaged') {
      setFormData(prev => ({ ...prev, damaged_quantity: originalQuantity.toString() }));
    }
  };

  // Validate form
  const validate = () => {
    const newErrors = {};

    if (!formData.photo) {
      newErrors.photo = 'Verification photo is required';
    }

    const parsedDamaged = formData.damaged_quantity === '' 
      ? 0 
      : parseFloat(formData.damaged_quantity);

    if (isNaN(parsedDamaged) || parsedDamaged < 0 || parsedDamaged > originalQuantity) {
      newErrors.damaged_quantity = `Must be between 0 and ${originalQuantity}`;
    }

    const calculatedGood = originalQuantity - (parsedDamaged || 0);
    if (calculatedGood < 0) {
      newErrors.damaged_quantity = 'Good quantity cannot be negative';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = () => {
    if (validate()) {
      const submitData = {
        photo: formData.photo,
        received_quantity: goodQuantity,
        condition: condition,
        remarks: formData.remarks
      };
      
      if (condition === 'partial' || condition === 'damaged') {
        submitData.damaged_quantity = damagedQuantity;
      }
      
      onSubmit(submitData);
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" fontWeight="600">
            Verify Return
          </Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 3 }}>
        {/* Item Information */}
        <Paper sx={{ mb: 3, p: 2, bgcolor: '#f9fafb', borderRadius: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <InventoryIcon color="primary" />
            <Typography variant="subtitle1" fontWeight="600">
              {item.item_name}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            Beneficiary: {item.beneficiary?.name}
          </Typography>
          <Typography variant="h6" color="primary" fontWeight="600">
            Original Quantity: {originalQuantity} {item.unit}
          </Typography>
        </Paper>

        {/* Photo Upload */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" fontWeight="600" sx={{ mb: 1 }}>
            Verification Photo <span style={{ color: '#ef4444' }}>*</span>
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Button
              variant="outlined"
              component="label"
              startIcon={<PhotoCameraIcon />}
              sx={{ textTransform: 'none' }}
            >
              {photoPreview ? 'Change Photo' : 'Upload Photo'}
              <input
                type="file"
                hidden
                accept="image/*"
                onChange={handlePhotoChange}
              />
            </Button>
            {photoPreview && (
              <Box 
                component="img"
                src={photoPreview}
                alt="Preview"
                sx={{
                  width: 100,
                  height: 100,
                  objectFit: 'cover',
                  borderRadius: 1,
                  border: '2px solid',
                  borderColor: 'primary.main'
                }}
              />
            )}
          </Box>
          {errors.photo && (
            <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
              {errors.photo}
            </Typography>
          )}
        </Box>

        {/* Quantity Input Section */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" fontWeight="600" sx={{ mb: 1.5 }}>
            Item Condition
          </Typography>
          
          {/* Quick Action Buttons */}
          <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
            <Button
              variant={formData.damaged_quantity === '' || damagedQuantity === 0 ? 'contained' : 'outlined'}
              size="small"
              onClick={() => handleQuickAction('all_good')}
              startIcon={<CheckCircleOutlineIcon />}
              sx={{ textTransform: 'none' }}
            >
              All Good
            </Button>
            <Button
              variant={damagedQuantity === originalQuantity ? 'contained' : 'outlined'}
              size="small"
              color="error"
              onClick={() => handleQuickAction('all_damaged')}
              startIcon={<ErrorOutlineIcon />}
              sx={{ textTransform: 'none' }}
            >
              All Damaged
            </Button>
          </Box>

          {/* Damaged Quantity Input */}
          <TextField
            fullWidth
            label="Damaged Items"
            type="text"
            value={formData.damaged_quantity}
            onChange={(e) => handleChange('damaged_quantity', e.target.value)}
            onBlur={handleBlur}
            error={!!errors.damaged_quantity}
            helperText={errors.damaged_quantity || `Max: ${originalQuantity}`}
            InputProps={{
              endAdornment: <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>items</Typography>
            }}
            inputProps={{
              inputMode: 'numeric',
              pattern: '[0-9]*'
            }}
            sx={{ mb: 2 }}
          />

          {/* Visual Summary */}
          <Paper 
            elevation={0}
            sx={{ 
              p: 2, 
              bgcolor: condition === 'good' ? '#e8f5e9' : condition === 'damaged' ? '#ffebee' : '#fff3e0',
              borderRadius: 1,
              border: '1px solid',
              borderColor: condition === 'good' ? '#c8e6c9' : condition === 'damaged' ? '#ffcdd2' : '#ffe0b2'
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle2" fontWeight="600">
                Summary
              </Typography>
              <Chip 
                label={condition === 'good' ? 'All Good' : condition === 'damaged' ? 'All Damaged' : 'Partial'}
                color={condition === 'good' ? 'success' : condition === 'damaged' ? 'error' : 'warning'}
                size="small"
              />
            </Box>
            
            <Box sx={{ display: 'flex', gap: 3 }}>
              {/* Good Items */}
              <Box sx={{ flex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                  <CheckCircleIcon color="success" fontSize="small" />
                  <Typography variant="caption" color="text.secondary" fontWeight="600">
                    GOOD
                  </Typography>
                </Box>
                <Typography variant="h5" color="success.main" fontWeight="700">
                  {formData.damaged_quantity === '' ? originalQuantity : goodQuantity}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {goodQuantity === 1 ? 'item' : 'items'}
                </Typography>
              </Box>

              {/* Damaged Items */}
              {(damagedQuantity > 0 || formData.damaged_quantity !== '') && (
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                    <ErrorOutlineIcon color="error" fontSize="small" />
                    <Typography variant="caption" color="text.secondary" fontWeight="600">
                      DAMAGED
                    </Typography>
                  </Box>
                  <Typography variant="h5" color="error.main" fontWeight="700">
                    {damagedQuantity}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {damagedQuantity === 1 ? 'item' : 'items'}
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>
        </Box>

        {/* Remarks */}
        <Box sx={{ mb: 2 }}>
          <TextField
            fullWidth
            label="Remarks (Optional)"
            multiline
            rows={2}
            value={formData.remarks}
            onChange={(e) => handleChange('remarks', e.target.value)}
            placeholder="Add notes..."
          />
        </Box>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button 
          onClick={onClose}
          variant="outlined"
          disabled={loading}
        >
          Cancel
        </Button>
        <Button 
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : <CheckCircleIcon />}
        >
          {loading ? 'Verifying...' : 'Verify'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

VerifyReturnModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  item: PropTypes.object.isRequired,
  onSubmit: PropTypes.func.isRequired,
  loading: PropTypes.bool
};

VerifyReturnModal.defaultProps = {
  loading: false
};

export default VerifyReturnModal;