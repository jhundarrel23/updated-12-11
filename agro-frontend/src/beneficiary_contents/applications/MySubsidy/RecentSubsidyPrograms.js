// RecentSubsidyPrograms.js
import { Card, CircularProgress, Alert, Box, Button, Typography } from '@mui/material';
import { isBefore, isAfter } from 'date-fns';
import SubsidyTable from './SubsidyTable';
import useSubsidy from './usehookSubsidy';

function RecentSubsidyPrograms() {
  const { subsidyPrograms, loading, error, refetch, notRegistered } = useSubsidy();

  if (loading) {
    return (
      <Card sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress />
        <Box sx={{ mt: 2 }}>Loading your subsidy programs...</Box>
      </Card>
    );
  }

  // Handle case where user is not registered as beneficiary
  if (notRegistered) {
    return (
      <Card sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          You are not registered as a beneficiary.
        </Alert>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
          To access subsidy programs, you need to be registered as a beneficiary in the system.
        </Typography>
        <Button variant="contained" color="primary" onClick={() => refetch()}>
          Check Again
        </Button>
      </Card>
    );
  }

  if (error) {
    return (
      <Card sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
        >
          Error loading subsidy programs: {error}
        </Alert>
      </Card>
    );
  }

  // Handle empty programs case
  if (!subsidyPrograms || subsidyPrograms.length === 0) {
    return (
      <Card sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          No Subsidy Programs Found
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          You don't have any subsidy programs yet.
        </Typography>
        <Button variant="outlined" onClick={() => refetch()}>
          Refresh
        </Button>
      </Card>
    );
  }

  // Helper function to check if distribution has started
  function hasDistributionStarted(program) {
    const items = Array.isArray(program.items) ? program.items : [];
    return items.some(item => 
      item.status === 'distributed' || 
      item.status === 'out_for_delivery' ||
      item.distributed_at !== null
    );
  }

  // Helper function to determine status based on dates, current status, and distribution
  function determineStatus(programData, program) {
    if (!programData || !programData.status) return 'pending';
    
    const now = new Date();
    const startDate = programData.start_date ? new Date(programData.start_date) : null;
    const endDate = programData.end_date ? new Date(programData.end_date) : null;
    const distributionStarted = hasDistributionStarted(program || {});

    // Cancelled status always takes precedence
    if (programData.status === 'cancelled') return 'cancelled';
    
    // For completed status, verify distribution actually started
    if (programData.status === 'completed') {
      // Only return completed if distribution has actually started
      if (distributionStarted) {
        return 'completed';
      }
      // If backend says completed but no distribution started, recalculate based on dates
    }

    // Check dates to determine status
    if (startDate && endDate) {
      if (isBefore(now, startDate)) return 'pending';
      
      // Only mark as completed if end date has passed AND distribution has started
      if (isAfter(now, endDate)) {
        return distributionStarted ? 'completed' : 'ongoing';
      }
      
      // Between start and end dates
      if (!isBefore(now, startDate) && !isAfter(now, endDate)) {
        return 'ongoing';
      }
    }

    // For ongoing programs, check dates
    if (programData.status === 'ongoing') {
      if (startDate && isBefore(now, startDate)) return 'pending';
      if (endDate && isAfter(now, endDate)) {
        return distributionStarted ? 'completed' : 'ongoing';
      }
      return 'ongoing';
    }

    // Check approval status
    if (programData.approval_status === 'pending') return 'pending';
    if (programData.approval_status === 'rejected') return 'cancelled';

    // If no dates and status is completed but no distribution, treat as pending
    if (programData.status === 'completed' && !distributionStarted) {
      return 'pending';
    }

    return programData.status || 'pending';
  }

  // Transform the subsidy data to match the table format
  // Backend returns: { id, program: { id, title, creator, start_date, end_date, ... }, items, total_items, total_value }
  const transformedPrograms = subsidyPrograms.map(program => {
    // Extract nested program data
    const programData = program.program || {};
    const creator = programData.creator || {};
    
    return {
      id: program.id, // ProgramBeneficiary ID
      programId: programData.id, // SubsidyProgram ID
      programTitle: programData.title || 'Untitled Program',
      programDate: programData.created_at ? new Date(programData.created_at).getTime() : Date.now(),
      status: determineStatus(programData, program),
      programID: `SP-${programData.id || program.id}`,
      creatorName: creator.full_name || 'Unknown',
      creatorRole: creator.role || 'Unknown',
      totalItems: program.total_items || program.items?.length || 0,
      totalValue: program.total_value || 0,
      sector: creator.sector || 'N/A',
      currency: '₱',
      startDate: programData.start_date,
      endDate: programData.end_date,
      barangay: programData.barangay || program.barangay,
      approver: programData.approver?.full_name || null,
      items: program.items || [],
      title: programData.title,
      description: programData.description,
      start_date: programData.start_date,
      end_date: programData.end_date,
      // Include full program data for details modal
      program: programData,
      creator: creator
    };
  });

  return (
    <Card>
      <SubsidyTable subsidyPrograms={transformedPrograms} />
    </Card>
  );
}

export default RecentSubsidyPrograms;