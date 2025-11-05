/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  LinearProgress,
  Chip,
  Divider,
  alpha,
  useTheme,
  IconButton,
  Tooltip,
  Button
} from '@mui/material';
import {
  Users,
  Package,
  Calendar,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Eye
} from 'lucide-react';
import { format } from 'date-fns';
import {
  calculateDaysRemaining,
  getProgramStatus,
  formatDaysRemaining
} from './utils/programStatusUtils';

const ProgramProgressCard = ({ program, onRefresh, onViewDetails }) => {
  const theme = useTheme();
  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const end = new Date(program.endDate);
      const start = new Date(program.startDate);
      
      const targetDate = now < start ? start : end;
      const diff = targetDate - now;

      if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        setCountdown({ days, hours, minutes, seconds });
      } else {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [program.endDate, program.startDate]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch {
      return dateString;
    }
  };

  const daysRemaining = calculateDaysRemaining(program.endDate, program.startDate);
  const statusInfo = getProgramStatus(program.startDate, program.endDate, program.progress?.completionRate);
  const isPending = statusInfo.status === 'pending';
  const isOverdue = statusInfo.status === 'overdue';

  return (
    <Card
      sx={{
        height: '100%',
        transition: 'all 0.2s',
        '&:hover': {
          boxShadow: theme.shadows[4]
        }
      }}
    >
      <CardContent sx={{ p: 3 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box flex={1}>
            <Typography variant="h6" fontWeight={600} gutterBottom>
              {program.title}
            </Typography>
            <Box display="flex" alignItems="center" gap={1} mb={1}>
              <Calendar size={14} />
              <Typography variant="body2" color="text.secondary">
                {formatDate(program.startDate)} - {formatDate(program.endDate)}
              </Typography>
            </Box>
            <Chip 
              label={statusInfo.label}
              color={statusInfo.color}
              size="small"
            />
          </Box>
          {onRefresh && (
            <IconButton size="small" onClick={() => onRefresh(program.id)}>
              <RefreshCw size={16} />
            </IconButton>
          )}
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Simple Countdown */}
        <Box mb={3}>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box display="flex" alignItems="center" gap={1}>
              <Clock size={16} />
              <Typography variant="body2" fontWeight={600}>
                {isPending ? 'Starts In' : isOverdue ? 'Overdue' : 'Time Remaining'}
              </Typography>
            </Box>
            <Typography 
              variant="h6" 
              fontWeight={700}
              color={isOverdue ? 'error.main' : 'text.primary'}
              sx={{ fontFamily: 'monospace' }}
            >
              {Math.abs(countdown.days)}d {countdown.hours}h {countdown.minutes}m {countdown.seconds}s
            </Typography>
          </Box>
          
          {isOverdue && (
            <Typography variant="caption" color="error.main" sx={{ mt: 1, display: 'block' }}>
              This program has passed its deadline
            </Typography>
          )}
        </Box>

        {/* Progress - Only for active programs */}
        {!isPending && (
          <>
            <Box mb={3}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="body2" fontWeight={600}>
                  Distribution Progress
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {Math.round(program.progress.completionRate)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={program.progress.completionRate}
                sx={{ height: 8, borderRadius: 4 }}
              />
              <Box display="flex" justifyContent="space-between" mt={1}>
                <Typography variant="caption" color="text.secondary">
                  {program.progress.distributedItems} of {program.progress.totalItems} items
                </Typography>
                {program.progress.pendingItems > 0 && (
                  <Typography variant="caption" color="warning.main">
                    {program.progress.pendingItems} pending
                  </Typography>
                )}
              </Box>
            </Box>

            {/* Stats - Simple List */}
            <Box mb={3}>
              <Box display="flex" justifyContent="space-between" py={1}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Package size={16} color={theme.palette.primary.main} />
                  <Typography variant="body2">Items Distributed</Typography>
                </Box>
                <Typography variant="body2" fontWeight={700}>
                  {program.progress.distributedItems}
                </Typography>
              </Box>
              <Divider />
              <Box display="flex" justifyContent="space-between" py={1}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Users size={16} color={theme.palette.success.main} />
                  <Typography variant="body2">Beneficiaries Served</Typography>
                </Box>
                <Typography variant="body2" fontWeight={700}>
                  {program.beneficiaryProgress.completedBeneficiaries} / {program.beneficiaryProgress.totalBeneficiaries}
                </Typography>
              </Box>
            </Box>
          </>
        )}

        {/* Pending Program Info */}
        {isPending && (
          <Box mb={3}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Scheduled to start on {formatDate(program.startDate)}
            </Typography>
            <Box display="flex" gap={3} mt={2}>
              <Box>
                <Typography variant="caption" color="text.secondary">Items</Typography>
                <Typography variant="h6" fontWeight={700}>{program.progress?.totalItems || 0}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Beneficiaries</Typography>
                <Typography variant="h6" fontWeight={700}>{program.beneficiaryProgress?.totalBeneficiaries || 0}</Typography>
              </Box>
            </Box>
          </Box>
        )}

        {/* Creator */}
        {program.creator && (
          <Box mb={2}>
            <Typography variant="caption" color="text.secondary">
              Created by
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {typeof program.creator === 'string' ? program.creator : program.creator.name || 'Unknown'}
            </Typography>
          </Box>
        )}

        {/* View Details Button */}
        {onViewDetails && (
          <Button
            fullWidth
            variant="contained"
            startIcon={<Eye size={18} />}
            onClick={() => onViewDetails(program)}
          >
            View Details
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default ProgramProgressCard;