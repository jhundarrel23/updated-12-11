import { useState, useCallback } from 'react';
import { Typography, Button, Grid } from '@mui/material';
import { Plus } from 'lucide-react';
import ComprehensiveServiceEventModal from './ComprehensiveServiceEventModal';

function PageHeader({ onEventAdded }) {
  const [modalOpen, setModalOpen] = useState(false);

  // FIXED: Ensure these are stable callbacks
  const handleOpenModal = useCallback(() => {
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const handleEventCreated = useCallback((newEvent) => {
    setModalOpen(false);
    if (onEventAdded) {
      onEventAdded(newEvent);
    }
  }, [onEventAdded]);

  return (
    <>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid item>
          <Typography variant="h3" component="h3" gutterBottom>
            Agricultural Service Management
          </Typography>
          <Typography variant="subtitle2">
            Create events, manage beneficiaries, and track inventory.
          </Typography>
        </Grid>
        <Grid item>
          <Button
            variant="contained"
            size="large"
            startIcon={<Plus size={20} />}
            onClick={handleOpenModal}
            sx={{
              px: 4,
              py: 1.5,
              background: 'linear-gradient(135deg, #2d5016 0%, #4a7c59 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #1a3409 0%, #2d5016 100%)'
              },
              fontWeight: 600
            }}
          >
            Create Service Event
          </Button>
        </Grid>
      </Grid>

      {modalOpen && (
        <ComprehensiveServiceEventModal
          open={modalOpen}
          onClose={handleCloseModal}
          onSubmit={handleEventCreated}
        />
      )}
    </>
  );
}

export default PageHeader;