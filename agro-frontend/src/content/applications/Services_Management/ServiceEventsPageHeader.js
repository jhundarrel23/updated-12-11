/* eslint-disable react/jsx-no-duplicate-props */
/* eslint-disable no-unused-vars */
import {
  Typography,
  Button,
  Grid
} from '@mui/material';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function ServiceEventsPageHeader({ user }) {
  const navigate = useNavigate();

  return (
    <Grid container justifyContent="space-between" alignItems="center">
      <Grid item>
        <Typography variant="h3" gutterBottom>
          Service  Management
        </Typography>
        <Typography variant="subtitle2" color="text.secondary">
          Manage and monitor all service events
        </Typography>
      </Grid>
      
      {(user?.role === 'admin' || user?.role === 'coordinator') && (
        <Grid item>
          <Button
            variant="contained"
            startIcon={<Plus size={20} />}
            onClick={() => navigate('/management/service-events/create')}
            sx={{
              mt: { xs: 2, md: 0 },
              background: 'linear-gradient(135deg, #4a7c2c 0%, #1e5f74 100%)',
              fontWeight: 600,
              '&:hover': {
                background: 'linear-gradient(135deg, #2d5016 0%, #1a4d5c 100%)',
              }
            }}
          >
            Create New Event
          </Button>
        </Grid>
      )}
    </Grid>
  );
}

export default ServiceEventsPageHeader;