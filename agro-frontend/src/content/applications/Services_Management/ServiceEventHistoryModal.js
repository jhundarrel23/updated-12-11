/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Grid,
  Divider,
  Card,
  CardContent,
  Box,
  Chip,
  Avatar,
  Stack,
  IconButton,
  Collapse,
  useTheme,
  alpha,
  Tab,
  Tabs,
} from '@mui/material';
import {
  User,
  MapPin,
  Calendar,
  ChevronDown,
  ChevronUp,
  Package,
  CheckCircle,
  Clock,
  X,
  Users,
  Activity,
  Sprout,
  TreePine,
  UserPlus,
  Box as BoxIcon,
  AlertCircle,
  FileText,
  Download,
} from 'lucide-react';
import { useState } from 'react';

function ServiceEventHistoryModal({ 
  open, 
  onClose, 
  event,
}) {
  const theme = useTheme();
  const [expandedBeneficiary, setExpandedBeneficiary] = useState(null);
  const [expandedWalkIn, setExpandedWalkIn] = useState(null);
  const [activeTab, setActiveTab] = useState(0);

  // Forest theme colors
  const forestGreen = '#2d5016';
  const leafGreen = '#4a7c2c';
  const oceanBlue = '#1e5f74';
  const skyBlue = '#3d8ea8';
  const lightGreen = '#7cb342';
  const errorRed = '#d32f2f';

  if (!event) return null;

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const renderStatusChip = (status) => {
    const statusConfig = {
      completed: { 
        color: 'success', 
        icon: <CheckCircle size={16} />,
        gradient: `linear-gradient(135deg, ${lightGreen} 0%, ${leafGreen} 100%)`,
        label: 'Completed'
      },
      cancelled: { 
        color: 'error', 
        icon: <X size={16} />,
        gradient: `linear-gradient(135deg, #ef5350 0%, #c62828 100%)`,
        label: 'Cancelled'
      },
    };
    
    const config = statusConfig[status] || { 
      color: 'default', 
      icon: <Clock size={16} />,
      gradient: 'linear-gradient(135deg, #9e9e9e 0%, #616161 100%)',
      label: status
    };
    
    return (
      <Chip
        label={config.label}
        size="medium"
        icon={config.icon}
        sx={{ 
          textTransform: 'capitalize',
          fontWeight: 700,
          fontSize: '0.875rem',
          px: 1,
          color: 'white',
          background: config.gradient,
          border: 'none',
          '& .MuiChip-icon': { 
            fontSize: 16,
            color: 'white'
          },
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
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

  const formatDateTime = (dateStr) => {
    return dateStr ? new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) : '—';
  };

  const handleExpandBeneficiary = (beneficiaryId) => {
    setExpandedBeneficiary(expandedBeneficiary === beneficiaryId ? null : beneficiaryId);
  };

  const handleExpandWalkIn = (walkInId) => {
    setExpandedWalkIn(expandedWalkIn === walkInId ? null : walkInId);
  };

  const handleExportEvent = () => {
    try {
      const eventData = {
        'Service Name': event.catalog?.name || 'N/A',
        'Sector': event.catalog?.sector?.sector_name || 'N/A',
        'Location': event.barangay || 'N/A',
        'Coordinator': event.coordinator ? `${event.coordinator.fname} ${event.coordinator.lname}` : 'N/A',
        'Status': event.status,
        'Service Date': formatDate(event.service_date),
        'Created At': formatDateTime(event.created_at),
        'Updated At': formatDateTime(event.updated_at),
        'Total Beneficiaries': beneficiaries.length,
        'Total Walk-ins': walkIns.length,
        'Total Stocks Used': stocks.length,
        'Remarks': event.remarks || 'N/A'
      };

      if (event.status === 'cancelled' && event.cancellation_reason) {
        eventData['Cancellation Reason'] = event.cancellation_reason;
      }

      const csvContent = Object.entries(eventData)
        .map(([key, value]) => `"${key}","${value}"`)
        .join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `service-event-${event.id}-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  // Get beneficiaries and walk-ins from event
  const beneficiaries = event.beneficiaries || [];
  const walkIns = event.serviceAggregates || event.service_aggregates || [];
  const stocks = event.stocks || [];

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="lg" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }
      }}
    >
      <DialogTitle 
        sx={{ 
          pb: 2,
          background: event.status === 'cancelled' 
            ? `linear-gradient(135deg, ${errorRed} 0%, #b71c1c 100%)`
            : `linear-gradient(135deg, ${forestGreen} 0%, ${oceanBlue} 100%)`,
          color: 'white',
        }}
      >
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar 
              sx={{ 
                bgcolor: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(10px)',
                border: '2px solid rgba(255,255,255,0.3)',
              }}
            >
              <FileText size={24} color="white" />
            </Avatar>
            <Box>
              <Typography variant="h5" component="div" fontWeight={700}>
                Service Event History
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Historical record details
              </Typography>
            </Box>
          </Box>
          <IconButton
            onClick={handleExportEvent}
            sx={{
              color: 'white',
              bgcolor: 'rgba(255,255,255,0.2)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' }
            }}
          >
            <Download size={20} />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent dividers sx={{ p: 3, bgcolor: '#f5f9f7' }}>
        {/* Event Header Card */}
        <Card 
          elevation={0} 
          sx={{ 
            mb: 3, 
            background: event.status === 'cancelled'
              ? `linear-gradient(135deg, ${alpha(errorRed, 0.15)} 0%, ${alpha(errorRed, 0.05)} 100%)`
              : `linear-gradient(135deg, ${alpha(leafGreen, 0.15)} 0%, ${alpha(oceanBlue, 0.15)} 100%)`,
            border: event.status === 'cancelled'
              ? `2px solid ${alpha(errorRed, 0.3)}`
              : `2px solid ${alpha(leafGreen, 0.3)}`,
            borderRadius: 2,
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: 0,
              width: '200px',
              height: '200px',
              background: `radial-gradient(circle, ${alpha(event.status === 'cancelled' ? errorRed : skyBlue, 0.2)} 0%, transparent 70%)`,
              pointerEvents: 'none',
            }
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Box display="flex" alignItems="center" gap={2} mb={1}>
                  {event.status === 'cancelled' ? (
                    <X size={28} color={errorRed} />
                  ) : (
                    <CheckCircle size={28} color={leafGreen} />
                  )}
                  <Typography variant="h4" sx={{ fontWeight: 800, color: event.status === 'cancelled' ? errorRed : forestGreen }}>
                    {event.catalog?.name || 'Service Event'}
                  </Typography>
                </Box>
                <Typography variant="body1" color="text.secondary" sx={{ pl: 5 }}>
                  Created on {formatDate(event.created_at)}
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Stack spacing={2.5}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                      Coordinator
                    </Typography>
                    <Box 
                      display="flex" 
                      alignItems="center" 
                      gap={1.5}
                      sx={{
                        bgcolor: 'white',
                        p: 1.5,
                        borderRadius: 1.5,
                        border: `1px solid ${alpha(leafGreen, 0.2)}`,
                      }}
                    >
                      <User size={20} color={leafGreen} />
                      <Typography variant="body1" fontWeight={700} color={forestGreen}>
                        {event.coordinator
                          ? `${event.coordinator.fname} ${event.coordinator.lname}`
                          : '—'}
                      </Typography>
                    </Box>
                  </Box>
                  
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                      Location
                    </Typography>
                    <Box 
                      display="flex" 
                      alignItems="center" 
                      gap={1.5}
                      sx={{
                        bgcolor: 'white',
                        p: 1.5,
                        borderRadius: 1.5,
                        border: `1px solid ${alpha(oceanBlue, 0.2)}`,
                      }}
                    >
                      <MapPin size={20} color={oceanBlue} />
                      <Typography variant="body1" fontWeight={700} color={oceanBlue}>
                        {event.barangay || '—'}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Stack spacing={2.5}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                      Service Date
                    </Typography>
                    <Box 
                      display="flex" 
                      alignItems="center" 
                      gap={1.5}
                      sx={{
                        bgcolor: 'white',
                        p: 1.5,
                        borderRadius: 1.5,
                        border: `1px solid ${alpha(leafGreen, 0.2)}`,
                      }}
                    >
                      <Calendar size={20} color={leafGreen} />
                      <Typography variant="body1" fontWeight={700} color={forestGreen}>
                        {formatDate(event.service_date)}
                      </Typography>
                    </Box>
                  </Box>

                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                      Sector
                    </Typography>
                    <Box 
                      display="flex" 
                      alignItems="center" 
                      gap={1.5}
                      sx={{
                        bgcolor: 'white',
                        p: 1.5,
                        borderRadius: 1.5,
                        border: `1px solid ${alpha(leafGreen, 0.2)}`,
                      }}
                    >
                      <Package size={20} color={leafGreen} />
                      <Typography variant="body1" fontWeight={700} color={forestGreen}>
                        {event.catalog?.sector?.sector_name || '—'}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </Grid>
              
              <Grid item xs={12}>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                    Status
                  </Typography>
                  <Box>
                    {renderStatusChip(event.status)}
                  </Box>
                </Box>
              </Grid>

              {/* Timestamps */}
              <Grid item xs={12} md={6}>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                    Created At
                  </Typography>
                  <Box 
                    sx={{
                      bgcolor: 'white',
                      p: 1.5,
                      borderRadius: 1.5,
                      border: `1px solid ${alpha(leafGreen, 0.2)}`,
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {formatDateTime(event.created_at)}
                    </Typography>
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                    Last Updated
                  </Typography>
                  <Box 
                    sx={{
                      bgcolor: 'white',
                      p: 1.5,
                      borderRadius: 1.5,
                      border: `1px solid ${alpha(leafGreen, 0.2)}`,
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {formatDateTime(event.updated_at)}
                    </Typography>
                  </Box>
                </Box>
              </Grid>

              {/* Cancellation Reason - Only show if cancelled */}
              {event.status === 'cancelled' && event.cancellation_reason && (
                <Grid item xs={12}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <AlertCircle size={16} color={errorRed} />
                        <span>Cancellation Reason</span>
                      </Box>
                    </Typography>
                    <Box 
                      sx={{
                        bgcolor: alpha(errorRed, 0.05),
                        p: 2,
                        borderRadius: 1.5,
                        border: `2px solid ${alpha(errorRed, 0.2)}`,
                      }}
                    >
                      <Typography variant="body2" color="text.primary" fontWeight={500}>
                        {event.cancellation_reason}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              )}

              {/* Regular Remarks */}
              {event.remarks && (
                <Grid item xs={12}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={600}>
                      Remarks
                    </Typography>
                    <Box 
                      sx={{
                        bgcolor: 'white',
                        p: 2,
                        borderRadius: 1.5,
                        border: `1px solid ${alpha(leafGreen, 0.2)}`,
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {event.remarks}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              )}
            </Grid>
          </CardContent>
        </Card>

        <Divider sx={{ my: 3, borderColor: alpha(leafGreen, 0.2) }} />

        {/* Tabs for Beneficiaries, Walk-ins, and Stocks */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange}
            sx={{
              '& .MuiTab-root': {
                fontWeight: 600,
                fontSize: '0.9rem',
              },
              '& .Mui-selected': {
                color: forestGreen,
              },
              '& .MuiTabs-indicator': {
                backgroundColor: leafGreen,
                height: 3,
              }
            }}
          >
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <Users size={18} />
                  <span>Beneficiaries ({beneficiaries.length})</span>
                </Box>
              } 
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <UserPlus size={18} />
                  <span>Walk-ins ({walkIns.length})</span>
                </Box>
              } 
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <BoxIcon size={18} />
                  <span>Stocks ({stocks.length})</span>
                </Box>
              } 
            />
          </Tabs>
        </Box>

        {/* Tab Panel 0: Beneficiaries */}
        {activeTab === 0 && (
          <Box>
            {beneficiaries.length > 0 ? (
              <Stack spacing={2}>
                {beneficiaries.map((beneficiary) => {
                  const isExpanded = expandedBeneficiary === beneficiary.id;

                  return (
                    <Card 
                      key={beneficiary.id} 
                      elevation={2}
                      sx={{ 
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        borderRadius: 2,
                        border: `2px solid ${alpha(leafGreen, 0.2)}`,
                        '&:hover': { 
                          elevation: 8,
                          transform: 'translateY(-4px)',
                          boxShadow: `0 12px 24px ${alpha(leafGreen, 0.2)}`,
                          borderColor: leafGreen,
                        }
                      }}
                    >
                      <CardContent sx={{ pb: isExpanded ? 1 : 2 }}>
                        <Box 
                          display="flex" 
                          alignItems="center" 
                          justifyContent="space-between"
                          sx={{ cursor: 'pointer' }}
                          onClick={() => handleExpandBeneficiary(beneficiary.id)}
                        >
                          <Box display="flex" alignItems="center" gap={2} flex={1}>
                            <Avatar 
                              sx={{ 
                                background: `linear-gradient(135deg, ${leafGreen} 0%, ${oceanBlue} 100%)`,
                                width: 48,
                                height: 48,
                              }}
                            >
                              <User size={24} />
                            </Avatar>
                            
                            <Box flex={1}>
                              <Typography variant="h6" fontWeight={700} color={forestGreen}>
                                {beneficiary.beneficiary?.user 
                                  ? `${beneficiary.beneficiary.user.fname} ${beneficiary.beneficiary.user.lname}`
                                  : 'Unknown Beneficiary'}
                              </Typography>
                              
                              <Box display="flex" alignItems="center" gap={2} mt={0.5} flexWrap="wrap">
                                {beneficiary.beneficiary?.user?.email && (
                                  <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                    {beneficiary.beneficiary.user.email}
                                  </Typography>
                                )}
                                {beneficiary.species && (
                                  <Chip 
                                    label={beneficiary.species}
                                    size="small"
                                    sx={{
                                      bgcolor: alpha(leafGreen, 0.1),
                                      color: leafGreen,
                                      fontWeight: 600,
                                    }}
                                  />
                                )}
                                {beneficiary.breed && (
                                  <Chip 
                                    label={beneficiary.breed}
                                    size="small"
                                    sx={{
                                      bgcolor: alpha(oceanBlue, 0.1),
                                      color: oceanBlue,
                                      fontWeight: 600,
                                    }}
                                  />
                                )}
                              </Box>
                            </Box>
                          </Box>
                          
                          <Box display="flex" alignItems="center" gap={2}>
                            <Chip 
                              label={beneficiary.status}
                              size="small"
                              sx={{
                                fontWeight: 700,
                                textTransform: 'capitalize',
                                bgcolor: beneficiary.status === 'provided' ? alpha(lightGreen, 0.2) :
                                         beneficiary.status === 'pending' ? alpha('#ffa726', 0.2) :
                                         alpha('#ef5350', 0.2),
                                color: beneficiary.status === 'provided' ? lightGreen :
                                       beneficiary.status === 'pending' ? '#fb8c00' :
                                       '#c62828',
                              }}
                            />
                            <IconButton 
                              size="small"
                              sx={{
                                bgcolor: alpha(leafGreen, 0.1),
                                '&:hover': { bgcolor: alpha(leafGreen, 0.2) }
                              }}
                            >
                              {isExpanded ? <ChevronUp size={20} color={leafGreen} /> : <ChevronDown size={20} color={leafGreen} />}
                            </IconButton>
                          </Box>
                        </Box>

                        <Collapse in={isExpanded}>
                          <Box mt={2} pt={2} borderTop={`2px solid ${alpha(leafGreen, 0.2)}`}>
                            <Grid container spacing={2}>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                  Quantity
                                </Typography>
                                <Typography variant="body1" fontWeight={700} color={forestGreen}>
                                  {beneficiary.quantity || '—'}
                                </Typography>
                              </Grid>
                              {beneficiary.remarks && (
                                <Grid item xs={12}>
                                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                    Remarks
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
                                    {walkIn.remarks}
                                  </Typography>
                                </Grid>
                              )}
                            </Grid>
                          </Box>
                        </Collapse>
                      </CardContent>
                    </Card>
                  );
                })}
              </Stack>
            ) : (
              <Card 
                elevation={0} 
                sx={{ 
                  p: 4, 
                  textAlign: 'center', 
                  bgcolor: alpha(oceanBlue, 0.05),
                  border: `2px dashed ${alpha(oceanBlue, 0.3)}`,
                  borderRadius: 2,
                }}
              >
                <UserPlus size={48} color={alpha(oceanBlue, 0.5)} style={{ marginBottom: 16 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom fontWeight={700}>
                  No Walk-ins
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  No walk-in participants were registered for this event.
                </Typography>
              </Card>
            )}
          </Box>
        )}

        {/* Tab Panel 2: Stocks */}
        {activeTab === 2 && (
          <Box>
            {stocks.length > 0 ? (
              <Stack spacing={2}>
                {stocks.map((stock) => (
                  <Card 
                    key={stock.id} 
                    elevation={1}
                    sx={{ 
                      transition: 'all 0.2s ease',
                      borderRadius: 2,
                      border: `1px solid ${alpha(leafGreen, 0.2)}`,
                      '&:hover': { 
                        boxShadow: `0 4px 12px ${alpha(leafGreen, 0.15)}`,
                      }
                    }}
                  >
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Avatar 
                          sx={{ 
                            background: `linear-gradient(135deg, ${lightGreen} 0%, ${leafGreen} 100%)`,
                            width: 48,
                            height: 48,
                          }}
                        >
                          <BoxIcon size={24} />
                        </Avatar>
                        
                        <Box flex={1}>
                          <Typography variant="h6" fontWeight={700} color={forestGreen}>
                            {stock.inventory?.item_name || 'Stock Item'}
                          </Typography>
                          
                          <Box display="flex" alignItems="center" gap={2} mt={0.5}>
                            <Typography variant="body2" color="text.secondary" fontWeight={600}>
                              Quantity: {stock.pivot?.quantity_used || stock.quantity_used} {stock.inventory?.unit || ''}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                      
                      {(stock.pivot?.remarks || stock.remarks) && (
                        <Box mt={2} pt={2} borderTop={`1px solid ${alpha(leafGreen, 0.1)}`}>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>
                            Remarks
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {stock.pivot?.remarks || stock.remarks}
                          </Typography>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            ) : (
              <Card 
                elevation={0} 
                sx={{ 
                  p: 4, 
                  textAlign: 'center', 
                  bgcolor: alpha(leafGreen, 0.05),
                  border: `2px dashed ${alpha(leafGreen, 0.3)}`,
                  borderRadius: 2,
                }}
              >
                <BoxIcon size={48} color={alpha(forestGreen, 0.5)} style={{ marginBottom: 16 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom fontWeight={700}>
                  No Stocks Linked
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  No inventory stocks were linked to this event.
                </Typography>
              </Card>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions 
        sx={{ 
          p: 3, 
          gap: 1,
          background: `linear-gradient(135deg, ${alpha(leafGreen, 0.05)} 0%, ${alpha(oceanBlue, 0.05)} 100%)`,
        }}
      >
        <Button 
          onClick={onClose} 
          variant="contained"
          size="large"
          sx={{
            fontWeight: 700,
            background: `linear-gradient(135deg, ${forestGreen} 0%, ${oceanBlue} 100%)`,
            '&:hover': {
              background: `linear-gradient(135deg, ${leafGreen} 0%, ${skyBlue} 100%)`,
            }
          }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ServiceEventHistoryModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  event: PropTypes.object,
};

export default ServiceEventHistoryModal;