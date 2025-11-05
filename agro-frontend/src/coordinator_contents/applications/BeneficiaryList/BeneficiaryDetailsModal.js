/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  Avatar,
  Paper,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow
} from '@mui/material';
import {
  User,
  MapPin,
  Phone,
  Mail,
  X,
  Printer,
  Sprout,
  FileText,
  Calendar,
  Users,
  IdCard,
  Heart,
  Home
} from 'lucide-react';
import { format } from 'date-fns';
import PrintableRSBSAForm from './PrintableRSBSAForm';

const BeneficiaryDetailsModal = ({ 
  open, 
  onClose, 
  beneficiaryId, 
  beneficiaryData = null,
  onFetchById
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [beneficiary, setBeneficiary] = useState(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  useEffect(() => {
    if (open && beneficiaryId) {
      if (beneficiaryData) {
        setBeneficiary(beneficiaryData);
      } else if (onFetchById) {
        fetchBeneficiaryDetails();
      }
    }
    
    if (!open) {
      setBeneficiary(null);
      setError(null);
    }
  }, [open, beneficiaryId, beneficiaryData]);

  const fetchBeneficiaryDetails = async () => {
    if (!onFetchById) {
      setError('Fetch function not available');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const result = await onFetchById(beneficiaryId);
      
      if (result.success && result.data) {
        setBeneficiary(result.data);
      } else {
        setError(result.message || 'Failed to fetch beneficiary details');
      }
    } catch (err) {
      console.error('Error fetching beneficiary details:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch {
      return 'N/A';
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'approved':
      case 'active':
        return 'success';
      case 'rejected':
      case 'inactive':
        return 'error';
      case 'pending':
        return 'warning';
      default:
        return 'default';
    }
  };

  // Transform beneficiary data to match PrintableRSBSAForm expected structure
  const transformBeneficiaryForPrint = (beneficiaryData) => {
    if (!beneficiaryData) return null;

    return {
      user: {
        fname: beneficiaryData.firstName,
        lname: beneficiaryData.lastName,
        mname: beneficiaryData.middleName,
        extension_name: beneficiaryData.suffixExtension,
        email: beneficiaryData.email,
        phone_number: beneficiaryData.contactNo
      },
      beneficiary_detail: {
        rsbsa_number: beneficiaryData.rsbsaNumber,
        system_generated_rsbsa_number: beneficiaryData.systemGeneratedRsbaNumber,
        sex: beneficiaryData.sex?.toLowerCase(),
        birth_date: beneficiaryData.birthDate,
        place_of_birth: beneficiaryData.placeOfBirth,
        religion: beneficiaryData.religion,
        civil_status: beneficiaryData.civilStatus,
        is_pwd: beneficiaryData.isPwd,
        is_4ps: beneficiaryData.is4ps,
        is_indigenous: beneficiaryData.isIndigenous,
        indigenous_group: beneficiaryData.indigenousGroup,
        has_government_id: beneficiaryData.hasGovernmentId,
        government_id_type: beneficiaryData.governmentIdType,
        government_id_number: beneficiaryData.governmentIdNumber,
        is_household_head: beneficiaryData.isHouseholdHead,
        household_head_name: beneficiaryData.householdHeadName,
        relationship: beneficiaryData.relationship,
        total_household_members: beneficiaryData.totalHouseholdMembers,
        male_household_members: beneficiaryData.maleHouseholdMembers,
        female_household_members: beneficiaryData.femaleHouseholdMembers,
        is_association_member: beneficiaryData.isAssociationMember,
        association_name: beneficiaryData.associationName,
        emergency_contact_name: beneficiaryData.emergencyContactName,
        emergency_contact_number: beneficiaryData.emergencyContactNumber,
        house_no: beneficiaryData.houseNo,
        street: beneficiaryData.street,
        barangay: beneficiaryData.barangay,
        municipality: beneficiaryData.municipality,
        province: beneficiaryData.province,
        region: beneficiaryData.region,
        enrollment_type: beneficiaryData.enrollmentType,
        mothers_maiden_name: beneficiaryData.mothersMaidenName,
        name_of_spouse: beneficiaryData.nameOfSpouse,
        landline_number: beneficiaryData.landlineNumber,
        highest_education: beneficiaryData.highestEducation
      },
      farm_profile: {
        livelihood_category_id: beneficiaryData.livelihoodCategoryId,
        farming_activity: beneficiaryData.farmingActivity,
        other_crops: beneficiaryData.otherCrops,
        livestock_type: beneficiaryData.livestockType,
        poultry_type: beneficiaryData.poultryType,
        kind_of_work: beneficiaryData.kindOfWork,
        work_others: beneficiaryData.workOthers,
        fishing_activity: beneficiaryData.fishingActivity,
        fishing_others: beneficiaryData.fishingOthers,
        youth_involvement: beneficiaryData.youthInvolvement,
        youth_others: beneficiaryData.youthOthers,
        gross_income_farming: beneficiaryData.grossIncomeFarming,
        gross_income_non_farming: beneficiaryData.grossIncomeNonFarming,
        farm_parcels: beneficiaryData.farmParcels || []
      }
    };
  };

  const handlePrint = () => {
    setPrintModalOpen(true);
  };

  const handleClosePrintModal = () => {
    setPrintModalOpen(false);
  };

  const InfoItem = ({ icon: Icon, label, value }) => (
    <Box display="flex" alignItems="center" gap={1.5} mb={1.5}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #2d5f3f 0%, #1e4d3c 100%)',
          color: 'white',
          flexShrink: 0
        }}
      >
        <Icon size={18} />
      </Box>
      <Box flex={1}>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={500} sx={{ fontSize: '0.875rem' }}>
          {value || 'N/A'}
        </Typography>
      </Box>
    </Box>
  );

  const renderPersonalInfo = () => (
    <Card 
      sx={{ 
        mb: 2,
        borderRadius: 2,
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
      }}
    >
      <Box
        sx={{
          background: 'linear-gradient(135deg, #2d5f3f 0%, #1e4d3c 50%, #1a6b7d 100%)',
          p: 2.5,
          color: 'white'
        }}
      >
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar 
            sx={{ 
              width: 64, 
              height: 64, 
              bgcolor: 'rgba(255,255,255,0.2)',
              border: '3px solid rgba(255,255,255,0.3)'
            }}
          >
            <User size={32} />
          </Avatar>
          <Box flex={1}>
            <Typography variant="h5" fontWeight="bold" sx={{ mb: 0.5 }}>
              {beneficiary?.name || 'N/A'}
            </Typography>
            <Box display="flex" gap={1} flexWrap="wrap">
              <Chip 
                icon={<IdCard size={14} style={{ marginLeft: 8 }} />}
                label={`ID: ${beneficiary?.id || 'N/A'}`}
                size="small"
                sx={{ 
                  bgcolor: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  fontWeight: 500,
                  '& .MuiChip-icon': { color: 'white' }
                }}
              />
              {beneficiary?.rsbsaNumber && (
                <Chip 
                  icon={<FileText size={14} style={{ marginLeft: 8 }} />}
                  label={beneficiary.rsbsaNumber}
                  size="small"
                  sx={{ 
                    bgcolor: 'rgba(255,255,255,0.3)',
                    color: 'white',
                    fontWeight: 500,
                    '& .MuiChip-icon': { color: 'white' }
                  }}
                />
              )}
            </Box>
          </Box>
          <Chip 
            label={beneficiary?.status || 'Unknown'} 
            color={getStatusColor(beneficiary?.status)}
            sx={{ 
              fontWeight: 'bold',
              height: 32,
              fontSize: '0.875rem'
            }}
          />
        </Box>
      </Box>

      <CardContent sx={{ p: 2.5 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <InfoItem icon={Mail} label="Email Address" value={beneficiary?.email} />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <InfoItem icon={Phone} label="Contact Number" value={beneficiary?.contactNo} />
          </Grid>

          <Grid item xs={12} md={6}>
            <InfoItem icon={Users} label="Sex" value={beneficiary?.sex} />
          </Grid>

          <Grid item xs={12} md={6}>
            <InfoItem icon={Calendar} label="Birth Date" value={formatDate(beneficiary?.birthDate)} />
          </Grid>

          <Grid item xs={12}>
            <InfoItem 
              icon={MapPin} 
              label="Complete Address" 
              value={[
                beneficiary?.streetPurokBarangay,
                beneficiary?.municipality,
                beneficiary?.province,
                beneficiary?.region
              ].filter(Boolean).join(', ')}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <InfoItem icon={Heart} label="Civil Status" value={beneficiary?.civilStatus} />
          </Grid>

          <Grid item xs={12} md={6}>
            <Box display="flex" gap={1} flexWrap="wrap">
              {beneficiary?.isPwd && (
                <Chip 
                  label="PWD" 
                  size="small" 
                  sx={{ 
                    bgcolor: '#1a6b7d',
                    color: 'white',
                    fontWeight: 500
                  }}
                />
              )}
              {beneficiary?.isHouseholdHead && (
                <Chip 
                  icon={<Home size={14} style={{ marginLeft: 8, color: 'white' }} />}
                  label="Household Head" 
                  size="small" 
                  sx={{ 
                    bgcolor: '#2d5f3f',
                    color: 'white',
                    fontWeight: 500,
                    '& .MuiChip-icon': { color: 'white' }
                  }}
                />
              )}
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );

  const renderCommoditiesInfo = () => {
    if (!beneficiary?.commodities?.length) {
      return (
        <Card sx={{ mb: 2, borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box display="flex" alignItems="center" gap={1.5} mb={2}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #2d5f3f 0%, #1e4d3c 100%)',
                  color: 'white'
                }}
              >
                <Sprout size={20} />
              </Box>
              <Typography variant="h6" fontWeight="bold">
                Commodities
              </Typography>
            </Box>
            <Alert severity="info" sx={{ borderRadius: 1 }}>
              No commodity information available
            </Alert>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card sx={{ mb: 2, borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box display="flex" alignItems="center" gap={1.5} mb={2}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #2d5f3f 0%, #1e4d3c 100%)',
                color: 'white'
              }}
            >
              <Sprout size={20} />
            </Box>
            <Typography variant="h6" fontWeight="bold">
              Commodities
            </Typography>
          </Box>

          <TableContainer 
            component={Paper} 
            variant="outlined"
            sx={{ 
              borderRadius: 1,
              border: '1px solid #e0e0e0'
            }}
          >
            <Table size="small">
              <TableHead>
                <TableRow 
                  sx={{ 
                    background: 'linear-gradient(135deg, #2d5f3f 0%, #1e4d3c 50%, #1a6b7d 100%)',
                  }}
                >
                  <TableCell sx={{ color: 'white', fontWeight: 600 }}>Category</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 600 }}>Commodity Name</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 600 }}>Area (ha)</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 600 }}>Heads</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 600 }}>Farm Type</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {beneficiary.commodities.map((commodity, index) => (
                  <TableRow 
                    key={index} 
                    hover
                    sx={{ 
                      '&:nth-of-type(odd)': { bgcolor: 'rgba(45, 95, 63, 0.03)' }
                    }}
                  >
                    <TableCell>
                      <Chip 
                        label={commodity.category} 
                        size="small" 
                        sx={{
                          bgcolor: '#2d5f3f',
                          color: 'white',
                          fontWeight: 500,
                          fontSize: '0.75rem'
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{commodity.name}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 500 }}>
                      {commodity.parcelArea > 0 ? Number(commodity.parcelArea).toFixed(2) : '-'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 500 }}>
                      {commodity.numberOfHeads > 0 ? Number(commodity.numberOfHeads) : '-'}
                    </TableCell>
                    <TableCell>
                      {commodity.farm_type ? (
                        <Chip 
                          label={commodity.farm_type} 
                          size="small" 
                          variant="outlined"
                          sx={{
                            borderColor: '#1a6b7d',
                            color: '#1a6b7d',
                            fontWeight: 500,
                            fontSize: '0.7rem'
                          }}
                        />
                      ) : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Box 
            sx={{ 
              mt: 2, 
              p: 2.5, 
              background: 'linear-gradient(135deg, rgba(45, 95, 63, 0.08) 0%, rgba(26, 107, 125, 0.08) 100%)',
              borderRadius: 1,
              border: '1px solid rgba(45, 95, 63, 0.2)'
            }}
          >
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  Total Farm Area
                </Typography>
                <Typography 
                  variant="h5" 
                  fontWeight="bold"
                  sx={{
                    background: 'linear-gradient(135deg, #2d5f3f 0%, #1a6b7d 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  {Number(beneficiary.farmArea || 0).toFixed(2)} ha
                </Typography>
              </Grid>
              {beneficiary?.farmTypes?.length > 0 && (
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" color="text.secondary" fontWeight={500}>
                    Farm Types
                  </Typography>
                  <Box display="flex" gap={0.5} mt={0.5} flexWrap="wrap">
                    {beneficiary.farmTypes.map((type, idx) => (
                      <Chip 
                        key={idx} 
                        label={type} 
                        size="small"
                        sx={{
                          bgcolor: '#1a6b7d',
                          color: 'white',
                          fontWeight: 500,
                          fontSize: '0.75rem'
                        }}
                      />
                    ))}
                  </Box>
                </Grid>
              )}
            </Grid>
          </Box>
        </CardContent>
      </Card>
    );
  };

  const renderEnrollmentInfo = () => (
    <Card sx={{ mb: 2, borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box display="flex" alignItems="center" gap={1.5} mb={2}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #2d5f3f 0%, #1e4d3c 100%)',
              color: 'white'
            }}
          >
            <FileText size={20} />
          </Box>
          <Typography variant="h6" fontWeight="bold">
            Enrollment Information
          </Typography>
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <InfoItem 
              icon={FileText} 
              label="System Generated RSBSA" 
              value={beneficiary?.systemGeneratedRsbaNumber}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <InfoItem 
              icon={IdCard} 
              label="Enrollment ID" 
              value={beneficiary?.enrollment_id}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <InfoItem 
              icon={Calendar} 
              label="Created At" 
              value={formatDate(beneficiary?.createdAt)}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <InfoItem 
              icon={Calendar} 
              label="Last Updated" 
              value={formatDate(beneficiary?.updatedAt)}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogContent>
          <Box display="flex" flexDirection="column" justifyContent="center" alignItems="center" minHeight="300px" gap={2}>
            <CircularProgress size={48} sx={{ color: '#2d5f3f' }} />
            <Typography variant="body1" color="text.secondary">
              Loading beneficiary details...
            </Typography>
          </Box>
        </DialogContent>
      </Dialog>
    );
  }

  if (error) {
    return (
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">Error</Typography>
            <IconButton onClick={onClose}>
              <X size={20} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Alert severity="error">{error}</Alert>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={onClose} 
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #2d5f3f 0%, #1a6b7d 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #234a32 0%, #155663 100%)',
              }
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  if (!beneficiary) {
    return (
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogContent>
          <Alert severity="info">
            No beneficiary data available
          </Alert>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      {/* RSBSA Print Modal */}
      <PrintableRSBSAForm 
        open={printModalOpen}
        onClose={handleClosePrintModal}
        interviewData={transformBeneficiaryForPrint(beneficiary)}
      />

      {/* Main Details Modal */}
      <Dialog 
        open={open} 
        onClose={onClose} 
        maxWidth="lg" 
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            maxHeight: '90vh'
          }
        }}
      >
        <DialogTitle
          sx={{
            background: 'linear-gradient(135deg, #2d5f3f 0%, #1e4d3c 50%, #1a6b7d 100%)',
            color: 'white',
            p: 2.5
          }}
        >
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h5" fontWeight="bold">
              Beneficiary Details
            </Typography>
            <Box>
              <Tooltip title="Print RSBSA Form">
                <IconButton onClick={handlePrint} sx={{ color: 'white' }}>
                  <Printer size={20} />
                </IconButton>
              </Tooltip>
              <IconButton onClick={onClose} sx={{ color: 'white' }}>
                <X size={20} />
              </IconButton>
            </Box>
          </Box>
        </DialogTitle>
        
        <DialogContent dividers sx={{ p: 2.5, bgcolor: '#f8f9fa' }}>
          <Box sx={{ maxHeight: '65vh', overflow: 'auto', pr: 1 }}>
            {renderPersonalInfo()}
            {renderCommoditiesInfo()}
            {renderEnrollmentInfo()}
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ px: 3, py: 2, bgcolor: '#f8f9fa' }}>
          <Button 
            onClick={onClose} 
            variant="outlined"
            sx={{
              borderColor: '#2d5f3f',
              color: '#2d5f3f',
              '&:hover': {
                borderColor: '#1e4d3c',
                bgcolor: 'rgba(45, 95, 63, 0.04)'
              }
            }}
          >
            Close
          </Button>
          <Button 
            variant="contained" 
            startIcon={<Printer size={18} />}
            onClick={handlePrint}
            sx={{
              background: 'linear-gradient(135deg, #2d5f3f 0%, #1a6b7d 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #234a32 0%, #155663 100%)',
              }
            }}
          >
            Print RSBSA Form
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BeneficiaryDetailsModal;