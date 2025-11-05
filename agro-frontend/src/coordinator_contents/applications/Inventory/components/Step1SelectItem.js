import PropTypes from 'prop-types';
import {
  TextField,
  Box,
  Typography,
  Button,
  CircularProgress
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

function Step1SelectItem({ searchQuery, setSearchQuery, filteredItems, handleSelectExisting, handleCreateNew, loading }) {
  return (
    <Box sx={{ p: 3 }}>
      {/* Search input - Exact match to sample (no icon) */}
      <Box sx={{ mb: 2 }}>
        <TextField
          fullWidth
          placeholder="Search existing items..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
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
      </Box>

      {loading ? (
        <Box display="flex" justifyContent="center" py={4}>
          <CircularProgress />
        </Box>
      ) : (
        filteredItems.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" fontWeight="600" sx={{ mb: 1.5, fontSize: '0.875rem', color: '#111827' }}>
              Existing Items
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, maxHeight: '240px', overflowY: 'auto' }}>
              {filteredItems.map((item) => (
                <Box
                  key={item.id}
                  component="button"
                  type="button"
                  onClick={() => handleSelectExisting(item)}
                  sx={{
                    width: '100%',
                    textAlign: 'left',
                    p: 1.5,
                    border: '1px solid',
                    borderColor: '#e5e7eb',
                    borderRadius: 2,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    backgroundColor: 'white',
                    '&:hover': {
                      borderColor: '#2563eb',
                      backgroundColor: '#eff6ff'
                    }
                  }}
                >
                  <Typography variant="body2" fontWeight="500" sx={{ mb: 0, fontSize: '0.875rem', color: '#111827' }}>
                    {item.item_name}
                  </Typography>
                  <Typography variant="caption" sx={{ fontSize: '0.875rem', color: '#4b5563' }}>
                    Code: {item.item_code || '—'} • {item.category || '—'}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        )
      )}

      <Box sx={{ borderTop: '1px solid', borderColor: 'grey.200', pt: 3 }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateNew}
          sx={{
            borderRadius: 2,
            backgroundColor: '#2563eb',
            '&:hover': {
              backgroundColor: '#1d4ed8'
            },
            textTransform: 'none',
            fontWeight: 500,
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.5
          }}
        >
          Create New Item
        </Button>
      </Box>
    </Box>
  );
}

Step1SelectItem.propTypes = {
  searchQuery: PropTypes.string.isRequired,
  setSearchQuery: PropTypes.func.isRequired,
  filteredItems: PropTypes.array.isRequired,
  handleSelectExisting: PropTypes.func.isRequired,
  handleCreateNew: PropTypes.func.isRequired,
  loading: PropTypes.bool
};

export default Step1SelectItem;

