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

        console.log('Creating item with payload:', itemPayload);
        const itemResponse = await axiosInstance.post('/api/inventory/items', itemPayload);
        itemId = itemResponse.data.id || itemResponse.data.data?.id;
        console.log('Item created with ID:', itemId);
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

      // Create batch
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

      console.log('Creating batch with payload:', batchPayload);
      const batchResponse = await axiosInstance.post('/api/inventory/batches', batchPayload);
      const batchId = batchResponse.data.id || batchResponse.data.data?.id;
      console.log('Batch created with ID:', batchId);

      // Create stock record
      try {
        // Get current user ID
        let currentUserId = null;
        try {
          const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
          if (userStr) {
            const user = JSON.parse(userStr);
            currentUserId = user.id || user.user_id;
          }
        } catch (userErr) {
          console.error('Error getting user ID:', userErr);
        }

        const stockPayload = {
          inventory_id: itemId,
          inventory_batch_id: batchId,
          quantity: quantity,
          movement_type: 'stock_in',
          transaction_type: formData.transactionType || 'purchase',
          unit_cost: unitValue,
          total_value: totalValue,
          reference_number: formData.referenceNumber || formData.batchNumber.trim(),
          source: formData.source || 'Manual Entry',
          transaction_date: dateReceived,
          expiry_date: expiryDate,
          remarks: formData.remarks || `Batch ${formData.batchNumber.trim()} - Stock In`,
          status: 'approved',
          is_verified: true,
          transacted_by: currentUserId
        };
        
        console.log('Creating stock with payload:', stockPayload);
        const stockResponse = await axiosInstance.post('/api/inventory/stocks', stockPayload);
        const stockId = stockResponse.data.id || stockResponse.data.data?.id;
        console.log('Stock created with ID:', stockId);

        // Upload attachments if any
        if (attachments.length > 0 && stockId) {
          console.log(`📎 Uploading ${attachments.length} attachment(s) for stock ID: ${stockId}`);
          
          const uploadPromises = attachments.map((file, index) => {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);
            formDataUpload.append('inventory_stock_id', stockId);
            
            console.log(`📤 Uploading attachment ${index + 1}/${attachments.length}:`, {
              name: file.name,
              size: `${(file.size / 1024).toFixed(2)} KB`,
              type: file.type,
              stockId: stockId
            });
            
            // ✅ Don't set Content-Type - let browser handle it with boundary
            return axiosInstance.post('/api/inventory/attachments', formDataUpload, {
              timeout: 30000 // 30 second timeout
            }).then((response) => {
              console.log(`✅ Successfully uploaded attachment ${index + 1}:`, response.data);
              return { success: true, data: response.data };
            }).catch((uploadErr) => {
              console.error(`❌ Error uploading attachment ${index + 1} (${file.name}):`, {
                message: uploadErr.message,
                response: uploadErr.response?.data,
                status: uploadErr.response?.status,
                statusText: uploadErr.response?.statusText
              });
              return { success: false, error: uploadErr, fileName: file.name };
            });
          });
          
          const results = await Promise.allSettled(uploadPromises);
          const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
          const failed = results.filter(r => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success)).length;
          
          console.log(`📊 Attachment upload complete: ${successful} successful, ${failed} failed`);
          
          if (failed > 0) {
            const failedFiles = results
              .filter(r => r.status === 'fulfilled' && !r.value.success)
              .map(r => r.value.fileName)
              .join(', ');
            console.warn('⚠️ Failed attachments:', failedFiles);
            setError(`Item saved successfully, but ${failed} attachment(s) failed to upload: ${failedFiles}`);
          }
        }
      } catch (stockErr) {
        console.error('❌ Error creating stock record:', stockErr);
        setError('Item and batch created, but stock record failed. Please check logs.');
      }

      // Call onSubmit callback
      if (onSubmit) {
        onSubmit({ 
          itemId, 
          batchId: batchId || batchResponse.data.id,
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