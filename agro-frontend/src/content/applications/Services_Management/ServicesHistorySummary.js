/* eslint-disable no-unused-vars */
import { useEffect, useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  alpha,
  LinearProgress,
  Skeleton,
} from '@mui/material';
import {
  CheckCircle,
  XCircle,
  Users,
  TrendingUp,
  Calendar,
  Award,
  Activity,
  UserCheck,
} from 'lucide-react';
import axiosInstance from '../../../api/axiosInstance';

function ServiceHistorySummary({ user, dateRange, onRefresh }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStatistics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Build params for statistics
      const params = new URLSearchParams();
      if (dateRange?.from) params.append('date_from', dateRange.from);
      if (dateRange?.to) params.append('date_to', dateRange.to);

      const { data } = await axiosInstance.get(`/api/service-events/statistics?${params.toString()}`);
      setStats(data);
    } catch (err) {
      console.error('Error fetching statistics:', err);
      setError(err.response?.data?.message || 'Failed to load statistics');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchStatistics();
  }, [fetchStatistics]);

  // Expose refresh function to parent
  useEffect(() => {
    if (onRefresh) {
      onRefresh(fetchStatistics);
    }
  }, [onRefresh, fetchStatistics]);

  // Loading skeleton
  if (loading) {
    return (
      <Grid container spacing={3}>
        {[...Array(4)].map((_, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card elevation={0} sx={{ border: '1px solid #e0e0e0', borderRadius: 2 }}>
              <CardContent sx={{ p: 3 }}>
                <Box display="flex" justifyContent="space-between" mb={2}>
                  <Box flex={1}>
                    <Skeleton width="60%" height={20} sx={{ mb: 1 }} />
                    <Skeleton width="40%" height={40} sx={{ mb: 0.5 }} />
                    <Skeleton width="80%" height={16} />
                  </Box>
                  <Skeleton variant="rectangular" width={56} height={56} sx={{ borderRadius: 2 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }

  // Error state
  if (error || !stats) {
    return (
      <Card 
        elevation={0} 
        sx={{ 
          p: 3, 
          textAlign: 'center', 
          border: '2px dashed #e0e0e0',
          borderRadius: 2,
        }}
      >
        <Activity size={48} color="#9e9e9e" style={{ marginBottom: 16 }} />
        <Typography variant="h6" color="text.secondary" gutterBottom>
          Unable to Load Statistics
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {error || 'Please try again later'}
        </Typography>
      </Card>
    );
  }

  // Calculate rates and percentages
  const completionRate = stats.total_events > 0 
    ? Math.round((stats.completed / stats.total_events) * 100) 
    : 0;

  const totalServed = (stats.total_provided_beneficiaries || 0) + (stats.total_provided_walk_ins || 0);
  const totalParticipants = (stats.total_beneficiaries || 0) + (stats.total_walk_ins || 0);
  
  const overallServiceRate = totalParticipants > 0 
    ? Math.round((totalServed / totalParticipants) * 100) 
    : 0;

  const cancellationRate = stats.total_events > 0 
    ? Math.round((stats.cancelled / stats.total_events) * 100) 
    : 0;

  // Summary cards configuration
  const summaryCards = [
    {
      title: 'Total Historical Events',
      value: stats.total_events?.toLocaleString() || '0',
      subtitle: `${stats.completed || 0} completed, ${stats.cancelled || 0} cancelled`,
      icon: Calendar,
      color: '#1976d2',
      bgColor: alpha('#1976d2', 0.1),
    },
    {
      title: 'Event Completion Rate',
      value: `${completionRate}%`,
      subtitle: `${stats.completed || 0} of ${stats.total_events || 0} events completed`,
      icon: TrendingUp,
      color: completionRate >= 80 ? '#2e7d32' : completionRate >= 50 ? '#f57c00' : '#d32f2f',
      bgColor: alpha(completionRate >= 80 ? '#2e7d32' : completionRate >= 50 ? '#f57c00' : '#d32f2f', 0.1),
      progress: completionRate,
      showProgress: true,
    },
    {
      title: 'Total Participants',
      value: totalParticipants.toLocaleString(),
      subtitle: `${totalServed.toLocaleString()} served (${overallServiceRate}% service rate)`,
      icon: Users,
      color: '#0288d1',
      bgColor: alpha('#0288d1', 0.1),
      progress: overallServiceRate,
      showProgress: true,
    },
    {
      title: 'Cancelled Services',
      value: (stats.cancelled || 0).toLocaleString(),
      subtitle: `${cancellationRate}% of all historical events`,
      icon: XCircle,
      color: '#d32f2f',
      bgColor: alpha('#d32f2f', 0.1),
      progress: cancellationRate,
      showProgress: cancellationRate > 0,
    },
  ];

  return (
    <Grid container spacing={3}>
      {summaryCards.map((card, index) => {
        const Icon = card.icon;
        return (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                border: '1px solid #e0e0e0',
                borderRadius: 2,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  borderColor: card.color,
                  boxShadow: `0 8px 24px ${alpha(card.color, 0.12)}`,
                  transform: 'translateY(-4px)',
                },
              }}
            >
              <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                {/* Header Section */}
                <Box display="flex" alignItems="flex-start" justifyContent="space-between" mb={2}>
                  <Box flex={1}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ 
                        mb: 1, 
                        fontWeight: 500,
                        fontSize: '0.813rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}
                    >
                      {card.title}
                    </Typography>
                    <Typography
                      variant="h3"
                      sx={{
                        fontWeight: 700,
                        color: card.color,
                        mb: 0.5,
                        fontSize: { xs: '1.75rem', md: '2rem' },
                        lineHeight: 1.2,
                      }}
                    >
                      {card.value}
                    </Typography>
                    <Typography 
                      variant="caption" 
                      color="text.secondary"
                      sx={{ 
                        fontSize: '0.75rem',
                        display: 'block',
                        lineHeight: 1.4
                      }}
                    >
                      {card.subtitle}
                    </Typography>
                  </Box>
                  
                  {/* Icon Box */}
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      minWidth: 56,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: card.bgColor,
                      ml: 2,
                      transition: 'transform 0.3s ease',
                      '&:hover': {
                        transform: 'scale(1.1) rotate(5deg)',
                      }
                    }}
                  >
                    <Icon size={28} color={card.color} strokeWidth={2} />
                  </Box>
                </Box>

                {/* Progress Bar */}
                {card.showProgress && (
                  <Box mt="auto">
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', fontWeight: 500 }}>
                        Progress
                      </Typography>
                      <Typography variant="caption" fontWeight={700} sx={{ color: card.color, fontSize: '0.75rem' }}>
                        {card.progress}%
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(card.progress, 100)}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        bgcolor: alpha(card.color, 0.1),
                        '& .MuiLinearProgress-bar': {
                          bgcolor: card.color,
                          borderRadius: 4,
                          transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                        },
                      }}
                    />
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
}

ServiceHistorySummary.propTypes = {
  user: PropTypes.object.isRequired,
  dateRange: PropTypes.shape({
    from: PropTypes.string,
    to: PropTypes.string,
  }),
  onRefresh: PropTypes.func,
};

ServiceHistorySummary.defaultProps = {
  dateRange: null,
  onRefresh: null,
};

export default ServiceHistorySummary;