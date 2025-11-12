/* eslint-disable no-unused-vars */
import { useState } from 'react';
import {
  Typography,
  Button,
  Grid
} from '@mui/material';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import CreateProgramWizard from './CreateProgramWizard';

function PageHeader({ onProgramAdded }) {
  const user = {
    name: 'Coordinator',
    avatar: '/static/images/avatars/1.jpg'
  };

  const [openCreate, setOpenCreate] = useState(false);

  const handleCreateClick = () => {
    setOpenCreate(true);
  };

  return (
    <Grid container justifyContent="space-between" alignItems="center">
      <Grid item>
        <Typography variant="h3" component="h3" gutterBottom>
          Subsidy Program Management
        </Typography>
        <Typography variant="subtitle2">
          {user.name}, manage your subsidy programs and track distributions
        </Typography>
      </Grid>
      <Grid item>
        <Button
          sx={{ mt: { xs: 2, md: 0 } }}
          variant="contained"
          startIcon={<AddTwoToneIcon fontSize="small" />}
          onClick={handleCreateClick}
        >
          Create New Program
        </Button>
      </Grid>
      <CreateProgramWizard
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        onCreated={(p) => {
          onProgramAdded?.(p);
          setOpenCreate(false);
        }}
      />
    </Grid>
  );
}

export default PageHeader;