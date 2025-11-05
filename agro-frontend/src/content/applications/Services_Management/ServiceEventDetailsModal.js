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
  TextField,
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
  UserPlus,
  Box as BoxIcon,
  AlertCircle,
} from 'lucide-react';
import { useState } from 'react';

function ServiceEventDetailsModal({ 
  open, 
  onClose, 
  event, 
  onScheduleEvent, 
  onCompleteEvent,  
  onCancelEvent, 
  user 
}) {
  const theme = useTheme();
  const [expandedBeneficiary, setExpandedBeneficiary] = useState(null);
  const [expandedWalkIn, setExpandedWalkIn] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [cancellationReason, setCancellationReason] = useState('');
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  // Forest theme colors
  const forestGreen = '#2d5016';
  const leafGreen = '#4a7c2c';
  const oceanBlue = '#1e5f74';
  const skyBlue = '#3d8ea8';
  const lightGreen = '#7cb342';

  if (!event) return null;

  // Helper functions to safely access beneficiary data
  const getBeneficiaryName = (beneficiary) => {
    let beneficiaryUser = null;
    
    if (beneficiary?.enrollment?.beneficiaryDetail?.user) {
      beneficiaryUser = beneficiary.enrollment.beneficiaryDetail.user;
    }
    else if (beneficiary?.enrollment?.beneficiary_detail?.user) {
      beneficiaryUser = beneficiary.enrollment.beneficiary_detail.user;
    }
    else if (beneficiary?.beneficiary?.user) {
      beneficiaryUser = beneficiary.beneficiary.user;
    }
    
    if (!beneficiaryUser) {
      console.log('Beneficiary data structure:', beneficiary);
      return 'Unknown Beneficiary';
    }
    
    const { fname, mname, lname } = beneficiaryUser;
    return `${fname || ''} ${mname ? mname + ' ' : ''}${lname || ''}`.trim() || 'Unknown Beneficiary';
  };

  const getBeneficiaryEmail = (beneficiary) => {
    return beneficiary?.enrollment?.beneficiaryDetail?.user?.email || 
           beneficiary?.enrollment?.beneficiary_detail?.user?.email ||
           beneficiary?.beneficiary?.user?.email || 
           'N/A';
  };

  const getBeneficiaryContact = (beneficiary) => {
    return beneficiary?.enrollment?.beneficiaryDetail?.user?.contact_number || 
           beneficiary?.enrollment?.beneficiary_detail?.user?.contact_number ||
           beneficiary?.beneficiary?.user?.contact_number || 
           'N/A';
  };

  const getRSBSANumber = (beneficiary) => {
    return beneficiary?.enrollment?.beneficiaryDetail?.rsbsa_number || 
           beneficiary?.enrollment?.beneficiary_detail?.rsbsa_number ||
           beneficiary?.beneficiary?.rsbsa_number || 
           'N/A';
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleCancelClick = () => {
    setShowCancelDialog(true);
  };

  const handleCancelConfirm = () => {
    if (cancellationReason.trim()) {
      onCancelEvent(event.id, cancellationReason);
      setShowCancelDialog(false);
      setCancellationReason('');
      onClose();
    }
  };

  const renderStatusChip = (status) => {
    const statusConfig = {
      pending: { 
        color: 'warning', 
        icon: <Clock size={16} />,
        gradient: 'linear-gradient(135deg, #ffa726 0%, #fb8c00 100%)'
      },
      scheduled: { 
        color: 'info', 
        icon: <Calendar size={16} />,
        gradient: `linear-gradient(135deg, ${skyBlue} 0%, ${oceanBlue} 100%)`
      },
      in_progress: { 
        color: 'info', 
        icon: <Activity size={16} />,
        gradient: 'linear-gradient(135deg, #42a5f5 0%, #1e88e5 100%)'
      },
      ongoing: { 
        color: 'info', 
        icon: <Sprout size={16} />,
        gradient: 'linear-gradient(135deg, #42a5f5 0%, #1e88e5 100%)'
      },
      completed: { 
        color: 'success', 
        icon: <CheckCircle size={16} />,
        gradient: `linear-gradient(135deg, ${lightGreen} 0%, ${leafGreen} 100%)`
      },
      cancelled: { 
        color: 'error', 
        icon: <X size={16} />,
        gradient: 'linear-gradient(135deg, #ef5350 0%, #c62828 100%)'
      },
    };
    
    const config = statusConfig[status] || { 
      color: 'default', 
      icon: <Clock size={16} />,
      gradient: 'linear-gradient(135deg, #9e9e9e 0%, #616161 100%)'
    };
    
    return (
      <Chip
        label={status?.replace('_', ' ')}
        size="small"
        icon={config.icon}
        sx={{ 
          textTransform: 'capitalize',
          fontWeight: 700,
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

  const canSchedule = (user?.role === 'admin' || user?.role === 'coordinator') && event.status === 'pending';
  const canComplete = (user?.role === 'coordinator') && 
                     (event.status === 'scheduled' || event.status === 'in_progress' || event.status === 'ongoing');
  const canCancel = (user?.role === 'coordinator') && event.status !== 'completed' && event.status !== 'cancelled';

  const handleExpandBeneficiary = (beneficiaryId) => {
    setExpandedBeneficiary(expandedBeneficiary === beneficiaryId ? null : beneficiaryId);
  };

  const handleExpandWalkIn = (walkInId) => {
    setExpandedWalkIn(expandedWalkIn === walkInId ? null : walkInId);
  };

  const beneficiaries = event.beneficiaries || [];
  const walkIns = event.serviceAggregates || event.service_aggregates || [];
  const stocks = event.stocks || [];

  // Count unique beneficiaries (not species entries)
  const uniqueBeneficiariesCount = (() => {
    const uniqueIds = new Set();
    beneficiaries.forEach(b => {
      const beneficiaryId = b.enrollment?.id || b.beneficiary_id;
      uniqueIds.add(beneficiaryId);
    });
    return uniqueIds.size;
  })();

  const totalParticipantsCount = uniqueBeneficiariesCount + walkIns.length;

  return (
    <>
      <Dialog 
        open={open && !showCancelDialog} 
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
            background: `linear-gradient(135deg, ${forestGreen} 0%, ${oceanBlue} 100%)`,
            color: 'white',
          }}
        >
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar 
              sx={{ 
                bgcolor: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(10px)',
                border: '2px solid rgba(255,255,255,0.3)',
              }}
            >
              <Activity size={24} color="white" />
            </Avatar>
            <Box>
              <Typography variant="h5" component="div" fontWeight={700}>
                Service Event Details
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Comprehensive event overview
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        
        <DialogContent dividers sx={{ p: 3, bgcolor: '#f5f9f7' }}>
          {/* Event Header Card */}
          <Card 
            elevation={0} 
            sx={{ 
              mb: 3, 
              background: `linear-gradient(135deg, ${alpha(leafGreen, 0.15)} 0%, ${alpha(oceanBlue, 0.15)} 100%)`,
              border: `2px solid ${alpha(leafGreen, 0.3)}`,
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
                background: `radial-gradient(circle, ${alpha(skyBlue, 0.2)} 0%, transparent 70%)`,
                pointerEvents: 'none',
              }
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Box display="flex" alignItems="center" gap={2} mb={1}>
                    <Sprout size={28} color={leafGreen} />
                    <Typography variant="h4" sx={{ fontWeight: 800, color: forestGreen }}>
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
                          {event.catalog?.sector?.name || event.catalog?.sector?.sector_name || '—'}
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

          {/* Tabs for Participants and Stocks */}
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
                    <span>Participants ({totalParticipantsCount})</span>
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

          {/* Tab Panel 0: All Participants */}
          {activeTab === 0 && (
            <Box>
              {/* Registered Beneficiaries Section */}
              {beneficiaries.length > 0 && (
                <Box mb={walkIns.length > 0 ? 4 : 0}>
                  <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                    <User size={20} color={leafGreen} />
                    <Typography variant="h6" fontWeight={700} color={forestGreen}>
                      Registered Beneficiaries ({uniqueBeneficiariesCount})
                    </Typography>
                  </Box>
                  <Stack spacing={2}>
                    {(() => {
                      const groupedBeneficiaries = beneficiaries.reduce((acc, beneficiary) => {
                        const beneficiaryId = beneficiary.enrollment?.id || beneficiary.beneficiary_id;
                        if (!acc[beneficiaryId]) {
                          acc[beneficiaryId] = [];
                        }
                        acc[beneficiaryId].push(beneficiary);
                        return acc;
                      }, {});

                      return Object.values(groupedBeneficiaries).map((group) => {
                        const firstBeneficiary = group[0];
                        const isExpanded = expandedBeneficiary === firstBeneficiary.id;
                        const beneficiaryName = getBeneficiaryName(firstBeneficiary);
                        const beneficiaryEmail = getBeneficiaryEmail(firstBeneficiary);
                        const rsbsaNumber = getRSBSANumber(firstBeneficiary);
                        const beneficiaryContact = getBeneficiaryContact(firstBeneficiary);

                        return (
                          <Card 
                            key={firstBeneficiary.id} 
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
                                onClick={() => handleExpandBeneficiary(firstBeneficiary.id)}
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
                                    <Box display="flex" alignItems="center" gap={1.5}>
                                      <Typography variant="h6" fontWeight={700} color={forestGreen}>
                                        {beneficiaryName}
                                      </Typography>
                                      <Chip 
                                        label="Registered"
                                        size="small"
                                        sx={{
                                          bgcolor: alpha(leafGreen, 0.2),
                                          color: leafGreen,
                                          fontWeight: 700,
                                          fontSize: '0.65rem',
                                          height: 20,
                                        }}
                                      />
                                    </Box>
                                    
                                    <Box display="flex" alignItems="center" gap={2} mt={0.5} flexWrap="wrap">
                                      {beneficiaryEmail !== 'N/A' && (
                                        <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                          {beneficiaryEmail}
                                        </Typography>
                                      )}
                                      {rsbsaNumber !== 'N/A' && (
                                        <Chip 
                                          label={`RSBSA: ${rsbsaNumber}`}
                                          size="small"
                                          sx={{
                                            bgcolor: alpha(oceanBlue, 0.1),
                                            color: oceanBlue,
                                            fontWeight: 600,
                                            fontSize: '0.7rem',
                                          }}
                                        />
                                      )}
                                      <Chip 
                                        label={`${group.length} ${group.length === 1 ? 'Species' : 'Species'}`}
                                        size="small"
                                        sx={{
                                          bgcolor: alpha(leafGreen, 0.1),
                                          color: leafGreen,
                                          fontWeight: 600,
                                        }}
                                      />
                                    </Box>
                                  </Box>
                                </Box>
                                
                                <Box display="flex" alignItems="center" gap={2}>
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
                                  {beneficiaryContact !== 'N/A' && (
                                    <Box mb={2}>
                                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        Contact Number
                                      </Typography>
                                      <Typography variant="body1" fontWeight={700} color={forestGreen}>
                                        {beneficiaryContact}
                                      </Typography>
                                    </Box>
                                  )}
                                  
                                  <Typography variant="subtitle2" color="text.secondary" fontWeight={600} mb={1.5}>
                                    Species Breakdown
                                  </Typography>
                                  
                                  <Stack spacing={1.5}>
                                    {group.map((beneficiary) => (
                                      <Box 
                                        key={beneficiary.id}
                                        sx={{
                                          bgcolor: alpha(leafGreen, 0.05),
                                          p: 2,
                                          borderRadius: 1.5,
                                          border: `1px solid ${alpha(leafGreen, 0.15)}`,
                                        }}
                                      >
                                        <Grid container spacing={2} alignItems="center">
                                          <Grid item xs={12} sm={4}>
                                            <Box>
                                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                                Species
                                              </Typography>
                                              <Box display="flex" gap={1} mt={0.5} flexWrap="wrap">
                                                {beneficiary.species && (
                                                  <Chip 
                                                    label={beneficiary.species}
                                                    size="small"
                                                    sx={{
                                                      bgcolor: alpha(leafGreen, 0.15),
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
                                                      bgcolor: alpha(oceanBlue, 0.15),
                                                      color: oceanBlue,
                                                      fontWeight: 600,
                                                    }}
                                                  />
                                                )}
                                              </Box>
                                            </Box>
                                          </Grid>
                                          <Grid item xs={6} sm={3}>
                                            <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                              Quantity
                                            </Typography>
                                            <Typography variant="body1" fontWeight={700} color={forestGreen}>
                                              {beneficiary.quantity || '—'}
                                            </Typography>
                                          </Grid>
                                          <Grid item xs={6} sm={3}>
                                            <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                              Status
                                            </Typography>
                                            <Box mt={0.5}>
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
                                            </Box>
                                          </Grid>
                                          {beneficiary.remarks && (
                                            <Grid item xs={12}>
                                              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                                Remarks
                                              </Typography>
                                              <Typography variant="body2" color="text.secondary">
                                                {beneficiary.remarks}
                                              </Typography>
                                            </Grid>
                                          )}
                                        </Grid>
                                      </Box>
                                    ))}
                                  </Stack>
                                </Box>
                              </Collapse>
                            </CardContent>
                          </Card>
                        );
                      });
                    })()}
                  </Stack>
                </Box>
              )}

              {/* Walk-in Participants Section */}
              {walkIns.length > 0 && (
                <Box>
                  <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                    <UserPlus size={20} color={oceanBlue} />
                    <Typography variant="h6" fontWeight={700} color={oceanBlue}>
                      Walk-in Participants ({walkIns.length})
                    </Typography>
                  </Box>
                  <Stack spacing={2}>
                    {walkIns.map((walkIn) => {
                      const isExpanded = expandedWalkIn === walkIn.id;

                      return (
                        <Card 
                          key={walkIn.id} 
                          elevation={2}
                          sx={{ 
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            borderRadius: 2,
                            border: `2px solid ${alpha(oceanBlue, 0.2)}`,
                            '&:hover': { 
                              elevation: 8,
                              transform: 'translateY(-4px)',
                              boxShadow: `0 12px 24px ${alpha(oceanBlue, 0.2)}`,
                              borderColor: oceanBlue,
                            }
                          }}
                        >
                          <CardContent sx={{ pb: isExpanded ? 1 : 2 }}>
                            <Box 
                              display="flex" 
                              alignItems="center" 
                              justifyContent="space-between"
                              sx={{ cursor: 'pointer' }}
                              onClick={() => handleExpandWalkIn(walkIn.id)}
                            >
                              <Box display="flex" alignItems="center" gap={2} flex={1}>
                                <Avatar 
                                  sx={{ 
                                    background: `linear-gradient(135deg, ${skyBlue} 0%, ${oceanBlue} 100%)`,
                                    width: 48,
                                    height: 48,
                                  }}
                                >
                                  <UserPlus size={24} />
                                </Avatar>
                                
                                <Box flex={1}>
                                  <Box display="flex" alignItems="center" gap={1.5}>
                                    <Typography variant="h6" fontWeight={700} color={oceanBlue}>
                                      {walkIn.owner_name || 'Walk-in Participant'}
                                    </Typography>
                                    <Chip 
                                      label="Walk-in"
                                      size="small"
                                      sx={{
                                        bgcolor: alpha(oceanBlue, 0.2),
                                        color: oceanBlue,
                                        fontWeight: 700,
                                        fontSize: '0.65rem',
                                        height: 20,
                                      }}
                                    />
                                  </Box>
                                  
                                  <Box display="flex" alignItems="center" gap={2} mt={0.5} flexWrap="wrap">
                                    {walkIn.owner_contact && (
                                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                        {walkIn.owner_contact}
                                      </Typography>
                                    )}
                                    {walkIn.target_category && (
                                      <Chip 
                                        label={walkIn.target_category}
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
                                  label={walkIn.status}
                                  size="small"
                                  sx={{
                                    fontWeight: 700,
                                    textTransform: 'capitalize',
                                    bgcolor: walkIn.status === 'provided' ? alpha(lightGreen, 0.2) :
                                             walkIn.status === 'pending' ? alpha('#ffa726', 0.2) :
                                             walkIn.status === 'no_show' ? alpha('#9e9e9e', 0.2) :
                                             alpha('#ef5350', 0.2),
                                    color: walkIn.status === 'provided' ? lightGreen :
                                           walkIn.status === 'pending' ? '#fb8c00' :
                                           walkIn.status === 'no_show' ? '#616161' :
                                           '#c62828',
                                  }}
                                />
                                <IconButton 
                                  size="small"
                                  sx={{
                                    bgcolor: alpha(oceanBlue, 0.1),
                                    '&:hover': { bgcolor: alpha(oceanBlue, 0.2) }
                                  }}
                                >
                                  {isExpanded ? <ChevronUp size={20} color={oceanBlue} /> : <ChevronDown size={20} color={oceanBlue} />}
                                </IconButton>
                              </Box>
                            </Box>

                            <Collapse in={isExpanded}>
                              <Box mt={2} pt={2} borderTop={`2px solid ${alpha(oceanBlue, 0.2)}`}>
                                <Grid container spacing={2}>
                                  <Grid item xs={12} sm={6}>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                      Quantity
                                    </Typography>
                                    <Typography variant="body1" fontWeight={700} color={oceanBlue}>
                                      {walkIn.quantity} {walkIn.unit}
                                    </Typography>
                                  </Grid>
                                  {walkIn.service_item && (
                                    <Grid item xs={12} sm={6}>
                                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        Service Item
                                      </Typography>
                                      <Typography variant="body1" fontWeight={700} color={oceanBlue}>
                                        {walkIn.service_item}
                                      </Typography>
                                    </Grid>
                                  )}
                                  {walkIn.remarks && (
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
                </Box>
              )}

              {/* Empty State */}
              {beneficiaries.length === 0 && walkIns.length === 0 && (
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
                  <Users size={48} color={alpha(forestGreen, 0.5)} style={{ marginBottom: 16 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom fontWeight={700}>
                    No Participants
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    No beneficiaries or walk-ins have been added to this event yet.
                  </Typography>
                </Card>
              )}
            </Box>
          )}

          {/* Tab Panel 1: Stocks */}
          {activeTab === 1 && (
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
                    No inventory stocks have been linked to this event yet.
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
          {canSchedule && (
            <Button 
              onClick={() => onScheduleEvent(event.id)} 
              variant="contained"
              size="large"
              startIcon={<Calendar size={20} />}
              sx={{
                background: `linear-gradient(135deg, ${skyBlue} 0%, ${oceanBlue} 100%)`,
                fontWeight: 700,
                boxShadow: `0 4px 12px ${alpha(oceanBlue, 0.4)}`,
                '&:hover': {
                  background: `linear-gradient(135deg, ${oceanBlue} 0%, #1a4d5c 100%)`,
                  boxShadow: `0 6px 16px ${alpha(oceanBlue, 0.5)}`,
                }
              }}
            >
              Schedule Event
            </Button>
          )}
          
          {canComplete && (
            <Button 
              onClick={() => onCompleteEvent(event.id)} 
              variant="contained"
              size="large"
              startIcon={<CheckCircle size={20} />}
              sx={{
                background: `linear-gradient(135deg, ${lightGreen} 0%, ${leafGreen} 100%)`,
                fontWeight: 700,
                boxShadow: `0 4px 12px ${alpha(leafGreen, 0.4)}`,
                '&:hover': {
                  background: `linear-gradient(135deg, ${leafGreen} 0%, ${forestGreen} 100%)`,
                  boxShadow: `0 6px 16px ${alpha(leafGreen, 0.5)}`,
                }
              }}
            >
              Complete Event
            </Button>
          )}
          
          {canCancel && (
            <Button 
              onClick={handleCancelClick} 
              variant="contained"
              size="large"
              startIcon={<X size={20} />}
              sx={{
                background: 'linear-gradient(135deg, #ef5350 0%, #c62828 100%)',
                fontWeight: 700,
                boxShadow: '0 4px 12px rgba(239, 83, 80, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #c62828 0%, #b71c1c 100%)',
                  boxShadow: '0 6px 16px rgba(239, 83, 80, 0.5)',
                }
              }}
            >
              Cancel Event
            </Button>
          )}

          <Button 
            onClick={onClose} 
            variant="outlined"
            size="large"
            sx={{
              fontWeight: 700,
              borderWidth: 2,
              borderColor: alpha(forestGreen, 0.3),
              color: forestGreen,
              '&:hover': {
                borderWidth: 2,
                borderColor: forestGreen,
                bgcolor: alpha(forestGreen, 0.05),
              }
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog 
        open={showCancelDialog} 
        onClose={() => setShowCancelDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ bgcolor: alpha('#ef5350', 0.1) }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <AlertCircle size={24} color="#c62828" />
            <Typography variant="h6" fontWeight={700} color="#c62828">
              Cancel Service Event
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Typography variant="body1" gutterBottom>
            Are you sure you want to cancel this service event?
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Please provide a reason for cancellation:
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={4}
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
            placeholder="Enter cancellation reason..."
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => {
              setShowCancelDialog(false);
              setCancellationReason('');
            }}
            variant="outlined"
          >
            Go Back
          </Button>
          <Button 
            onClick={handleCancelConfirm}
            variant="contained"
            color="error"
            disabled={!cancellationReason.trim()}
          >
            Confirm Cancellation
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

ServiceEventDetailsModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  event: PropTypes.object,
  onScheduleEvent: PropTypes.func,
  onCompleteEvent: PropTypes.func,
  onCancelEvent: PropTypes.func,
  user: PropTypes.object,
};

export default ServiceEventDetailsModal;