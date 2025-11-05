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
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  useTheme,
  alpha,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import {
  User,
  MapPin,
  FileText,
  ChevronDown,
  ChevronUp,
  Package,
  CheckCircle,
  Clock,
  X,
  Calendar,
  Users,
  Award,
  Sprout,
  TreePine,
  Building2,
} from 'lucide-react';
import { useState } from 'react';

function ProgramDetailsModal({ 
  open, 
  onClose, 
  program, 
  onApproveProgram, 
  onCancelProgram,  
  onCompleteProgram, 
  user 
}) {
  const theme = useTheme();
  const [expandedBeneficiary, setExpandedBeneficiary] = useState(null);

  // Professional color palette
  const primaryDark = '#1e293b';
  const primaryBlue = '#2563eb';
  const secondaryBlue = '#3b82f6';
  const accentGreen = '#10b981';
  const neutralGray = '#64748b';
  const lightGray = '#f1f5f9';

  if (!program) return null;

  const renderStatusChip = (status) => {
    const statusConfig = {
      pending: { 
        color: '#f59e0b',
        bgColor: '#fef3c7',
        textColor: '#92400e',
        icon: <Clock size={14} />
      },
      ongoing: { 
        color: '#3b82f6',
        bgColor: '#dbeafe',
        textColor: '#1e40af',
        icon: <Sprout size={14} />
      },
      completed: { 
        color: '#10b981',
        bgColor: '#d1fae5',
        textColor: '#065f46',
        icon: <CheckCircle size={14} />
      },
      cancelled: { 
        color: '#ef4444',
        bgColor: '#fee2e2',
        textColor: '#991b1b',
        icon: <X size={14} />
      },
    };
    
    const config = statusConfig[status] || {};
    
    return (
      <Chip
        label={status}
        size="small"
        icon={config.icon}
        sx={{ 
          textTransform: 'capitalize',
          fontWeight: 600,
          fontSize: '0.75rem',
          height: '24px',
          color: config.textColor,
          bgcolor: config.bgColor,
          border: `1px solid ${config.color}`,
          '& .MuiChip-icon': { 
            color: config.textColor,
            marginLeft: '6px',
          },
        }}
      />
    );
  };

  const renderApprovalChip = (status) => {
    const configMap = {
      pending: {
        bgColor: '#fef3c7',
        textColor: '#92400e',
        borderColor: '#f59e0b',
      },
      approved: {
        bgColor: '#d1fae5',
        textColor: '#065f46',
        borderColor: '#10b981',
      },
      rejected: {
        bgColor: '#fee2e2',
        textColor: '#991b1b',
        borderColor: '#ef4444',
      },
    };
    
    const config = configMap[status] || {};
    
    return (
      <Chip
        label={status}
        size="small"
        sx={{ 
          textTransform: 'capitalize', 
          fontWeight: 600,
          fontSize: '0.75rem',
          height: '24px',
          color: config.textColor,
          bgcolor: config.bgColor,
          border: `1px solid ${config.borderColor}`,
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

  const formatCurrency = (value) => {
    return value ? `₱${parseFloat(value).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—';
  };

  const groupedBeneficiaries = program.beneficiaries?.reduce((acc, programBeneficiary) => {
    const rsbsaNumber = programBeneficiary.beneficiary?.system_generated_rsbsa_number || 
                       programBeneficiary.beneficiary?.manual_rsbsa_number;
    
    const beneficiaryKey = rsbsaNumber || 
                          programBeneficiary.beneficiary?.user?.id || 
                          `temp-${programBeneficiary.id}`;
    
    if (!acc[beneficiaryKey]) {
      acc[beneficiaryKey] = {
        beneficiary: programBeneficiary.beneficiary,
        items: [],
        rsbsaNumber: rsbsaNumber
      };
    }
    
    if (programBeneficiary.items && programBeneficiary.items.length > 0) {
      programBeneficiary.items.forEach(item => {
        const itemExists = acc[beneficiaryKey].items.some(existingItem => 
          existingItem.id === item.id || 
          (existingItem.inventory?.id === item.inventory?.id && existingItem.quantity === item.quantity)
        );
        
        if (!itemExists) {
          acc[beneficiaryKey].items.push(item);
        }
      });
    }
    
    return acc;
  }, {}) || {};

  const canApprove = user?.role === 'admin' && program.approval_status === 'pending';
  const canCancel = (user?.role === 'admin' || user?.role === 'coordinator') && 
                   program.status === 'pending' && 
                   program.approval_status === 'pending';
  const canComplete = user?.role === 'coordinator' && 
                     program.approval_status === 'approved' && 
                     program.status === 'ongoing';

  const handleExpandBeneficiary = (beneficiaryId) => {
    setExpandedBeneficiary(expandedBeneficiary === beneficiaryId ? null : beneficiaryId);
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="lg" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: '0 10px 40px rgba(0,0,0,0.12)',
        }
      }}
    >
      <DialogTitle 
        sx={{ 
          pb: 2,
          pt: 3,
          px: 3,
          bgcolor: 'white',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center" gap={2}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 1,
                bgcolor: alpha(primaryBlue, 0.1),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileText size={20} color={primaryBlue} />
            </Box>
            <Box>
              <Typography variant="h6" component="div" fontWeight={600} color={primaryDark}>
                Program Details
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Comprehensive program information
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={onClose} size="small">
            <X size={20} />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent sx={{ p: 3, bgcolor: lightGray }}>
        {/* Program Header */}
        <Card elevation={0} sx={{ mb: 3, border: '1px solid', borderColor: 'divider' }}>
          <CardContent sx={{ p: 3 }}>
            <Box mb={3}>
              <Typography variant="h5" fontWeight={600} color={primaryDark} gutterBottom>
                {program.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Created on {formatDate(program.created_at)}
              </Typography>
            </Box>

            <Grid container spacing={3}>
              {/* Left Column */}
              <Grid item xs={12} md={6}>
                <Stack spacing={2}>
                  {/* Coordinator */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                      COORDINATOR
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          bgcolor: alpha(primaryBlue, 0.1),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <User size={16} color={primaryBlue} />
                      </Box>
                      <Typography variant="body2" fontWeight={500} color={primaryDark}>
                        {program.creator
                          ? `${program.creator.fname} ${program.creator.lname}`
                          : '—'}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Sector */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                      SECTOR
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          bgcolor: alpha(accentGreen, 0.1),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Building2 size={16} color={accentGreen} />
                      </Box>
                      <Typography variant="body2" fontWeight={500} color={primaryDark}>
                        {program.creator?.sector?.sector_name || '—'}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Barangay */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                      BARANGAY
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          bgcolor: alpha(neutralGray, 0.1),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <MapPin size={16} color={neutralGray} />
                      </Box>
                      <Typography variant="body2" fontWeight={500} color={primaryDark}>
                        {program.barangay || '—'}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </Grid>

              {/* Right Column */}
              <Grid item xs={12} md={6}>
                <Stack spacing={2}>
                  {/* Status */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                      STATUS
                    </Typography>
                    <Stack direction="row" spacing={1}>
                      {renderApprovalChip(program.approval_status)}
                      {renderStatusChip(program.status)}
                    </Stack>
                  </Box>

                  {/* Duration */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                      DURATION
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          bgcolor: alpha(primaryBlue, 0.1),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Calendar size={16} color={primaryBlue} />
                      </Box>
                      <Typography variant="body2" fontWeight={500} color={primaryDark}>
                        {formatDate(program.start_date)} — {formatDate(program.end_date)}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Beneficiaries Section */}
        <Box>
          <Box 
            display="flex" 
            alignItems="center" 
            justifyContent="space-between"
            mb={2}
          >
            <Box display="flex" alignItems="center" gap={1.5}>
              <Typography variant="h6" fontWeight={600} color={primaryDark}>
                Beneficiaries
              </Typography>
              <Chip 
                label={Object.keys(groupedBeneficiaries).length} 
                size="small"
                sx={{
                  fontWeight: 600,
                  fontSize: '0.75rem',
                  height: '24px',
                  bgcolor: alpha(primaryBlue, 0.1),
                  color: primaryBlue,
                }}
              />
            </Box>
          </Box>

          {Object.keys(groupedBeneficiaries).length > 0 ? (
            <Stack spacing={2}>
              {Object.entries(groupedBeneficiaries).map(([beneficiaryId, data]) => {
                const { beneficiary, items } = data;
                const isExpanded = expandedBeneficiary === beneficiaryId;
                const totalValue = items.reduce((sum, item) => {
                  const itemValue = item.quantity * (item.inventory?.unit_value || 0);
                  return sum + itemValue;
                }, 0);

                return (
                  <Card 
                    key={beneficiaryId} 
                    elevation={0}
                    sx={{ 
                      border: '1px solid',
                      borderColor: 'divider',
                      transition: 'all 0.2s',
                      '&:hover': { 
                        borderColor: primaryBlue,
                        boxShadow: `0 2px 8px ${alpha(primaryBlue, 0.12)}`,
                      }
                    }}
                  >
                    <CardContent sx={{ p: 2.5, '&:last-child': { pb: isExpanded ? 2.5 : 2.5 } }}>
                      {/* Beneficiary Header */}
                      <Box 
                        display="flex" 
                        alignItems="center" 
                        justifyContent="space-between"
                        sx={{ cursor: 'pointer' }}
                        onClick={() => handleExpandBeneficiary(beneficiaryId)}
                      >
                        <Box display="flex" alignItems="center" gap={2} flex={1}>
                          <Box
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: '50%',
                              bgcolor: alpha(primaryBlue, 0.1),
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <User size={20} color={primaryBlue} />
                          </Box>
                          
                          <Box flex={1}>
                            <Typography variant="body1" fontWeight={600} color={primaryDark}>
                              {beneficiary?.user 
                                ? `${beneficiary.user.fname} ${beneficiary.user.lname}`
                                : 'Unknown Beneficiary'}
                            </Typography>
                            
                            <Box display="flex" alignItems="center" gap={2} mt={0.5}>
                              <Box display="flex" alignItems="center" gap={0.5}>
                                <MapPin size={14} color={neutralGray} />
                                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                  {beneficiary?.barangay || '—'}
                                </Typography>
                              </Box>
                              
                              <Box display="flex" alignItems="center" gap={0.5}>
                                <Award size={14} color={neutralGray} />
                                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                  {beneficiary?.system_generated_rsbsa_number || 
                                   beneficiary?.manual_rsbsa_number || '—'}
                                </Typography>
                              </Box>
                            </Box>
                          </Box>
                        </Box>
                        
                        <Box display="flex" alignItems="center" gap={2}>
                          <Chip 
                            label={`${items.length} items`}
                            size="small"
                            sx={{
                              fontWeight: 600,
                              fontSize: '0.75rem',
                              height: '24px',
                              bgcolor: alpha(accentGreen, 0.1),
                              color: accentGreen,
                            }}
                          />
                          {totalValue > 0 && (
                            <Typography variant="body2" fontWeight={600} color={accentGreen}>
                              {formatCurrency(totalValue)}
                            </Typography>
                          )}
                          <IconButton size="small">
                            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </IconButton>
                        </Box>
                      </Box>

                      {/* Items List */}
                      <Collapse in={isExpanded}>
                        <Box mt={2} pt={2} borderTop="1px solid" borderColor="divider">
                          <Typography variant="subtitle2" fontWeight={600} color={primaryDark} mb={2}>
                            Allocated Items
                          </Typography>
                          
                          {items.length > 0 ? (
                            <TableContainer>
                              <Table size="small">
                                <TableHead>
                                  <TableRow>
                                    <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary' }}>
                                      Item Name
                                    </TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary' }}>
                                      Quantity
                                    </TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary' }}>
                                      Unit Value
                                    </TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 600, fontSize: '0.75rem', color: 'text.secondary' }}>
                                      Total Value
                                    </TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {items.map((item, idx) => (
                                    <TableRow 
                                      key={idx}
                                      sx={{ 
                                        '&:last-child td, &:last-child th': { border: 0 },
                                        '&:hover': { bgcolor: alpha(primaryBlue, 0.02) }
                                      }}
                                    >
                                      <TableCell>
                                        <Typography variant="body2" fontWeight={500}>
                                          {item.inventory?.item_name || 'Unknown Item'}
                                        </Typography>
                                      </TableCell>
                                      <TableCell align="right">
                                        <Typography variant="body2" color="text.secondary">
                                          {item.quantity} {item.inventory?.unit || 'pcs'}
                                        </Typography>
                                      </TableCell>
                                      <TableCell align="right">
                                        <Typography variant="body2" color="text.secondary">
                                          {item.inventory?.unit_value ? formatCurrency(item.inventory.unit_value) : '—'}
                                        </Typography>
                                      </TableCell>
                                      <TableCell align="right">
                                        <Typography variant="body2" fontWeight={600} color={accentGreen}>
                                          {item.inventory?.unit_value ? formatCurrency(item.quantity * item.inventory.unit_value) : '—'}
                                        </Typography>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </TableContainer>
                          ) : (
                            <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                              No items allocated
                            </Typography>
                          )}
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
                bgcolor: 'white',
                border: '2px dashed',
                borderColor: 'divider',
              }}
            >
              <Users size={40} color={neutralGray} style={{ marginBottom: 12, opacity: 0.5 }} />
              <Typography variant="subtitle1" color="text.secondary" gutterBottom fontWeight={600}>
                No Beneficiaries Assigned
              </Typography>
              <Typography variant="body2" color="text.secondary">
                This program doesn't have any beneficiaries assigned yet.
              </Typography>
            </Card>
          )}
        </Box>
      </DialogContent>

      <DialogActions 
        sx={{ 
          p: 3, 
          gap: 1.5,
          bgcolor: 'white',
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        {canApprove && (
          <Button 
            onClick={() => onApproveProgram(program.id)} 
            variant="contained"
            startIcon={<CheckCircle size={18} />}
            sx={{
              bgcolor: accentGreen,
              fontWeight: 600,
              textTransform: 'none',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#059669',
                boxShadow: 'none',
              }
            }}
          >
            Approve Program
          </Button>
        )}
        
        {canCancel && (
          <Button 
            onClick={() => onCancelProgram(program.id)} 
            variant="contained"
            startIcon={<X size={18} />}
            sx={{
              bgcolor: '#ef4444',
              fontWeight: 600,
              textTransform: 'none',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#dc2626',
                boxShadow: 'none',
              }
            }}
          >
            Cancel Program
          </Button>
        )}
        
        {canComplete && (
          <Button 
            onClick={() => onCompleteProgram(program.id)} 
            variant="contained"
            startIcon={<CheckCircle size={18} />}
            sx={{
              bgcolor: primaryBlue,
              fontWeight: 600,
              textTransform: 'none',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#1d4ed8',
                boxShadow: 'none',
              }
            }}
          >
            Complete Program
          </Button>
        )}

        <Button 
          onClick={onClose} 
          variant="outlined"
          sx={{
            fontWeight: 600,
            textTransform: 'none',
            borderColor: 'divider',
            color: 'text.secondary',
            '&:hover': {
              borderColor: primaryDark,
              bgcolor: alpha(primaryDark, 0.04),
            }
          }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ProgramDetailsModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  program: PropTypes.object,
  onApproveProgram: PropTypes.func,
  onCancelProgram: PropTypes.func,  
  onCompleteProgram: PropTypes.func,
  user: PropTypes.object,
};

export default ProgramDetailsModal;