/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  IconButton,
  Typography,
  Box,
  Tooltip,
  Chip,
  Button,
  useTheme,
  useMediaQuery,
  Card,
  CardContent,
  Stack,
  Avatar,
  alpha,
} from '@mui/material';
import {
  Eye,
  User,
  MapPin,
  Calendar,
  CheckCircle,
  Clock,
  X,
  Users,
  Sprout,
  TreePine,
  Activity,
  Package,
} from 'lucide-react';

function ServiceEventsTable({ events, onViewEvent }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'));

  // Professional color palette
  const primary = '#1976d2';
  const primaryDark = '#115293';
  const success = '#2e7d32';
  const neutral = '#546e7a';
  const neutralLight = '#78909c';

  if (!events || events.length === 0) {
    return (
      <Card 
        elevation={0} 
        sx={{ 
          p: 6, 
          textAlign: 'center', 
          bgcolor: alpha(neutral, 0.03),
          border: `2px dashed ${alpha(neutral, 0.2)}`,
          borderRadius: 2,
        }}
      >
        <Box 
          sx={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            bgcolor: alpha(neutral, 0.08),
          }}
        >
          <Activity size={36} color={neutral} />
        </Box>
        <Typography variant="h6" sx={{ color: neutral, fontWeight: 600, mb: 1 }}>
          No Service Events Found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          There are no service events to display at the moment.
        </Typography>
      </Card>
    );
  }

  const renderStatusChip = (status) => {
    const statusConfig = {
      pending: { 
        icon: <Clock size={14} />, 
        color: '#f57c00',
        bgColor: alpha('#f57c00', 0.1),
      },
      scheduled: { 
        icon: <Calendar size={14} />, 
        color: primary,
        bgColor: alpha(primary, 0.1),
      },
      in_progress: { 
        icon: <Activity size={14} />, 
        color: '#0288d1',
        bgColor: alpha('#0288d1', 0.1),
      },
      ongoing: { 
        icon: <Sprout size={14} />, 
        color: '#0288d1',
        bgColor: alpha('#0288d1', 0.1),
      },
      completed: { 
        icon: <CheckCircle size={14} />, 
        color: success,
        bgColor: alpha(success, 0.1),
      },
      cancelled: { 
        icon: <X size={14} />, 
        color: '#d32f2f',
        bgColor: alpha('#d32f2f', 0.1),
      },
    };

    const config = statusConfig[status] || { 
      icon: <Clock size={14} />,
      color: neutral,
      bgColor: alpha(neutral, 0.1),
    };

    return (
      <Chip
        label={status?.replace('_', ' ')}
        size="small"
        icon={config.icon}
        sx={{
          textTransform: 'capitalize',
          fontWeight: 600,
          color: config.color,
          bgcolor: config.bgColor,
          border: `1px solid ${alpha(config.color, 0.2)}`,
          '& .MuiChip-icon': { 
            fontSize: 14,
            color: config.color
          },
          '& .MuiChip-label': { px: 1.5 }
        }}
      />
    );
  };

  const formatDate = (dateStr) => {
    return dateStr ? new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }) : '—';
  };

  // Mobile/Tablet Card View
  if (isMobile) {
    return (
      <Stack spacing={2}>
        {events.map((event) => (
          <Card 
            key={event.id} 
            elevation={0}
            sx={{ 
              transition: 'all 0.2s ease-in-out',
              borderRadius: 2,
              border: `1px solid ${theme.palette.divider}`,
              '&:hover': { 
                borderColor: alpha(primary, 0.3),
                boxShadow: `0 4px 12px ${alpha(neutral, 0.08)}`,
              }
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              {/* Header */}
              <Box display="flex" alignItems="flex-start" justifyContent="space-between" mb={2}>
                <Box flex={1}>
                  <Typography variant="body1" fontWeight={600} sx={{ color: 'text.primary', mb: 1 }}>
                    {event.catalog?.name || 'Service Event'}
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} mb={1}>
                    {renderStatusChip(event.status)}
                  </Stack>
                  <Box display="flex" alignItems="center" gap={0.5}>
                    <MapPin size={14} color={neutralLight} />
                    <Typography variant="body2" color="text.secondary">
                      {event.barangay}
                    </Typography>
                  </Box>
                </Box>
                <IconButton
                  onClick={() => onViewEvent(event)}
                  size="small"
                  sx={{
                    color: primary,
                    bgcolor: alpha(primary, 0.08),
                    ml: 2,
                    '&:hover': { 
                      bgcolor: alpha(primary, 0.12),
                    },
                  }}
                >
                  <Eye size={18} />
                </IconButton>
              </Box>

              {/* Details */}
              <Stack spacing={1.5} mt={2}>
                {event.coordinator && (
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: alpha(neutral, 0.1),
                        color: neutral,
                      }}
                    >
                      {event.coordinator.fname?.charAt(0)}{event.coordinator.lname?.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" fontWeight={600} color="text.primary">
                        {event.coordinator.fname} {event.coordinator.lname}
                      </Typography>
                      {event.catalog?.sector && (
                        <Box display="flex" alignItems="center" gap={0.5}>
                          <Package size={12} color={neutralLight} />
                          <Typography variant="caption" color="text.secondary">
                            {event.catalog.sector.name}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Box>
                )}

                <Box display="flex" alignItems="center" gap={1}>
                  <Calendar size={16} color={neutralLight} />
                  <Typography variant="body2" color="text.secondary">
                    {formatDate(event.service_date)}
                  </Typography>
                </Box>

                <Box display="flex" alignItems="center" gap={0.5} mt={1}>
                  <Users size={14} color={primary} />
                  <Typography variant="caption" fontWeight={600} color="text.primary">
                    {event.beneficiaries_count || 0} Beneficiaries
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    );
  }

  // Desktop Table View
  return (
    <TableContainer 
      component={Paper} 
      elevation={0}
      sx={{ 
        borderRadius: 2,
        border: `1px solid ${theme.palette.divider}`,
        overflow: 'hidden',
      }}
    >
      <Table sx={{ minWidth: isTablet ? 700 : 900 }}>
        <TableHead 
          sx={{ 
            bgcolor: alpha(neutral, 0.03),
            borderBottom: `1px solid ${theme.palette.divider}`,
          }}
        >
          <TableRow>
            <TableCell sx={{ fontWeight: 600, fontSize: '0.813rem', py: 2, color: 'text.primary' }}>
              Service Name
            </TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: '0.813rem', py: 2, color: 'text.primary' }}>
              Location
            </TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: '0.813rem', py: 2, color: 'text.primary' }}>
              Coordinator
            </TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: '0.813rem', py: 2, color: 'text.primary' }}>
              Status
            </TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: '0.813rem', py: 2, color: 'text.primary' }}>
              Service Date
            </TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: '0.813rem', py: 2, color: 'text.primary' }}>
              Total Served
            </TableCell>
            <TableCell align="center" sx={{ fontWeight: 600, fontSize: '0.813rem', py: 2, width: 100, color: 'text.primary' }}>
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {events.map((event, index) => (
            <TableRow 
              key={event.id}
              sx={{ 
                '&:hover': { 
                  bgcolor: alpha(neutral, 0.02),
                },
                transition: 'background-color 0.15s ease',
              }}
            >
              <TableCell sx={{ py: 2 }}>
                <Typography variant="body2" fontWeight={600} sx={{ color: 'text.primary' }}>
                  {event.catalog?.name || 'Service Event'}
                </Typography>
                {event.catalog?.sector && (
                  <Typography variant="caption" color="text.secondary">
                    {event.catalog.sector.name}
                  </Typography>
                )}
              </TableCell>
              
              <TableCell sx={{ py: 2 }}>
                <Box display="flex" alignItems="center" gap={0.5}>
                  <MapPin size={14} color={neutralLight} />
                  <Typography variant="body2" color="text.secondary">
                    {event.barangay}
                  </Typography>
                </Box>
              </TableCell>

              <TableCell sx={{ py: 2 }}>
                {event.coordinator ? (
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Avatar 
                      sx={{ 
                        width: 32, 
                        height: 32, 
                        bgcolor: alpha(neutral, 0.1),
                        color: neutral,
                        fontSize: '0.75rem',
                        fontWeight: 600
                      }}
                    >
                      {event.coordinator.fname?.charAt(0)}{event.coordinator.lname?.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" fontWeight={600} sx={{ color: 'text.primary' }}>
                        {event.coordinator.fname} {event.coordinator.lname}
                      </Typography>
                    </Box>
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">—</Typography>
                )}
              </TableCell>

              <TableCell sx={{ py: 2 }}>
                {renderStatusChip(event.status)}
              </TableCell>

              <TableCell sx={{ py: 2 }}>
                <Box display="flex" alignItems="center" gap={0.5}>
                  <Calendar size={14} color={neutralLight} />
                  <Typography variant="body2" color="text.secondary">
                    {formatDate(event.service_date)}
                  </Typography>
                </Box>
              </TableCell>

              <TableCell sx={{ py: 2 }}>
                <Box display="flex" alignItems="center" gap={0.5}>
                  <Users size={12} color={primary} />
                  <Typography variant="caption" fontWeight={600} color="text.primary">
                    {event.beneficiaries_count || 0} Beneficiaries
                  </Typography>
                </Box>
              </TableCell>

              <TableCell align="center" sx={{ py: 2 }}>
                <Tooltip title="View Details" placement="top">
                  <IconButton
                    size="small"
                    onClick={() => onViewEvent(event)}
                    sx={{
                      color: primary,
                      bgcolor: alpha(primary, 0.08),
                      '&:hover': {
                        bgcolor: alpha(primary, 0.12),
                      }
                    }}
                  >
                    <Eye size={16} />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

ServiceEventsTable.propTypes = {
  events: PropTypes.array.isRequired,
  onViewEvent: PropTypes.func.isRequired,
};

export default ServiceEventsTable;