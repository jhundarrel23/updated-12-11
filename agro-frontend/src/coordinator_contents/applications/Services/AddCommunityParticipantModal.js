/* eslint-disable no-restricted-globals */
/* eslint-disable no-unused-vars */
/* eslint-disable no-dupe-keys */
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Typography,
  Box,
  Chip,
  FormHelperText,
  Divider,
  Card,
  Stack,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import PetsIcon from '@mui/icons-material/Pets';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import InventoryIcon from '@mui/icons-material/Inventory';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import DeleteIcon from '@mui/icons-material/Delete';

// ============================================
// LIVESTOCK SPECIES OPTIONS
// ============================================
const LIVESTOCK_SPECIES = [
  'Bovine',
  'Bubaline', 
  'Caprine',
  'Ovine',
  'Porcine',
  'Equine',
  'Canine',
  'Feline',
  'Poultry'
];

// ============================================
// UNIT OPTIONS
// ============================================
const LIVESTOCK_UNIT_OPTIONS = ['head'];

const CROP_UNIT_OPTIONS = [
  'kg',
  'pcs',
  'pieces',
  'bags',
  'sacks',
  'liters',
  'gallons'
];

const AddWalkInParticipantModal = ({ 
  open, 
  onClose, 
  onAdd, 
  serviceCatalog,
  serviceItems = [],
  eventStatus = 'pending',
  isLoading = false
}) => {
  // Determine if this is a livestock sector
  const isLivestockSector = React.useMemo(() => {
    if (!serviceCatalog) return false;
    const sectorId = serviceCatalog.sector_id || serviceCatalog.sector?.id;
    const livestockSectorIds = [4, 5];
    const livestockSectorNames = ['Livestock', 'Animal Production', 'Livestock Production'];
    
    return livestockSectorIds.includes(sectorId) || 
           livestockSectorNames.some(name => 
             serviceCatalog.sector?.name?.toLowerCase().includes(name.toLowerCase()) ||
             serviceCatalog.name?.toLowerCase().includes(name.toLowerCase())
           );
  }, [serviceCatalog]);
  
  // Determine if registration is allowed based on event status
  const isRegistrationAllowed = React.useMemo(() => {
    return ['pending', 'scheduled', 'in_progress'].includes(eventStatus);
  }, [eventStatus]);
  
  // Get status-specific messaging
  const getStatusMessage = React.useMemo(() => {
    switch (eventStatus) {
      case 'pending':
        return {
          title: 'Pre-register Walk-in Participant',
          description: 'This event is scheduled for the future. Participants will be notified when the event becomes active.',
          alertType: 'info'
        };
      case 'scheduled':
        return {
          title: 'Register Walk-in Participant',
          description: 'This event is active today. Participants can receive services immediately.',
          alertType: 'success'
        };
      case 'in_progress':
        return {
          title: 'Add Walk-in Participant',
          description: 'This event is currently in progress. Participants can join the ongoing service.',
          alertType: 'warning'
        };
      case 'completed':
        return {
          title: 'Event Completed',
          description: 'This event has already been completed. No new participants can be added.',
          alertType: 'error'
        };
      case 'cancelled':
        return {
          title: 'Event Cancelled',
          description: 'This event has been cancelled. No new participants can be added.',
          alertType: 'error'
        };
      default:
        return {
          title: 'Register Walk-in Participant',
          description: 'Add a new walk-in participant to this service event.',
          alertType: 'info'
        };
    }
  }, [eventStatus]);
  
  const [formData, setFormData] = useState({
    owner_name: '',
    owner_contact: '',
    target_category: '',
    quantity: '',
    unit: 'head'
  });

  // ✅ NEW: Multiple service items state
  const [selectedItems, setSelectedItems] = useState([]);
  const [currentItem, setCurrentItem] = useState({
    service_item_id: '',
    quantity: '',
    remarks: ''
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!open) {
      const defaultUnit = isLivestockSector ? 'head' : 'kg';
      setFormData({
        owner_name: '',
        owner_contact: '',
        target_category: '',
        quantity: '',
        unit: defaultUnit
      });
      setSelectedItems([]);
      setCurrentItem({
        service_item_id: '',
        quantity: '',
        remarks: ''
      });
      setErrors({});
      setSubmitError('');
    }
  }, [open, isLivestockSector]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev, 
      [field]: value
    }));

    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }

    if (submitError) {
      setSubmitError('');
    }
  };

  // ✅ NEW: Add item to selected items list
  const handleAddItem = () => {
    if (!currentItem.service_item_id) {
      setSubmitError('Please select a service item');
      return;
    }

    if (!currentItem.quantity || parseFloat(currentItem.quantity) <= 0) {
      setSubmitError('Please enter a valid quantity for the item');
      return;
    }

    // Check if item already added
    const exists = selectedItems.find(item => item.service_item_id === currentItem.service_item_id);
    if (exists) {
      setSubmitError('This item is already added. Please remove it first to add again.');
      return;
    }

    const selectedServiceItem = serviceItems.find(item => item.id === currentItem.service_item_id);
    
    setSelectedItems(prev => [...prev, {
      service_item_id: currentItem.service_item_id,
      item_name: selectedServiceItem?.item_name || selectedServiceItem?.name || 'Unknown Item',
      quantity: currentItem.quantity,
      unit: selectedServiceItem?.unit || 'pcs',
      inventory_id: selectedServiceItem?.inventory_id || null,
      remarks: currentItem.remarks || ''
    }]);

    // Reset current item form
    setCurrentItem({
      service_item_id: '',
      quantity: '',
      remarks: ''
    });
    setSubmitError('');
  };

  // ✅ NEW: Remove item from selected items list
  const handleRemoveItem = (index) => {
    setSelectedItems(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};

    // Owner name validation
    if (!formData.owner_name || !formData.owner_name.trim()) {
      newErrors.owner_name = 'Owner name is required';
    } else if (formData.owner_name.trim().length < 2) {
      newErrors.owner_name = 'Owner name must be at least 2 characters';
    }

    // Contact validation (optional but if provided, should be valid)
    if (formData.owner_contact && formData.owner_contact.trim()) {
      const phoneRegex = /^(\+63|0)[0-9]{10}$/;
      if (!phoneRegex.test(formData.owner_contact.replace(/\s/g, ''))) {
        newErrors.owner_contact = 'Please enter a valid Philippine phone number';
      }
    }

    // Species validation - only required for livestock sectors
    if (isLivestockSector && !formData.target_category) {
      newErrors.target_category = 'Species is required';
    }

    // Quantity validation
    if (!formData.quantity || formData.quantity === '') {
      newErrors.quantity = 'Quantity is required';
    } else {
      const qty = parseFloat(formData.quantity);
      if (isNaN(qty) || qty < 1) {
        newErrors.quantity = 'Quantity must be at least 1';
      } else if (!Number.isInteger(qty)) {
        newErrors.quantity = 'Quantity must be a whole number';
      }
    }

    // Unit validation
    if (!formData.unit) {
      newErrors.unit = 'Unit is required';
    }

    // ✅ NEW: Validate at least one item is selected (if items are available)
    if (serviceItems.length > 0 && selectedItems.length === 0) {
      newErrors.service_items = 'Please add at least one service item';
    }

    // Enforce community-only rule for livestock owners when service is registered-only
    const catalogType = (serviceCatalog?.event_type || serviceCatalog?.type || '').toLowerCase();
    const isRegisteredOnly = catalogType === 'registered' || catalogType === 'beneficiary';
    if (isLivestockSector && isRegisteredOnly) {
      newErrors.form = 'This service is for registered beneficiaries only. Community livestock owners cannot be added.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setSubmitError('');
    
    if (!onAdd || typeof onAdd !== 'function') {
      setSubmitError('onAdd function is not provided');
      return;
    }

    if (!serviceCatalog || !serviceCatalog.id) {
      setSubmitError('Service catalog information is missing');
      return;
    }

    try {
      const participantData = {
        owner_name: formData.owner_name.trim(),
        owner_contact: formData.owner_contact ? formData.owner_contact.trim() : '',
        target_category: isLivestockSector ? formData.target_category : (serviceCatalog.name || 'Crop'),
        quantity: parseFloat(formData.quantity),
        unit: formData.unit,
        service_catalog_id: serviceCatalog.id,
        // ✅ NEW: Send multiple service items
        service_items: selectedItems.map(item => ({
          service_item_id: item.service_item_id,
          inventory_id: item.inventory_id,
          item_name: item.item_name,
          quantity: parseFloat(item.quantity),
          unit: item.unit,
          remarks: item.remarks || null
        }))
      };

      console.log('📤 Submitting walk-in participant with multiple items:', participantData);

      await onAdd(participantData);
      
      handleClose();
    } catch (error) {
      console.error('❌ Error submitting participant:', error);
      
      if (error.response && error.response.data) {
        if (error.response.data.errors) {
          const serverErrors = error.response.data.errors;
          setErrors(serverErrors);
        } else if (error.response.data.error) {
          setSubmitError(error.response.data.error);
        } else {
          setSubmitError('Failed to add participant');
        }
      } else if (error.message) {
        setSubmitError(error.message);
      } else {
        setSubmitError('An unexpected error occurred');
      }
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter' && !isLoading) {
      event.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose} 
      maxWidth="md" 
      fullWidth
      disableEscapeKeyDown={isLoading}
      PaperProps={{
        sx: {
          borderRadius: 2
        }
      }}
    >
      <DialogTitle sx={{ 
        borderBottom: '1px solid',
        borderColor: 'divider',
        pb: 2
      }}>
        <Typography variant="h6" fontWeight="600">
          {getStatusMessage.title}
        </Typography>
        {serviceCatalog && (
          <Box display="flex" alignItems="center" gap={1} mt={1}>
            <Typography variant="body2" color="text.secondary">
              Service:
            </Typography>
            <Chip 
              label={serviceCatalog.name || 'Unknown Service'} 
              color="primary"
              size="small"
              variant="outlined"
            />
          </Box>
        )}
      </DialogTitle>

      <DialogContent sx={{ pt: 3, pb: 2 }}>
        {/* Event Status Alert */}
        <Alert severity={getStatusMessage.alertType} sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>Event Status: {eventStatus.toUpperCase()}</strong><br />
            {getStatusMessage.description}
          </Typography>
        </Alert>

        {submitError && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {submitError}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Owner Information Section */}
          <Grid item xs={12}>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <PersonIcon sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle1" fontWeight="600">
                Owner Information
              </Typography>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label={isLivestockSector ? "Animal Owner Name" : "Participant Name"}
                  value={formData.owner_name}
                  onChange={(e) => handleInputChange('owner_name', e.target.value)}
                  onKeyPress={handleKeyPress}
                  error={!!errors.owner_name}
                  helperText={errors.owner_name || (isLivestockSector ? 'Full name of livestock owner' : 'Full name of participant')}
                  disabled={isLoading}
                  required
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Contact Number"
                  value={formData.owner_contact}
                  onChange={(e) => handleInputChange('owner_contact', e.target.value)}
                  onKeyPress={handleKeyPress}
                  error={!!errors.owner_contact}
                  helperText={errors.owner_contact || 'Phone number (optional)'}
                  disabled={isLoading}
                  placeholder="e.g., 09171234567"
                />
              </Grid>
            </Grid>
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          {/* Animal Information Section */}
          <Grid item xs={12}>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <PetsIcon sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle1" fontWeight="600">
                {isLivestockSector ? 'Animal Information' : 'Participant Information'}
              </Typography>
            </Box>

            <Grid container spacing={2}>
              {isLivestockSector && (
                <Grid item xs={12}>
                  <FormControl fullWidth error={!!errors.target_category}>
                    <InputLabel>Species *</InputLabel>
                    <Select
                      value={formData.target_category}
                      label="Species *"
                      onChange={(e) => handleInputChange('target_category', e.target.value)}
                      disabled={isLoading}
                    >
                      {LIVESTOCK_SPECIES.map((species) => (
                        <MenuItem key={species} value={species}>
                          {species}
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText>
                      {errors.target_category || 'Species of livestock animal'}
                    </FormHelperText>
                  </FormControl>
                </Grid>
              )}

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  type="number"
                  label={isLivestockSector ? "Total Number of Animals" : "Total Quantity"}
                  value={formData.quantity}
                  onChange={(e) => handleInputChange('quantity', e.target.value)}
                  onKeyPress={handleKeyPress}
                  error={!!errors.quantity}
                  helperText={errors.quantity || (isLivestockSector ? 'Total count of all animals' : 'Total quantity')}
                  inputProps={{ 
                    min: 1,
                    step: 1
                  }}
                  disabled={isLoading}
                  required
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth error={!!errors.unit}>
                  <InputLabel>Unit</InputLabel>
                  <Select
                    value={formData.unit}
                    label="Unit"
                    onChange={(e) => handleInputChange('unit', e.target.value)}
                    disabled={isLoading}
                  >
                    {(isLivestockSector ? LIVESTOCK_UNIT_OPTIONS : CROP_UNIT_OPTIONS).map((unit) => (
                      <MenuItem key={unit} value={unit}>
                        {unit}
                      </MenuItem>
                    ))}
                  </Select>
                  <FormHelperText>
                    {errors.unit || 'Unit of measurement'}
                  </FormHelperText>
                </FormControl>
              </Grid>
            </Grid>
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          {/* ✅ ENHANCED: Service Items Section with Multiple Items Support */}
          {serviceItems.length > 0 && (
            <>
              <Grid item xs={12}>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <InventoryIcon sx={{ color: 'text.secondary' }} />
                  <Typography variant="subtitle1" fontWeight="600">
                    Service Items
                  </Typography>
                  {selectedItems.length > 0 && (
                    <Chip 
                      label={`${selectedItems.length} item(s) added`}
                      color="success"
                      size="small"
                    />
                  )}
                </Box>

                {errors.service_items && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {errors.service_items}
                  </Alert>
                )}

                {/* Add Item Form */}
                <Card variant="outlined" sx={{ p: 2, bgcolor: '#f8f9fa', mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" gutterBottom fontWeight="600">
                    Add service items that will be used:
                  </Typography>
                  
                  <Grid container spacing={2} alignItems="flex-start" sx={{ mt: 0.5 }}>
                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth size="small">
                        <InputLabel>Select Item</InputLabel>
                        <Select
                          value={currentItem.service_item_id}
                          label="Select Item"
                          onChange={(e) => setCurrentItem(prev => ({
                            ...prev,
                            service_item_id: e.target.value
                          }))}
                          disabled={isLoading}
                        >
                          {serviceItems.map((item) => (
                            <MenuItem key={item.id} value={item.id}>
                              <Box>
                                <Typography variant="body2" fontWeight="600">
                                  {item.item_name || item.name || 'Service Item'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Unit: {item.unit || 'pcs'}
                                  {item.inventory_id && ' • From Inventory'}
                                </Typography>
                              </Box>
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={3}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Quantity"
                        value={currentItem.quantity}
                        onChange={(e) => setCurrentItem(prev => ({
                          ...prev,
                          quantity: e.target.value
                        }))}
                        inputProps={{ min: 0.01, step: 0.01 }}
                        disabled={isLoading}
                      />
                    </Grid>

                    <Grid item xs={12} md={3}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Remarks (Optional)"
                        value={currentItem.remarks}
                        onChange={(e) => setCurrentItem(prev => ({
                          ...prev,
                          remarks: e.target.value
                        }))}
                        disabled={isLoading}
                        placeholder="e.g., Left leg"
                      />
                    </Grid>

                    <Grid item xs={12} md={2}>
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<AddCircleIcon />}
                        onClick={handleAddItem}
                        disabled={isLoading || !currentItem.service_item_id || !currentItem.quantity}
                        sx={{ height: '40px' }}
                      >
                        Add
                      </Button>
                    </Grid>
                  </Grid>
                </Card>

                {/* ✅ NEW: Items Table */}
                {selectedItems.length > 0 && (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                          <TableCell><strong>Item Name</strong></TableCell>
                          <TableCell align="center"><strong>Quantity</strong></TableCell>
                          <TableCell align="center"><strong>Unit</strong></TableCell>
                          <TableCell><strong>Remarks</strong></TableCell>
                          <TableCell align="center"><strong>Action</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {selectedItems.map((item, index) => (
                          <TableRow key={index} hover>
                            <TableCell>{item.item_name}</TableCell>
                            <TableCell align="center">{item.quantity}</TableCell>
                            <TableCell align="center">{item.unit}</TableCell>
                            <TableCell>{item.remarks || '-'}</TableCell>
                            <TableCell align="center">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleRemoveItem(index)}
                                disabled={isLoading}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Grid>

              <Grid item xs={12}>
                <Divider />
              </Grid>
            </>
          )}

          {/* Info Alert */}
          <Grid item xs={12}>
            <Alert severity="info" variant="outlined">
              <Typography variant="body2">
                <strong>{eventStatus === 'pending' ? 'Pre-registration:' : 'Registration:'}</strong> 
                {selectedItems.length > 0 && ` ${selectedItems.length} service item(s) will be allocated. `}
                Service completion status will be recorded {eventStatus === 'pending' ? 'when the event becomes active' : 'after the service is provided'}.
              </Typography>
            </Alert>
          </Grid>
        </Grid>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2.5 }}>
        <Button 
          onClick={handleClose} 
          disabled={isLoading}
          sx={{ textTransform: 'none' }}
        >
          Cancel
        </Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={
            isLoading || 
            !isRegistrationAllowed || 
            !formData.owner_name || 
            (isLivestockSector && !formData.target_category) || 
            !formData.quantity ||
            (serviceItems.length > 0 && selectedItems.length === 0)
          }
          sx={{ textTransform: 'none' }}
        >
          {isLoading ? 'Registering...' : (eventStatus === 'pending' ? 'Pre-register Participant' : 'Register Participant')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddWalkInParticipantModal;