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
  TablePagination,
  useTheme,
  useMediaQuery,
  Card,
  CardContent,
  Stack,
  Avatar,
  alpha,
  LinearProgress,
} from '@mui/material';
import {
  Eye,
  MapPin,
  Calendar,
  CheckCircle,
  XCircle,
  Users,
  FileText,
  Package,
} from 'lucide-react';

function ServiceHistoryTable({ events, onViewEvent, pagination, onPageChange, onRowsPerPageChange, loading }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'));

  const primary = '#1976d2';
  const success = '#2e7d32';
  const neutral = '#546e7a';
  const neutralLight = '#78909c';
  const error = '#d32f2f';

  const handleChangePage = (event, newPage) => {
    onPageChange(newPage + 1);
  };

  const handleChangeRowsPerPage = (event) => {
    const newPerPage = parseInt(event.target.value, 10);
    onRowsPerPageChange(newPerPage);
  };

  if (!events || events.length === 0) {
    return (
      <Card 
        elevation={0} 
        sx={{ 
          p: 6, 
          textAlign: 'center', 
          bgcolor: alpha(neutral, 0.03),
          border: `2px dashed ${alpha(neutral, 0.2)}`,
          borderRadius: 3,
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
          <FileText size={36} color={neutral} />
        </Box>
        <Typography variant="h6" sx={{ color: neutral, fontWeight: 600, mb: 1 }}>
          No Service History Found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          There are no completed or cancelled service events matching your filters.
        </Typography>
      </Card>
    );
  }

  const renderStatusChip = (status) => {
    const statusConfig = {
      completed: { 
        icon: <CheckCircle size={14} />, 
        color: success,
        bgColor: alpha(success, 0.1),
        label: 'Completed'
      },
      cancelled: { 
        icon: <XCircle size={14} />, 
        color: error,
        bgColor: alpha(error, 0.1),
        label: 'Cancelled'
      },
    };

    const config = statusConfig[status] || { 
      icon: <CheckCircle size={14} />,
      color: neutral,
      bgColor: alpha(neutral, 0.1),
      label: status
    };

    return (
      <Chip
        label={config.label}
        size="small"
        icon={config.icon}
        sx={{
          textTransform: 'capitalize',
          fontWeight: 600,
          fontSize: '0.75rem',
          color: config.color,
          bgcolor: config.bgColor,
          border: `1px solid ${alpha(config.color, 0.2)}`,
          '& .MuiChip-icon': { 
            fontSize: 14,
            color: config.color,
            marginLeft: '6px'
          },
          '& .MuiChip-label': { 
            px: 1.5,
            py: 0.5
          }
        }}
      />
    );
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Mobile/Tablet Card View
  if (isMobile) {
    return (
      <>
        <Stack spacing={2}>
          {events.map((event) => {
            const totalParticipants = (event.beneficiaries_count || 0) + (event.walk_ins_count || 0);
            
            return (
              <Card 
                key={event.id} 
                elevation={0}
                sx={{ 
                  transition: 'all 0.2s ease-in-out',
                  borderRadius: 3,
                  border: `1px solid ${theme.palette.divider}`,
                  '&:hover': { 
                    borderColor: alpha(primary, 0.3),
                    boxShadow: `0 4px 12px ${alpha(neutral, 0.08)}`,
                    transform: 'translateY(-2px)'
                  }
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  {/* Header */}
                  <Box display="flex" alignItems="flex-start" justifyContent="space-between" mb={2}>
                    <Box flex={1}>
                      <Typography variant="body1" fontWeight={600} sx={{ color: 'text.primary', mb: 1, lineHeight: 1.4 }}>
                        {event.catalog?.name || 'Service Event'}
                      </Typography>
                      <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} mb={1.5}>
                        {renderStatusChip(event.status)}
                        {event.catalog?.sector && (
                          <Chip
                            label={event.catalog.sector.name}
                            size="small"
                            icon={<Package size={12} />}
                            sx={{
                              bgcolor: alpha(primary, 0.08),
                              color: primary,
                              fontWeight: 500,
                              fontSize: '0.7rem',
                              height: 24,
                              '& .MuiChip-icon': {
                                color: primary,
                                fontSize: 12
                              }
                            }}
                          />
                        )}
                      </Stack>
                      <Box display="flex" alignItems="center" gap={0.5}>
                        <MapPin size={14} color={neutralLight} />
                        <Typography variant="body2" color="text.secondary" fontWeight={500}>
                          {event.barangay}
                        </Typography>
                      </Box>
                    </Box>
                    <IconButton
                      onClick={() => onViewEvent(event)}
                      size="small"
                      sx={{
                        color: primary,
                        bgcolor: alpha(primary, 0.1),
                        ml: 2,
                        width: 36,
                        height: 36,
                        '&:hover': { 
                          bgcolor: alpha(primary, 0.2),
                          transform: 'scale(1.05)'
                        },
                        transition: 'all 0.2s'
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
                            width: 36,
                            height: 36,
                            bgcolor: alpha(primary, 0.1),
                            color: primary,
                            fontWeight: 600,
                            fontSize: '0.875rem'
                          }}
                        >
                          {event.coordinator.fname?.charAt(0)}{event.coordinator.lname?.charAt(0)}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600} color="text.primary">
                            {event.coordinator.fname} {event.coordinator.lname}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Coordinator
                          </Typography>
                        </Box>
                      </Box>
                    )}

                    <Box display="flex" alignItems="center" gap={1}>
                      <Calendar size={16} color={neutralLight} />
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                        {formatDate(event.service_date)}
                      </Typography>
                    </Box>

                    {/* Total Participants */}
                    <Box display="flex" alignItems="center" gap={1}>
                      <Users size={16} color={primary} />
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                        <strong style={{ color: theme.palette.text.primary }}>{totalParticipants}</strong> Total Participants
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Stack>

        {/* Mobile Pagination */}
        <Box mt={3}>
          <TablePagination
            component="div"
            count={pagination.total}
            page={pagination.current_page - 1}
            onPageChange={handleChangePage}
            rowsPerPage={pagination.per_page}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[10, 15, 25, 50]}
            sx={{
              '& .MuiTablePagination-toolbar': {
                borderTop: `1px solid ${theme.palette.divider}`,
                pt: 2
              }
            }}
          />
        </Box>
      </>
    );
  }

  // Desktop Table View
  return (
    <Box sx={{ position: 'relative' }}>
      {loading && (
        <LinearProgress 
          sx={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            right: 0,
            zIndex: 1,
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8
          }} 
        />
      )}
      
      <TableContainer 
        component={Paper} 
        elevation={0}
        sx={{ 
          borderRadius: 3,
          border: `1px solid ${theme.palette.divider}`,
          overflow: 'hidden',
        }}
      >
        <Table sx={{ minWidth: 650 }}>
          <TableHead 
            sx={{ 
              bgcolor: alpha(neutral, 0.04),
              borderBottom: `2px solid ${theme.palette.divider}`,
            }}
          >
            <TableRow>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5, px: 2, color: 'text.primary', letterSpacing: '0.5px', width: '25%' }}>
                SERVICE NAME
              </TableCell>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5, px: 1.5, color: 'text.primary', letterSpacing: '0.5px', width: '15%' }}>
                LOCATION
              </TableCell>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5, px: 1.5, color: 'text.primary', letterSpacing: '0.5px', width: '20%' }}>
                COORDINATOR
              </TableCell>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5, px: 1.5, color: 'text.primary', letterSpacing: '0.5px', width: '12%' }}>
                STATUS
              </TableCell>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5, px: 1.5, color: 'text.primary', letterSpacing: '0.5px', width: '14%' }}>
                SERVICE DATE
              </TableCell>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5, px: 1.5, color: 'text.primary', letterSpacing: '0.5px', width: '14%' }}>
                BENEFICIARY
              </TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5, px: 1.5, width: '8%', color: 'text.primary', letterSpacing: '0.5px' }}>
                ACTIONS
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {events.map((event, index) => {
              const totalParticipants = (event.beneficiaries_count || 0) + (event.walk_ins_count || 0);
              
              return (
                <TableRow 
                  key={event.id}
                  sx={{ 
                    '&:hover': { 
                      bgcolor: alpha(primary, 0.02),
                    },
                    transition: 'background-color 0.15s ease',
                    borderBottom: index === events.length - 1 ? 'none' : `1px solid ${theme.palette.divider}`
                  }}
                >
                  <TableCell sx={{ py: 2.5 }}>
                    <Typography variant="body2" fontWeight={600} sx={{ color: 'text.primary', mb: 0.5 }}>
                      {event.catalog?.name || 'Service Event'}
                    </Typography>
                    {event.catalog?.sector && (
                      <Chip
                        label={event.catalog.sector.name}
                        size="small"
                        icon={<Package size={10} />}
                        sx={{
                          bgcolor: alpha(primary, 0.08),
                          color: primary,
                          fontWeight: 500,
                          fontSize: '0.688rem',
                          height: 20,
                          '& .MuiChip-icon': {
                            color: primary,
                            fontSize: 10,
                            marginLeft: '4px'
                          },
                          '& .MuiChip-label': {
                            px: 1
                          }
                        }}
                      />
                    )}
                  </TableCell>
                  
                  <TableCell sx={{ py: 2.5 }}>
                    <Box display="flex" alignItems="center" gap={0.75}>
                      <MapPin size={14} color={neutralLight} />
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                        {event.barangay}
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    {event.coordinator ? (
                      <Box display="flex" alignItems="center" gap={1.5}>
                        <Avatar 
                          sx={{ 
                            width: 36, 
                            height: 36, 
                            bgcolor: alpha(primary, 0.1),
                            color: primary,
                            fontSize: '0.813rem',
                            fontWeight: 600
                          }}
                        >
                          {event.coordinator.fname?.charAt(0)}{event.coordinator.lname?.charAt(0)}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600} sx={{ color: 'text.primary', lineHeight: 1.3 }}>
                            {event.coordinator.fname} {event.coordinator.lname}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Coordinator
                          </Typography>
                        </Box>
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">—</Typography>
                    )}
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    {renderStatusChip(event.status)}
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    <Box display="flex" alignItems="center" gap={0.75}>
                      <Calendar size={14} color={neutralLight} />
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                        {formatDate(event.service_date)}
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell sx={{ py: 2.5 }}>
                    <Box display="flex" alignItems="center" gap={0.75}>
                      <Users size={16} color={primary} />
                      <Typography variant="body2" fontWeight={600} color="text.primary">
                        {totalParticipants}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        total
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell align="center" sx={{ py: 2.5 }}>
                    <Tooltip title="View Details" placement="top" arrow>
                      <IconButton
                        size="small"
                        onClick={() => onViewEvent(event)}
                        sx={{
                          color: primary,
                          bgcolor: alpha(primary, 0.1),
                          width: 36,
                          height: 36,
                          '&:hover': {
                            bgcolor: alpha(primary, 0.2),
                            transform: 'scale(1.1)'
                          },
                          transition: 'all 0.2s'
                        }}
                      >
                        <Eye size={16} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Desktop Pagination */}
      <Box 
        mt={2} 
        sx={{ 
          display: 'flex', 
          justifyContent: 'flex-end',
          borderTop: `1px solid ${theme.palette.divider}`,
          pt: 2
        }}
      >
        <TablePagination
          component="div"
          count={pagination.total}
          page={pagination.current_page - 1}
          onPageChange={handleChangePage}
          rowsPerPage={pagination.per_page}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[10, 15, 25, 50]}
          labelRowsPerPage="Rows:"
          sx={{
            '& .MuiTablePagination-select': {
              fontWeight: 500
            }
          }}
        />
      </Box>
    </Box>
  );
}

ServiceHistoryTable.propTypes = {
  events: PropTypes.array.isRequired,
  onViewEvent: PropTypes.func.isRequired,
  pagination: PropTypes.shape({
    current_page: PropTypes.number.isRequired,
    last_page: PropTypes.number.isRequired,
    per_page: PropTypes.number.isRequired,
    total: PropTypes.number.isRequired,
  }).isRequired,
  onPageChange: PropTypes.func.isRequired,
  onRowsPerPageChange: PropTypes.func.isRequired,
  loading: PropTypes.bool,
};

ServiceHistoryTable.defaultProps = {
  loading: false,
};

export default ServiceHistoryTable;