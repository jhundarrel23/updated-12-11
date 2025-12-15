import { useState } from 'react';
import PropTypes from 'prop-types';
import { Typography, Button, Grid, Box } from '@mui/material';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import AddBeneficiaryModal from './AddBeneficiaryModal';

function PageHeader({ onAdd, onViewAll }) {
  const [openModal, setOpenModal] = useState(false);
  const user = { name: 'User' };

  return (
    <>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid item>
          <Typography variant="h3" gutterBottom>
            Application
          </Typography>
          <Typography variant="subtitle2">
            {user.name}, these are your Beneficiaries
          </Typography>
        </Grid>
        <Grid item>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<GroupOutlinedIcon fontSize="small" />}
              onClick={onViewAll}
              disabled={!onViewAll}
            >
              View Users List
            </Button>
            <Button
              sx={{ mt: { xs: 1, md: 0 } }}
              variant="contained"
              startIcon={<AddTwoToneIcon fontSize="small" />}
              onClick={() => setOpenModal(true)}
            >
              Add Beneficiary on Your List
            </Button>
          </Box>
        </Grid>
      </Grid>

      <AddBeneficiaryModal
        open={openModal}
        handleClose={() => setOpenModal(false)}
        handleAdd={onAdd}
      />
    </>
  );
}

PageHeader.propTypes = {
  onAdd: PropTypes.func,
  onViewAll: PropTypes.func
};

export default PageHeader;
