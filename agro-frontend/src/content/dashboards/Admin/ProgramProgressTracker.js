/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  LinearProgress,
  Chip,
  Avatar,
  alpha,
  useTheme,
  IconButton,
  Tooltip,
  Alert,
  Skeleton
} from '@mui/material';
import {
  TrendingUp,
  Users,
  Package,
  Calendar,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  BarChart3
} from 'lucide-react';
import ProgramProgressCard from './ProgramProgressCard';
import ProgramDetailsModal from './ProgramDetailsModal.js';

const ProgramProgressTracker = ({ 
  ongoingProgramsProgress, 
  loading, 
  onRefreshProgram,
  onRefreshAll 
}) => {
  const theme = useTheme();
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loadingProgramDetails, setLoadingProgramDetails] = useState(false);

  // 🔍 DEBUG: Log the data when component mounts or data changes
  useEffect(() => {
    console.group('📊 PROGRAM PROGRESS TRACKER DATA');
    console.log('Loading:', loading);
    console.log('Total Programs:', ongoingProgramsProgress?.length || 0);
    console.log('Raw Data:', ongoingProgramsProgress);
    
    if (ongoingProgramsProgress && ongoingProgramsProgress.length > 0) {
      console.group('📋 PROGRAM DETAILS');
      ongoingProgramsProgress.forEach((program, index) => {
        console.group(`Program ${index + 1}: ${program.title}`);
        console.log('ID:', program.id);
        console.log('Title:', program.title);
        console.log('Start Date:', program.start_date);
        console.log('End Date:', program.end_date);
        console.log('Days Remaining:', program.days_remaining);
        console.log('Creator:', program.creator);
        console.log('Progress:', program.progress);
        console.log('Beneficiary Progress:', program.beneficiary_progress);
        console.log('Beneficiaries Array:', program.beneficiaries);
        console.log('Items Detail:', program.items_detail); // ✅ Check this
        console.groupEnd();
      });
      console.groupEnd();
    }
    console.groupEnd();
  }, [ongoingProgramsProgress, loading]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const handleViewDetails = async (program) => {
    console.group('👁️ VIEW DETAILS CLICKED');
    console.log('Program ID:', program.id);
    console.log('Program Title:', program.title);
    console.log('Has Beneficiaries?', program.beneficiaries && program.beneficiaries.length > 0);
    console.log('Has items_detail?', program.items_detail && program.items_detail.length > 0);
    console.log('Full Program Object:', program);
    console.groupEnd();

    // Pass the program directly - it should already have items_detail from dashboardAnalytics
    setSelectedProgram(program);
    setModalOpen(true);
    setLoadingProgramDetails(false);
  };

  const handleCloseModal = () => {
    console.log('🚪 Modal Closed');
    setModalOpen(false);
    setSelectedProgram(null);
  };

  const getOverallProgress = () => {
    if (!ongoingProgramsProgress || ongoingProgramsProgress.length === 0) {
      return { averageCompletion: 0, totalPrograms: 0, totalItems: 0, distributedItems: 0 };
    }

    const totalPrograms = ongoingProgramsProgress.length;
    const averageCompletion = ongoingProgramsProgress.reduce(
      (sum, program) => sum + (program.progress?.completion_rate || 0), 0
    ) / totalPrograms;

    const totalItems = ongoingProgramsProgress.reduce(
      (sum, program) => sum + (program.progress?.total_items || 0), 0
    );

    const distributedItems = ongoingProgramsProgress.reduce(
      (sum, program) => sum + (program.progress?.distributed_items || 0), 0
    );

    const stats = {
      averageCompletion: Math.round(averageCompletion),
      totalPrograms,
      totalItems,
      distributedItems
    };

    console.log('📈 Overall Stats:', stats);
    return stats;
  };

  const getProgressColor = (completionRate) => {
    if (completionRate >= 80) return theme.palette.success.main;
    if (completionRate >= 50) return theme.palette.warning.main;
    return theme.palette.error.main;
  };

  const overallProgress = getOverallProgress();

  if (loading) {
    console.log('⏳ Loading state...');
    return (
      <Card>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Program Distribution Progress
          </Typography>
          <Grid container spacing={3}>
            {[1, 2, 3].map((index) => (
              <Grid item xs={12} md={4} key={index}>
                <Skeleton variant="rectangular" height={300} />
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>
    );
  }

  if (!ongoingProgramsProgress || ongoingProgramsProgress.length === 0) {
    console.log('📭 No programs available');
    return (
      <Card>
        <CardContent>
          <Box textAlign="center" py={4}>
            <BarChart3 size={48} color={theme.palette.text.secondary} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No Ongoing Programs
            </Typography>
            <Typography variant="body2" color="text.secondary">
              There are currently no ongoing programs to track.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardContent>
          {/* Header */}
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Box>
              <Typography variant="h5" fontWeight={600} gutterBottom>
                Program Distribution Progress
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Real-time tracking of ongoing subsidy program distributions
              </Typography>
            </Box>
            {onRefreshAll && (
              <Tooltip title="Refresh All Programs">
                <IconButton onClick={onRefreshAll} color="primary">
                  <RefreshCw size={20} />
                </IconButton>
              </Tooltip>
            )}
          </Box>

          {/* Overall Progress Summary */}
          <Box
            sx={{
              p: 3,
              mb: 3,
              bgcolor: alpha(theme.palette.primary.main, 0.04),
              borderRadius: 2,
              border: `1px solid ${alpha(theme.palette.divider, 0.1)}`
            }}
          >
            <Typography variant="h6" fontWeight={600} gutterBottom>
              Overall Progress
            </Typography>
            
            <Box display="flex" alignItems="center" gap={3} mb={2}>
              <Box>
                <Typography variant="h3" fontWeight={700} color="primary">
                  {overallProgress.averageCompletion}%
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Average Completion
                </Typography>
              </Box>
              
              <Box flex={1}>
                <LinearProgress
                  variant="determinate"
                  value={overallProgress.averageCompletion}
                  sx={{ height: 10, borderRadius: 5 }}
                />
                <Box display="flex" justifyContent="space-between" mt={1}>
                  <Typography variant="caption" color="text.secondary">
                    {overallProgress.distributedItems} / {overallProgress.totalItems} items
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Box display="flex" gap={3}>
              <Box>
                <Typography variant="h6" fontWeight={700}>{overallProgress.totalPrograms}</Typography>
                <Typography variant="caption" color="text.secondary">Programs</Typography>
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={700}>{overallProgress.distributedItems}</Typography>
                <Typography variant="caption" color="text.secondary">Distributed</Typography>
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={700}>{overallProgress.totalItems - overallProgress.distributedItems}</Typography>
                <Typography variant="caption" color="text.secondary">Pending</Typography>
              </Box>
            </Box>
          </Box>

          {/* Programs Grid */}
          <Grid container spacing={3}>
            {ongoingProgramsProgress.map((program) => (
              <Grid item xs={12} md={6} lg={4} key={program.id}>
                <ProgramProgressCard
                  program={program}
                  onRefresh={onRefreshProgram}
                  onViewDetails={handleViewDetails}
                />
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Program Details Modal */}
      <ProgramDetailsModal
        open={modalOpen}
        onClose={handleCloseModal}
        program={selectedProgram}
        loading={loadingProgramDetails}
      />
    </>
  );
};

export default ProgramProgressTracker;