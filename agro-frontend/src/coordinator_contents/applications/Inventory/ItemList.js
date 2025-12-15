/* eslint-disable no-alert */
/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
import { 
  Card, 
  CircularProgress, 
  Box, 
  Typography, 
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button
} from '@mui/material';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import axiosInstance from '../../../api/axiosInstance';
import InventoryTable from './InventoryTable';
import ItemOverviewModal from './components/ItemOverviewModal';
import AddItemModal from './AddItemModal';
import EditItemModal from './EditItemModal';
import SearchFilter from './components/SearchFilter';

function ItemList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: 'all',
    item_type: 'all', 
    is_trackable_stock: 'all'
  });

  // Modal state for viewing item overview (matching sample-inventory pattern)
  const [selectedItemForView, setSelectedItemForView] = useState(null);

  const assistanceCategoryOptions = [
    { id: 'all', name: 'All Categories' },
    { id: 'aid', name: 'Aid Items' },
    { id: 'monetary', name: 'Monetary Assistance' },
    { id: 'service', name: 'Service/Support' }
  ];

  const itemTypeOptions = [
    { id: 'all', name: 'All Types' },
    { id: 'seed', name: 'Seeds' },
    { id: 'fertilizer', name: 'Fertilizer' },
    { id: 'pesticide', name: 'Pesticide' },
    { id: 'equipment', name: 'Equipment' },
    { id: 'fuel', name: 'Fuel' },
    { id: 'cash', name: 'Cash' },
    { id: 'other', name: 'Other' }
  ];

  const stockTrackingOptions = [
    { id: 'all', name: 'All Items' },
    { id: 'tracked', name: 'Stock Tracked' },
    { id: 'not_tracked', name: 'Not Tracked' }
  ];

  const fetchItems = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/api/inventory/items'); 
      
      const data = Array.isArray(response.data) ? response.data : response.data.data || [];
      
      if (data.length > 0 && data[0].batches && data[0].batches.length > 0) {
        let batchTotal = 0;
        data[0].batches.forEach(batch => {
          batchTotal += parseFloat(batch.current_balance || 0);
        });
      }
      
      setItems(data);
    } catch (err) {
      console.error('=== Error Fetching Items ===');
      console.error('Error:', err);
      console.error('Error Response:', err.response);
      
      if (err.response) {
        setError(`Server responded with status ${err.response.status}`);
      } else if (err.request) {
        setError('No response received from server');
      } else {
        setError('Error setting up the request');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleFilterChange = (filterType) => (event) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: event.target.value
    }));
  };

  // Simplified filter - match sample-inventory pattern (only category filter)
  const applyFilters = (items, filters, searchTerm) => {
    return items.filter((item) => {
      // Search filter (handled in InventoryTable)
      // Category filter
      if (filters.category !== 'all' && item.category !== filters.category) return false;
      
      return true;
    });
  };

  // FIXED: Corrected the delete endpoint to match Laravel routes
  const handleDelete = async (item) => {
    if (window.confirm(`Are you sure you want to delete "${item.item_name}"?`)) {
      try {
        // FIXED: Changed from /api/inventories/ to /api/inventory/items/
        await axiosInstance.delete(`/api/inventory/items/${item.id}`);
        setItems((prev) => prev.filter((i) => i.id !== item.id));
        
      } catch (err) {
        console.error('❌ Error deleting item:', err);
        
        // Improved error handling
        let errorMessage = 'Failed to delete item';
        if (err.response?.data?.message) {
          errorMessage = err.response.data.message;
        } else if (err.response?.data?.error) {
          errorMessage = err.response.data.error;
        } else if (err.response?.status === 404) {
          errorMessage = 'Item not found';
        } else if (err.response?.status === 403) {
          errorMessage = 'You do not have permission to delete this item';
        } else if (err.response?.status === 500) {
          errorMessage = 'Server error occurred while deleting item';
        }
        
        alert(errorMessage);
      }
    }
  };

  // New function to handle edit
  const handleEdit = (item) => {
    setSelectedItem(item);
    setEditModalOpen(true);
  };

  const handleAddItem = () => {
    setAddModalOpen(true);
  };

  const handleAddItemSubmit = (newItem) => {
    // Refresh from backend to avoid duplicate/flicker and ensure casts/defaults
    fetchItems();
  };

  // New function to handle edit item submit
  const handleEditItemSubmit = (updatedItem) => {
    setItems((prev) => 
      prev.map((item) => 
        item.id === updatedItem.id ? updatedItem : item
      )
    );
    // Sync with backend to reflect any server-side transformations
    fetchItems();
  };

  const handleViewItem = (item) => {
    setSelectedItemForView(item);
  };

  const handleCloseViewModal = () => {
    setSelectedItemForView(null);
  };

  // Function to close edit modal
  const handleEditModalClose = () => {
    setEditModalOpen(false);
    setSelectedItem(null);
  };

  const filteredItems = applyFilters(items, filters, searchTerm);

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
        <Button 
          variant="contained" 
          onClick={fetchItems} 
          sx={{ mt: 2 }}
        >
          Try Again
        </Button>
      </Card>
    );
  }

  return (
    <Box>
      {/* Header Section - Match sample-inventory */}
      <Box 
        display="flex" 
        justifyContent="space-between" 
        alignItems="center" 
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" fontWeight="bold" sx={{ mb: 0.5, fontSize: { xs: '1.5rem', sm: '2rem' } }}>
            Inventory List
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
            Manage and track all inventory items • Total: {items.length} items
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddTwoToneIcon />}
          onClick={handleAddItem}
          sx={{
            borderRadius: 2,
            px: 3,
            py: 1.5,
            textTransform: 'none',
            fontWeight: 500,
            backgroundColor: '#2563eb',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            '&:hover': {
              backgroundColor: '#1d4ed8',
              opacity: 0.9
            },
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}
        >
          Add Item
        </Button>
      </Box>

      {/* Search Filter - Match sample-inventory structure */}
      <SearchFilter 
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        categoryFilter={filters.category}
        setCategoryFilter={(value) => setFilters(prev => ({ ...prev, category: value }))}
      />

      {/* Inventory Table - Match sample-inventory */}
      <InventoryTable
        items={filteredItems}
        searchTerm={searchTerm}
        categoryFilter={filters.category}
        onView={handleViewItem}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      
      {/* Item Overview Modal - Match sample-inventory pattern */}
      {selectedItemForView && (
        <ItemOverviewModal
          item={selectedItemForView}
          onClose={handleCloseViewModal}
        />
      )}

      {/* Add Item Modal */}
      <AddItemModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleAddItemSubmit}
      />

      {/* Edit Item Modal */}
      <EditItemModal
        open={editModalOpen}
        onClose={handleEditModalClose}
        onSubmit={handleEditItemSubmit}
        item={selectedItem}
      />
    </Box>
  );
}

export default ItemList;