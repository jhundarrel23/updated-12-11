/* eslint-disable no-restricted-globals */
/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  Box,
  CircularProgress,
  Alert
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import axiosInstance from '../../../api/axiosInstance';
import Step1SelectItem from './components/Step1SelectItem';
import Step2BatchDetails from './components/Step2BatchDetails';

function AddItemModal({ open, onClose, onSubmit }) {
  const [step, setStep] = useState(1);
  const [selectedExisting, setSelectedExisting] = useState(null);
  const [existingItems, setExistingItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    category: 'aid',
    unit: 'bag',
    batchNumber: '',
    quantity: '',
    location: '',
    expiryDate: '',
    value: '',
    dateReceived: new Date().toISOString().split('T')[0],
    transactionType: 'purchase',
    referenceNumber: '',
    source: '',
    remarks: ''
  });

  useEffect(() => {
    if (open) {
      loadExistingItems();
      // Reset form when modal opens
      setStep(1);
      setSelectedExisting(null);
      setSearchQuery('');
      setAttachments([]);
      setFormData({
        code: '',
        name: '',
        category: 'aid',
        unit: 'bag',
        batchNumber: '',
        quantity: '',
        location: '',
        expiryDate: '',
        value: '',
        dateReceived: new Date().toISOString().split('T')[0],
        transactionType: 'purchase',
        referenceNumber: '',
        source: '',
        remarks: ''
      });
      setError('');
    }
  }, [open]);

  const loadExistingItems = async () => {
    try {
      setLoadingItems(true);
      const response = await axiosInstance.get('/api/inventory/items');
      const data = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setExistingItems(data);
    } catch (err) {
      console.error('Error loading items:', err);
      setExistingItems([]);
    } finally {
      setLoadingItems(false);
    }
  };

  const filteredItems = existingItems.filter(item => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      (item.item_name && item.item_name.toLowerCase().includes(query)) ||
      (item.item_code && item.item_code.toLowerCase().includes(query))
    );
  });

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setAttachments(prev => [...prev, ...files]);
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSelectExisting = (item) => {
    setSelectedExisting(item);
    setFormData(prev => ({
      ...prev,
      code: item.item_code || '',
      name: item.item_name || '',
      category: item.category || 'aid',
      unit: item.unit_of_measure || 'bag'
    }));
    setStep(2);
  };

  const handleCreateNew = () => {
    setSelectedExisting(null);
    setFormData(prev => ({
      ...prev,
      code: '',
      name: '',
      category: 'aid',
      unit: 'bag'
    }));
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    // Validation
    if (!formData.batchNumber || !formData.quantity || !formData.value || !formData.location || !formData.source) {
      setError('Please fill in all required fields: batch number, quantity, unit cost, location, and source/supplier');
      setSubmitting(false);
      return;
    }

    if (!selectedExisting && (!formData.name || !formData.code)) {
      setError('Please fill in item name and code');
      setSubmitting(false);
      return;
    }

    try {
      let itemId;
      const quantity = parseInt(formData.quantity) || 0;
      const unitValue = parseFloat(formData.value) || 0;
      const totalValue = unitValue * quantity;
      
      // Create or use existing item
      if (selectedExisting) {
        itemId = selectedExisting.id;
      } else {
        const itemPayload = {
          item_name: formData.name.trim(),
          item_code: formData.code.trim() || null,
          unit_of_measure: formData.unit || null,
          category: formData.category || 'aid',
          is_trackable_stock: true,
          description: null
        };
        const itemResponse = await axiosInstance.post('/api/inventory/items', itemPayload);
        itemId = itemResponse.data.id || itemResponse.data.data?.id;
      }
      
      // Validate location ID
      let locationId = formData.location;
      if (locationId && typeof locationId === 'string' && !locationId.match(/^\d+$/)) {
        const locationsResponse = await axiosInstance.get('/api/inventory/locations');
        const locations = Array.isArray(locationsResponse.data) ? locationsResponse.data : locationsResponse.data?.data || [];
        if (locations.length > 0) {
          locationId = locations[0].id;
        } else {
          throw new Error('No inventory location available. Please create a location first.');
        }
      }
      
      if (!locationId || locationId === '') {
        throw new Error('Please select a location for the batch.');
      }

      // Prepare dates
      const dateReceived = formData.dateReceived || new Date().toISOString().split('T')[0];
      let expiryDate = null;
      if (formData.expiryDate) {
        const parsedDate = new Date(formData.expiryDate);
        if (!isNaN(parsedDate.getTime())) {
          expiryDate = parsedDate.toISOString().split('T')[0];
        }
      }

      // ✅ FIXED: Create batch (backend creates stock automatically)
      const batchPayload = {
        inventory_id: itemId,
        batch_number: formData.batchNumber.trim(),
        date_received: dateReceived,
        expiry_date: expiryDate,
        current_balance: quantity,
        unit_cost: unitValue,
        inventory_location_id: parseInt(locationId, 10),
        remarks: formData.remarks || null,
        source: formData.source || 'Manual Entry'
      };
      const batchResponse = await axiosInstance.post('/api/inventory/batches', batchPayload);
      
      // ✅ FIXED: Correctly extract stock_id from response with multiple fallbacks
      const responseData = batchResponse.data?.data || batchResponse.data;
      const stockId = responseData?.stock_id || 
                      batchResponse.data?.stock_id ||
                      responseData?.batch?.stock_id;
      const batchId = responseData?.batch?.id || responseData?.id || batchResponse.data?.id;
      if (!stockId) {
        console.error('❌ Stock ID not returned from backend!', {
          fullResponse: batchResponse.data,
          responseData: responseData,
          attemptedPaths: [
            'responseData.stock_id',
            'batchResponse.data.stock_id',
            'responseData.batch.stock_id'
          ]
        });
        throw new Error('Stock creation failed - no stock_id returned');
      }

      // ✅ Upload attachments to the stock that backend created
      if (attachments.length > 0 && stockId) {
        const uploadPromises = attachments.map((file, index) => {
          const formDataUpload = new FormData();
          formDataUpload.append('file', file);
          formDataUpload.append('inventory_stock_id', stockId);
          
          return axiosInstance.post('/api/inventory/attachments', formDataUpload, {
            timeout: 30000
          }).then((response) => {
            return { success: true, data: response.data };
          }).catch((uploadErr) => {
            console.error(`❌ Error uploading attachment ${index + 1} (${file.name}):`, {
              message: uploadErr.message,
              response: uploadErr.response?.data,
              status: uploadErr.response?.status
            });
            return { success: false, error: uploadErr, fileName: file.name };
          });
        });
        
        const results = await Promise.allSettled(uploadPromises);
        const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
        const failed = results.filter(r => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success)).length;
        if (failed > 0) {
          const failedFiles = results
            .filter(r => r.status === 'fulfilled' && !r.value.success)
            .map(r => r.value.fileName)
            .join(', ');
          console.warn('⚠️ Some attachments failed:', failedFiles);
          setError(`Item saved successfully, but ${failed} attachment(s) failed to upload: ${failedFiles}`);
        }
      }

      // Call onSubmit callback
      if (onSubmit) {
        onSubmit({ 
          itemId, 
          batchId,
          stockId,
          batchData: batchPayload 
        });
      }

      // Only close if no errors
      if (!error) {
        onClose();
      }
    } catch (err) {
      console.error('❌ Error saving:', err);
      if (err.response?.status === 422 && err.response?.data?.errors) {
        const validationErrors = err.response.data.errors;
        const errorMessages = Object.values(validationErrors).flat().join(', ');
        setError(`Validation failed: ${errorMessages}`);
      } else {
        setError(err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to save. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxHeight: '90vh',
          overflow: 'auto'
        }
      }}
      BackdropProps={{
        sx: {
          backgroundColor: 'rgba(0, 0, 0, 0.5)'
        },
        onClick: onClose
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 3,
          borderBottom: '1px solid',
          borderColor: 'grey.200',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Box>
          <Typography variant="h6" fontWeight="bold" sx={{ fontSize: '1.25rem', color: '#111827' }}>
            {step === 1 ? 'Select or Create Item' : 'Add Batch Details'}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, fontSize: '0.875rem', color: '#6b7280' }}>
            Step {step} of 2
          </Typography>
        </Box>
        <IconButton 
          onClick={onClose} 
          sx={{ 
            color: '#6b7280',
            '&:hover': { backgroundColor: '#f3f4f6' },
            borderRadius: 2,
            p: 1
          }}
        >
          <CloseIcon />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 0, overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        {error && (
          <Box sx={{ p: 3, pb: 0 }}>
            <Alert severity="error" onClose={() => setError('')}>
              {error}
            </Alert>
          </Box>
        )}

        {step === 1 ? (
          <Step1SelectItem
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filteredItems={filteredItems}
            handleSelectExisting={handleSelectExisting}
            handleCreateNew={handleCreateNew}
            loading={loadingItems}
          />
        ) : (
          <Step2BatchDetails
            formData={formData}
            setFormData={setFormData}
            selectedExisting={selectedExisting}
            attachments={attachments}
            handleFileSelect={handleFileSelect}
            removeAttachment={removeAttachment}
            handleSubmit={handleSubmit}
            setStep={setStep}
            onClose={onClose}
            submitting={submitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

AddItemModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func
};

export default AddItemModal;