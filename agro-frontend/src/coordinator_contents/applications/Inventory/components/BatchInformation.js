/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import { 
  Grid, 
  TextField, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Typography, 
  Box, 
  Button, 
  Alert,
  Autocomplete
} from '@mui/material';
import { useState, useEffect } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axiosInstance from '../../../../api/axiosInstance';

function BatchInformation({ formData, setFormData }) {
  const [locations, setLocations] = useState([]);
  const [showNewLocationForm, setShowNewLocationForm] = useState(false);
  const [newLocationName, setNewLocationName] = useState('');
  const [newLocationAddress, setNewLocationAddress] = useState('');
  const [creatingLocation, setCreatingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');

  // ✅ Predefined source/supplier suggestions
  const [sourceSuggestions, setSourceSuggestions] = useState([
    'Department of Agriculture (DA)',
    'National Food Authority (NFA)',
    'Local Government Unit (LGU)',
    'Cooperative'
  ]);

  useEffect(() => {
    fetchLocations();
    loadRecentSources();
  }, []);

  const fetchLocations = async () => {
    try {
      const response = await axiosInstance.get('/api/inventory/locations');
      const data = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setLocations(data);
    } catch (err) {
      console.error('Error fetching locations:', err);
    }
  };

  // ✅ Load recently used sources from backend (optional)
  const loadRecentSources = async () => {
    try {
      const response = await axiosInstance.get('/api/inventory/recent-sources');
      const recentSources = Array.isArray(response.data) 
        ? response.data 
        : response.data?.data || [];
      
      // Merge with predefined suggestions (avoid duplicates)
      const allSources = [...new Set([...sourceSuggestions, ...recentSources])];
      setSourceSuggestions(allSources);
    } catch (err) {
      // If endpoint doesn't exist, just use predefined suggestions
      console.log('Recent sources endpoint not available, using predefined list');
    }
  };

  const handleCreateLocation = async () => {
    if (!newLocationName.trim()) {
      setLocationError('Location name is required');
      return;
    }

    setCreatingLocation(true);
    setLocationError('');

    try {
      const response = await axiosInstance.post('/api/inventory/locations', {
        name: newLocationName.trim(),
        address: newLocationAddress.trim() || null,
        location_type: 'warehouse',
        remarks: null
      });

      const newLocation = response.data.data || response.data;
      setLocations([...locations, newLocation]);
      setFormData({ ...formData, location: newLocation.id.toString() });
      setNewLocationName('');
      setNewLocationAddress('');
      setShowNewLocationForm(false);
    } catch (err) {
      console.error('Error creating location:', err);
      if (err.response?.status === 422 && err.response?.data?.errors) {
        const validationErrors = err.response.data.errors;
        const errorMessages = Object.values(validationErrors).flat().join(', ');
        setLocationError(`Validation failed: ${errorMessages}`);
      } else {
        setLocationError(err.response?.data?.message || err.response?.data?.error || 'Failed to create location');
      }
    } finally {
      setCreatingLocation(false);
    }
  };

  return (
    <Box sx={{ borderTop: '1px solid', borderColor: 'grey.200', pt: 3 }}>
      {/* Title */}
      <Typography variant="body2" fontWeight="600" sx={{ mb: 2, fontSize: '0.875rem', color: '#111827' }}>
        Batch Information
      </Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Batch Number *
          </Typography>
          <TextField
            fullWidth
            required
            value={formData.batchNumber || ''}
            onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
            placeholder="e.g., B2025-001"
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
            Quantity *
          </Typography>
          <TextField
            fullWidth
            required
            type="number"
            value={formData.quantity || ''}
            onChange={(e) => {
              const qty = e.target.value;
              setFormData((prev) => {
                const unitValue = parseFloat(prev.value) || 0;
                const totalValue = parseFloat(qty) * unitValue;
                return { ...prev, quantity: qty, totalValue: totalValue.toFixed(2) };
              });
            }}
            placeholder="0"
            inputProps={{ min: 1 }}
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
            Unit Cost (₱) *
          </Typography>
          <TextField
            fullWidth
            required
            type="number"
            value={formData.value || ''}
            onChange={(e) => {
              const unitCost = e.target.value;
              setFormData((prev) => {
                const quantity = parseFloat(prev.quantity) || 0;
                const totalValue = parseFloat(unitCost) * quantity;
                return { ...prev, value: unitCost, totalValue: totalValue.toFixed(2) };
              });
            }}
            placeholder="0.00"
            inputProps={{ step: '0.01', min: '0' }}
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
        <Grid item xs={12}>
          <Box sx={{ p: 2, backgroundColor: '#f0fdf4', borderRadius: 2, border: '1px solid', borderColor: '#bbf7d0' }}>
            <Typography variant="body2" sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#166534' }}>
              Total Value: ₱ {((parseFloat(formData.quantity) || 0) * (parseFloat(formData.value) || 0)).toFixed(2)}
            </Typography>
          </Box>
        </Grid>
        
        {/* Location field */}
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Inventory *
          </Typography>
          
          {!showNewLocationForm ? (
            <>
              {locations.length > 0 ? (
                <FormControl fullWidth>
                  <Select
                    value={formData.location || ''}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                    displayEmpty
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
                    <MenuItem value="" disabled>
                      <em>Select a location</em>
                    </MenuItem>
                    {locations.map((location) => (
                      <MenuItem key={location.id} value={location.id.toString()}>
                        {location.name} {location.address ? `(${location.address})` : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <Box 
                  sx={{ 
                    p: 2, 
                    backgroundColor: '#fef3c7', 
                    borderRadius: 2, 
                    border: '1px solid', 
                    borderColor: '#fbbf24',
                    mb: 1
                  }}
                >
                  <Typography variant="body2" sx={{ fontSize: '0.875rem', color: '#92400e' }}>
                    No locations available. Please create one first.
                  </Typography>
                </Box>
              )}
              
              <Button
                startIcon={<AddIcon />}
                onClick={() => setShowNewLocationForm(true)}
                sx={{
                  mt: 1,
                  textTransform: 'none',
                  fontSize: '0.875rem',
                  color: '#2563eb',
                  fontWeight: 500
                }}
                size="small"
              >
                {locations.length === 0 ? 'Create Location' : 'Add New Location'}
              </Button>
            </>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Typography variant="body2" sx={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: 500 }}>
                Create New Location:
              </Typography>
              
              {locationError && (
                <Alert severity="error" sx={{ fontSize: '0.875rem' }}>
                  {locationError}
                </Alert>
              )}
              
              <TextField
                fullWidth
                required
                label="Location Name"
                value={newLocationName}
                onChange={(e) => setNewLocationName(e.target.value)}
                placeholder="e.g., Warehouse A"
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
              
              <TextField
                fullWidth
                label="Address (Optional)"
                value={newLocationAddress}
                onChange={(e) => setNewLocationAddress(e.target.value)}
                placeholder="e.g., 123 Main St, City"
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
              
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="contained"
                  onClick={handleCreateLocation}
                  disabled={creatingLocation || !newLocationName.trim()}
                  sx={{
                    borderRadius: 2,
                    backgroundColor: '#2563eb',
                    '&:hover': { backgroundColor: '#1d4ed8' },
                    textTransform: 'none',
                    px: 2,
                    fontWeight: 500
                  }}
                  size="small"
                >
                  {creatingLocation ? 'Creating...' : 'Create Location'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setShowNewLocationForm(false);
                    setNewLocationName('');
                    setNewLocationAddress('');
                    setLocationError('');
                  }}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    px: 2,
                    borderColor: '#d1d5db',
                    color: '#6b7280',
                    '&:hover': {
                      borderColor: '#9ca3af',
                      backgroundColor: '#f9fafb'
                    }
                  }}
                  size="small"
                >
                  Cancel
                </Button>
              </Box>
            </Box>
          )}
        </Grid>
        
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Date Received *
          </Typography>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              value={formData.dateReceived ? new Date(formData.dateReceived) : new Date()}
              onChange={(newValue) => {
                if (newValue && !Number.isNaN(newValue.getTime())) {
                  const year = newValue.getFullYear();
                  const month = String(newValue.getMonth() + 1).padStart(2, '0');
                  const day = String(newValue.getDate()).padStart(2, '0');
                  setFormData({ ...formData, dateReceived: `${year}-${month}-${day}` });
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  fullWidth
                  required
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
              )}
            />
          </LocalizationProvider>
        </Grid>
        
        <Grid item xs={12} sm={6}>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Expiry Date
          </Typography>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              value={formData.expiryDate ? new Date(formData.expiryDate) : null}
              minDate={new Date()}
              onChange={(newValue) => {
                if (newValue && !Number.isNaN(newValue.getTime())) {
                  const year = newValue.getFullYear();
                  const month = String(newValue.getMonth() + 1).padStart(2, '0');
                  const day = String(newValue.getDate()).padStart(2, '0');
                  setFormData({ ...formData, expiryDate: `${year}-${month}-${day}` });
                } else {
                  setFormData({ ...formData, expiryDate: '' });
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  fullWidth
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
              )}
            />
          </LocalizationProvider>
        </Grid>
      </Grid>

      {/* Transaction Details Section */}
      <Box sx={{ borderTop: '1px solid', borderColor: 'grey.200', pt: 3, mt: 3 }}>
        <Typography variant="body2" fontWeight="600" sx={{ mb: 2, fontSize: '0.875rem', color: '#111827' }}>
          Transaction Details
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
              Transaction Type *
            </Typography>
            <FormControl fullWidth>
              <Select
                value={formData.transactionType || 'purchase'}
                onChange={(e) => setFormData({ ...formData, transactionType: e.target.value })}
                required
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
                <MenuItem value="purchase">Purchase</MenuItem>
                <MenuItem value="grant">Grant</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
              Reference Number
            </Typography>
            <TextField
              fullWidth
              value={formData.referenceNumber || ''}
              onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
              placeholder="e.g., PO-2025-045"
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
          
          {/* ✅ SOURCE/SUPPLIER WITH AUTOCOMPLETE */}
          <Grid item xs={12}>
            <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
              Source/Supplier *
            </Typography>
            <Autocomplete
              freeSolo
              options={sourceSuggestions}
              value={formData.source || ''}
              onChange={(event, newValue) => {
                setFormData({ ...formData, source: newValue || '' });
              }}
              onInputChange={(event, newInputValue) => {
                setFormData({ ...formData, source: newInputValue });
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  required
                  placeholder="e.g., Department of Agriculture or type your own"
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
              )}
              sx={{
                '& .MuiAutocomplete-listbox': {
                  fontSize: '0.875rem'
                }
              }}
            />
            <Typography 
              variant="caption" 
              sx={{ 
                mt: 0.5, 
                display: 'block', 
                color: '#6b7280',
                fontSize: '0.75rem'
              }}
            >
              Select from suggestions or type your own source/supplier
            </Typography>
          </Grid>
          
          <Grid item xs={12}>
            <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
              Remarks
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              value={formData.remarks || ''}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              placeholder="e.g., Delivery in good condition. All seals intact."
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
        </Grid>
      </Box>
    </Box>
  );
}

BatchInformation.propTypes = {
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired
};

export default BatchInformation;