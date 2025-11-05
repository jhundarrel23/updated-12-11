import { Helmet } from 'react-helmet-async';
import { useState, useRef } from 'react';
import { Snackbar, Alert } from '@mui/material';
import PageHeader from './PageHeader';
import PageTitleWrapper from 'src/components/PageTitleWrapper';
import { Grid, Container } from '@mui/material';
import Footer from 'src/components/Footer';
import ProgramList from './ProgramList';

function ProgramManagement() {
  const programListRef = useRef();
  
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' 
  });

  const handleProgramAdded = (newProgram) => {
    console.log('New program added, refreshing list...', newProgram);
    
    setSnackbar({
      open: true,
      message: `Program "${newProgram.title}" created successfully!`,
      severity: 'success'
    });
    
    if (programListRef.current?.refreshPrograms) {
      programListRef.current.refreshPrograms();
    }
  };

  const handleProgramOperation = (message, severity = 'success') => {
    setSnackbar({
      open: true,
      message,
      severity
    });
    
    if (programListRef.current?.refreshPrograms) {
      programListRef.current.refreshPrograms();
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  return (
    <>
      <Helmet>
        <title>Subsidy Program Management</title>
      </Helmet>
      <PageTitleWrapper>
        <PageHeader onProgramAdded={handleProgramAdded} />
      </PageTitleWrapper>
      <Container maxWidth="lg">
        <Grid
          container
          direction="row"
          justifyContent="center"
          alignItems="stretch"
          spacing={3}
        >
          <Grid item xs={12}>
            <ProgramList 
              ref={programListRef} 
              onOperation={handleProgramOperation}
            />
          </Grid>
        </Grid>
      </Container>
      <Footer />
      
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}

export default ProgramManagement;