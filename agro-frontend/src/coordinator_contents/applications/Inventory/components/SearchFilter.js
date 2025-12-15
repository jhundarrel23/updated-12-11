import { Box, TextField, Select, MenuItem, Grid } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PropTypes from 'prop-types';

function SearchFilter({ searchTerm, setSearchTerm, categoryFilter, setCategoryFilter }) {
  return (
    <Box
      sx={{
        mb: 3,
        p: 3,
        backgroundColor: 'background.paper',
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'grey.200',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}
    >
      <Grid container spacing={2}>

        {/* Search Input - 2/3 width */}
        <Grid item xs={12} md={8}>
          <Box sx={{ position: 'relative' }}>
            <SearchIcon 
              sx={{ 
                position: 'absolute', 
                left: 12, 
                top: '50%', 
                transform: 'translateY(-50%)',
                color: 'grey.400',
                fontSize: '1.25rem'
              }} 
            />
            <TextField
              fullWidth
              placeholder="Search by item name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  pl: 5,
                  '&:focus-within': {
                    borderColor: '#2563eb',
                    boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.1)'
                  }
                },
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#d1d5db'
                }
              }}
            />
          </Box>
        </Grid>

        {/* Category Select - 1/3 width */}
        <Grid item xs={12} md={4}>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            fullWidth
            sx={{
              borderRadius: 2,
              '&:focus-within': {
                borderColor: '#2563eb',
                boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.1)'
              },
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#d1d5db'
              }
            }}
          >
            <MenuItem value="all">All Categories</MenuItem>
            <MenuItem value="seeds">Seeds</MenuItem>
            <MenuItem value="fertilizer">Fertilizer</MenuItem>
            <MenuItem value="pesticide">Pesticide/Herbicide</MenuItem>
            <MenuItem value="equipment">Equipment</MenuItem>
            <MenuItem value="machinery">Machinery</MenuItem>
            <MenuItem value="tools">Tools</MenuItem>
            <MenuItem value="animal_feeds">Animal Feeds</MenuItem>
            <MenuItem value="vet_medicine">Veterinary Vaccines/Medicine</MenuItem>
            <MenuItem value="others">Others</MenuItem>
          </Select>
        </Grid>

      </Grid>
    </Box>
  );
}

SearchFilter.propTypes = {
  searchTerm: PropTypes.string.isRequired,
  setSearchTerm: PropTypes.func.isRequired,
  categoryFilter: PropTypes.string.isRequired,
  setCategoryFilter: PropTypes.func.isRequired
};

export default SearchFilter;
