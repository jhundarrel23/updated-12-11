/* eslint-disable no-alert */
import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Card,
  CircularProgress,
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  TablePagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  Chip
} from '@mui/material';
import axiosInstance from '../../../api/axiosInstance';

function BatchList({ defaultInventoryId }) {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');

  // Filter state
  const [inventoryId, setInventoryId] = useState(defaultInventoryId || 'all');
  const [locationId, setLocationId] = useState('all');
  const [status, setStatus] = useState('all'); // all | active | expired | near_expiry

  // Options
  const [inventoryOptions, setInventoryOptions] = useState([]);
  const [locationOptions, setLocationOptions] = useState([]);

  // Inline add location state
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [newLocation, setNewLocation] = useState({ name: '', code: '', type: 'warehouse' });
  const [addingLocation, setAddingLocation] = useState(false);

  // Add modal
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    inventory_id: '',
    inventory_location_id: '',
    batch_number: '',
    date_received: '',
    expiry_date: '',
    source: '',
    current_balance: '',
    unit_cost: '',
    remarks: ''
  });
  const [saving, setSaving] = useState(false);

  const fetchOptions = async () => {
    try {
      const [invRes, locRes] = await Promise.all([
        axiosInstance.get('/api/inventory/items'),
        axiosInstance.get('/api/inventory/locations')
      ]);
      const invData = Array.isArray(invRes.data) ? invRes.data : invRes.data.data || [];
      const locData = Array.isArray(locRes.data) ? locRes.data : locRes.data.data || [];
      setInventoryOptions(invData);
      setLocationOptions(locData);
    } catch (e) {
      // ignore silently, table can still work
    }
  };

  const fetchBatches = async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (inventoryId !== 'all') params.append('inventory_id', inventoryId);
      if (locationId !== 'all') params.append('location_id', locationId);
      if (status === 'expired') params.append('is_expired', 'true');
      if (status === 'active') params.append('is_expired', 'false');
      if (status === 'near_expiry') params.append('near_expiry', 'true');
      params.append('per_page', '100');

      const res = await axiosInstance.get(`/api/inventory/batches?${params.toString()}`);
      const data = Array.isArray(res.data) ? res.data : res.data.data || [];
      setBatches(data);
    } catch (err) {
      setError(
        err.response?.data?.message || err.response?.statusText || 'Failed to load inventory batches'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, []);

  useEffect(() => {
    if (defaultInventoryId) setInventoryId(defaultInventoryId);
  }, [defaultInventoryId]);

  useEffect(() => {
    fetchBatches();
  }, [inventoryId, locationId, status]);

  const handlePageChange = (_, newPage) => setPage(newPage);
  const handleLimitChange = (e) => setLimit(parseInt(e.target.value, 10));

  const filtered = batches.filter((b) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (b.batch_number || '').toLowerCase().includes(q) ||
      (b.inventory?.item_name || '').toLowerCase().includes(q) ||
      (b.location?.name || '').toLowerCase().includes(q)
    );
  });
  const paginated = filtered.slice(page * limit, page * limit + limit);

  const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');
  const formatCurrency = (n) =>
    typeof n === 'number'
      ? `₱${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : n
      ? `₱${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '—';

  const handleAddLocation = async () => {
    if (!newLocation.name || !newLocation.code) {
      alert('Please provide both name and code for the location');
      return;
    }
    
    setAddingLocation(true);
    try {
      const response = await axiosInstance.post('/api/inventory/locations', newLocation);
      // Add to options and select it
      setLocationOptions([...locationOptions, response.data.data]);
      setNewLocation({ name: '', code: '', type: 'warehouse' });
      setShowAddLocation(false);
      alert('✅ Location added successfully!');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add location');
    } finally {
      setAddingLocation(false);
    }
  };

  const openAdd = () => setAddOpen(true);
  const closeAdd = () => {
    setAddOpen(false);
    setAddForm({
      inventory_id: '',
      inventory_location_id: '',
      batch_number: '',
      date_received: '',
      expiry_date: '',
      source: '',
      current_balance: '',
      unit_cost: '',
      remarks: ''
    });
  };

  const submitAdd = async () => {
    try {
      setSaving(true);
      const payload = {
        ...addForm,
        current_balance: addForm.current_balance ? Number(addForm.current_balance) : 0,
        unit_cost: addForm.unit_cost ? Number(addForm.unit_cost) : 0
      };
      await axiosInstance.post('/api/inventory/batches', payload);
      closeAdd();
      fetchBatches();
    } catch (e) {
      alert(
        e.response?.data?.message || e.response?.data?.errors ? JSON.stringify(e.response.data.errors) : 'Failed to create batch'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card sx={{ p: 2 }}>
        <Box display="flex" justifyContent="center" alignItems="center" height={200}>
          <CircularProgress />
        </Box>
      </Card>
    );
  }

  if (error) {
    return (
      <Card sx={{ p: 2 }}>
        <Typography color="error">{error}</Typography>
        <Button variant="contained" onClick={fetchBatches} sx={{ mt: 2 }}>
          Try Again
        </Button>
      </Card>
    );
  }

  return (
    <Card sx={{ p: 2 }}>
      <Box display="flex" gap={2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Box display="flex" gap={2} alignItems="center" sx={{ flexWrap: 'wrap' }}>
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Inventory</InputLabel>
            <Select value={inventoryId} label="Inventory" onChange={(e) => setInventoryId(e.target.value)}>
              <MenuItem value="all">All Items</MenuItem>
              {inventoryOptions.map((i) => (
                <MenuItem key={i.id} value={i.id}>{i.item_name}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Location</InputLabel>
            <Select value={locationId} label="Location" onChange={(e) => setLocationId(e.target.value)}>
              <MenuItem value="all">All Locations</MenuItem>
              {locationOptions.map((l) => (
                <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>
              ))}
              <Divider />
              <MenuItem onClick={() => setShowAddLocation(true)} sx={{ color: 'primary.main', fontWeight: 600 }}>
                + Add New Location
              </MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Status</InputLabel>
            <Select value={status} label="Status" onChange={(e) => setStatus(e.target.value)}>
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="expired">Expired</MenuItem>
              <MenuItem value="near_expiry">Near Expiry</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Box display="flex" gap={1} alignItems="center">
          <TextField
            size="small"
            placeholder="Search batch, item, or location"
            value={search}
            onChange={(e) => { setPage(0); setSearch(e.target.value); }}
          />
          <Button variant="contained" onClick={openAdd}>Add Batch</Button>
        </Box>
      </Box>

      {/* Inline Add Location Form */}
      {showAddLocation && (
        <Box 
          sx={{ 
            mb: 2, 
            p: 2, 
            bgcolor: 'grey.50', 
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'grey.300'
          }}
        >
          <Typography variant="subtitle2" fontWeight={600} mb={2}>
            Add New Location
          </Typography>
          <Box display="flex" gap={2} alignItems="flex-start">
            <TextField
              size="small"
              label="Location Name"
              value={newLocation.name}
              onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
              sx={{ flex: 1 }}
              required
            />
            <TextField
              size="small"
              label="Code"
              value={newLocation.code}
              onChange={(e) => setNewLocation({ ...newLocation, code: e.target.value })}
              sx={{ flex: 1 }}
              required
            />
            <Button 
              variant="contained" 
              onClick={handleAddLocation}
              disabled={addingLocation}
              sx={{ minWidth: 100 }}
            >
              {addingLocation ? <CircularProgress size={20} /> : 'Save'}
            </Button>
            <Button 
              variant="outlined" 
              onClick={() => {
                setShowAddLocation(false);
                setNewLocation({ name: '', code: '', type: 'warehouse' });
              }}
            >
              Cancel
            </Button>
          </Box>
        </Box>
      )}

      <TableContainer sx={{ border: '1px solid', borderColor: 'grey.200', borderRadius: 1 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.50' }}>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>BATCH #</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>ITEM</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>LOCATION</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>CURRENT BALANCE</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>UNIT COST</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>DATE RECEIVED</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>EXPIRY DATE</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>STATUS</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No batches found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Try adjusting filters.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((b) => (
                <TableRow key={b.id} hover>
                  <TableCell>{b.batch_number}</TableCell>
                  <TableCell>{b.inventory?.item_name || '—'}</TableCell>
                  <TableCell>{b.location?.name || '—'}</TableCell>
                  <TableCell align="right">{(b.current_balance ?? 0).toLocaleString()}</TableCell>
                  <TableCell align="right">{formatCurrency(b.unit_cost)}</TableCell>
                  <TableCell>{formatDate(b.date_received)}</TableCell>
                  <TableCell>{formatDate(b.expiry_date)}</TableCell>
                  <TableCell>
                    {b.is_expired ? (
                      <Chip size="small" label="Expired" color="error" variant="outlined" />
                    ) : (
                      <Chip size="small" label="Active" color="success" variant="outlined" />
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Box p={2}>
        <TablePagination
          component="div"
          count={filtered.length}
          page={page}
          onPageChange={handlePageChange}
          rowsPerPage={limit}
          onRowsPerPageChange={handleLimitChange}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Box>

      <Dialog open={addOpen} onClose={closeAdd} maxWidth="sm" fullWidth>
        <DialogTitle>Add Inventory Batch</DialogTitle>
        <DialogContent dividers>
          <Box display="flex" flexDirection="column" gap={2}>
            <FormControl size="small">
              <InputLabel>Inventory Item</InputLabel>
              <Select
                value={addForm.inventory_id}
                label="Inventory Item"
                onChange={(e) => setAddForm({ ...addForm, inventory_id: e.target.value })}
              >
                {inventoryOptions.map((i) => (
                  <MenuItem key={i.id} value={i.id}>{i.item_name}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small">
              <InputLabel>Location</InputLabel>
              <Select
                value={addForm.inventory_location_id}
                label="Location"
                onChange={(e) => setAddForm({ ...addForm, inventory_location_id: e.target.value })}
              >
                {locationOptions.map((l) => (
                  <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Batch Number"
              value={addForm.batch_number}
              onChange={(e) => setAddForm({ ...addForm, batch_number: e.target.value })}
              fullWidth
              size="small"
            />

            <TextField
              label="Date Received"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={addForm.date_received}
              onChange={(e) => setAddForm({ ...addForm, date_received: e.target.value })}
              fullWidth
              size="small"
            />

            <TextField
              label="Expiry Date"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={addForm.expiry_date}
              onChange={(e) => setAddForm({ ...addForm, expiry_date: e.target.value })}
              fullWidth
              size="small"
            />

            <TextField
              label="Source"
              value={addForm.source}
              onChange={(e) => setAddForm({ ...addForm, source: e.target.value })}
              fullWidth
              size="small"
            />

            <TextField
              label="Current Balance"
              type="number"
              value={addForm.current_balance}
              onChange={(e) => setAddForm({ ...addForm, current_balance: e.target.value })}
              fullWidth
              size="small"
            />

            <TextField
              label="Unit Cost"
              type="number"
              value={addForm.unit_cost}
              onChange={(e) => setAddForm({ ...addForm, unit_cost: e.target.value })}
              fullWidth
              size="small"
            />

            <TextField
              label="Remarks"
              multiline
              minRows={2}
              value={addForm.remarks}
              onChange={(e) => setAddForm({ ...addForm, remarks: e.target.value })}
              fullWidth
              size="small"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeAdd} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={submitAdd} disabled={saving}>Save</Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

export default BatchList;

BatchList.propTypes = {
  defaultInventoryId: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
};
