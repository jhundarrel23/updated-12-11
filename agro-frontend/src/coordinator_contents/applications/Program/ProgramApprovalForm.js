/* eslint-disable camelcase */
/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Divider,
  Stack,
  alpha,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer
} from '@mui/material';

const ProgramApprovalForm = ({ program, formatCurrency, formatDate }) => {
  // Nature Theme Colors
  const forestGreen = '#2d5016';
  const leafGreen = '#4a7c59';
  const skyBlue = '#5b9aa0';
  const mintGreen = '#a8d5ba';

  if (!program) return null;

  // Helper functions for beneficiary data
  const getBeneficiaryName = (beneficiary) => {
    if (beneficiary.beneficiary?.user) {
      const { fname, lname } = beneficiary.beneficiary.user;
      if (fname || lname) {
        return `${fname || ''} ${lname || ''}`.trim();
      }
    }
    if (beneficiary.full_name) return beneficiary.full_name;
    if (beneficiary.name) return beneficiary.name;
    
    const firstName = beneficiary.firstName || beneficiary.fname;
    const middleName = beneficiary.middleName || beneficiary.mname;
    const lastName = beneficiary.lastName || beneficiary.lname;
    
    if (firstName || middleName || lastName) {
      return [firstName, middleName, lastName].filter(Boolean).join(' ');
    }
    return 'Unknown Beneficiary';
  };

  const getRSBSANumber = (beneficiary) => {
    if (beneficiary.beneficiary?.rsbsa_number) {
      return beneficiary.beneficiary.rsbsa_number;
    }
    return beneficiary.rsbsa_number || 
           beneficiary.rsbsaNumber || 
           'Not Set';
  };

  const getBeneficiaryAddress = (beneficiary) => {
    if (beneficiary.beneficiary?.barangay) {
      return beneficiary.beneficiary.barangay;
    }
    return beneficiary.address || 
           beneficiary.streetPurokBarangay ||
           beneficiary.barangay ||
           '';
  };

  const getCoordinatorName = (beneficiary) => {
    if (beneficiary.coordinator) {
      const { fname, mname, lname, extension_name } = beneficiary.coordinator;
      return [fname, mname, lname, extension_name].filter(Boolean).join(' ');
    }
    if (beneficiary.coordinator_name) {
      return beneficiary.coordinator_name;
    }
    return null;
  };

  const getCoordinatorSector = (beneficiary) => {
    if (beneficiary.coordinator?.sector?.sector_name) {
      return beneficiary.coordinator.sector.sector_name;
    }
    if (beneficiary.coordinator_sector) {
      return beneficiary.coordinator_sector;
    }
    return null;
  };

  const groupedBeneficiaries = program.beneficiaries?.reduce((acc, beneficiary) => {
    const referenceCode = beneficiary.reference_code || 
                         beneficiary.application_reference_code;
    
    const beneficiaryKey = referenceCode || 
                          beneficiary.beneficiary?.user?.id || 
                          beneficiary.id ||
                          `temp-${Math.random()}`;
    
    if (!acc[beneficiaryKey]) {
      acc[beneficiaryKey] = {
        ...beneficiary,
        items: [],
        reference_code: referenceCode
      };
    }
    
    if (beneficiary.items && beneficiary.items.length > 0) {
      beneficiary.items.forEach(item => {
        const itemExists = acc[beneficiaryKey].items.some(existingItem => 
          existingItem.id === item.id
        );
        
        if (!itemExists) {
          acc[beneficiaryKey].items.push(item);
        }
      });
    }
    
    return acc;
  }, {}) || {};

  const beneficiaries = Object.values(groupedBeneficiaries);

  const coordinators = beneficiaries.reduce((acc, beneficiary) => {
    const name = getCoordinatorName(beneficiary);
    const sector = getCoordinatorSector(beneficiary);
    
    if (name && !acc.some(c => c.name === name)) {
      acc.push({ name, sector });
    }
    return acc;
  }, []);

  return (
    <>
      <style>{`
        @page {
          size: A4;
          margin: 15mm;
        }

        @media print {
          body {
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }

          .print-container {
            width: 100%;
            margin: 0;
            padding: 0;
          }

          .no-print {
            display: none !important;
          }

          .page-break {
            page-break-before: always;
            break-before: page;
          }

          .avoid-break {
            page-break-inside: avoid;
            break-inside: avoid;
          }

          /* Headers and titles */
          h1, h2, h3, h4, h5, h6 {
            page-break-after: avoid;
            break-after: avoid;
            color: #2d5016 !important;
          }

          /* Tables */
          table {
            border-collapse: collapse !important;
            width: 100% !important;
            page-break-inside: auto;
          }

          thead {
            display: table-header-group;
          }

          tr {
            page-break-inside: avoid;
            break-inside: avoid;
          }

          th, td {
            border: 1px solid #333 !important;
            padding: 6px 8px !important;
            font-size: 10pt !important;
            line-height: 1.3 !important;
          }

          th {
            background-color: #e8f5e9 !important;
            font-weight: bold !important;
            color: #2d5016 !important;
          }

          /* Remove Material-UI shadows and elevations */
          .MuiPaper-root {
            box-shadow: none !important;
            border: 1px solid #ddd !important;
          }

          /* Signature boxes */
          .signature-box {
            border: 2px solid #333 !important;
            min-height: 80px !important;
            padding: 12px !important;
            margin-bottom: 12px !important;
          }

          /* Summary cards */
          .summary-card {
            border: 2px solid #333 !important;
            background-color: #f5f5f5 !important;
            padding: 12px !important;
            text-align: center !important;
          }

          /* Hide unnecessary elements */
          button, .MuiButton-root, .MuiIconButton-root {
            display: none !important;
          }

          svg {
            display: none !important;
          }

          /* Typography adjustments */
          body {
            font-family: 'Roboto', 'Helvetica', 'Arial', sans-serif !important;
            font-size: 11pt !important;
            line-height: 1.4 !important;
            color: #000 !important;
          }

          .print-title {
            font-size: 22pt !important;
            font-weight: bold !important;
            text-align: center !important;
            margin-bottom: 8px !important;
          }

          .print-subtitle {
            font-size: 16pt !important;
            font-weight: bold !important;
            text-align: center !important;
            margin-bottom: 4px !important;
          }

          .section-title {
            font-size: 14pt !important;
            font-weight: bold !important;
            margin-top: 16px !important;
            margin-bottom: 8px !important;
            color: #2d5016 !important;
          }
        }

        @media screen {
          .print-container {
            max-width: 210mm;
            margin: 0 auto;
            background: white;
            padding: 20mm;
          }
        }
      `}</style>

      <Box className="print-container">
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 3 }} className="avoid-break">
          <Typography className="print-title" sx={{ color: forestGreen, fontWeight: 800, fontSize: '1.75rem', mb: 1 }}>
            AGRICULTURAL SUBSIDY PROGRAM
          </Typography>
          <Typography className="print-subtitle" sx={{ color: leafGreen, fontWeight: 700, fontSize: '1.5rem', mb: 0.5 }}>
            APPROVAL & RELEASE FORM
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>
            Department of Agriculture - Agricultural Subsidy Management System
          </Typography>
        </Box>

        <Divider sx={{ mb: 3, borderWidth: 1, borderColor: '#333' }} />

        {/* Program Information */}
        <Box sx={{ mb: 3 }} className="avoid-break">
          <Typography className="section-title" sx={{ color: forestGreen, fontWeight: 700, fontSize: '1.25rem', mb: 2 }}>
            Program Details
          </Typography>
          <Grid container spacing={1.5}>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Program Title</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.95rem' }}>{program.title}</Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Status</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ color: forestGreen, fontSize: '0.95rem' }}>
                {program.status?.toUpperCase()}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Target Barangay</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.95rem' }}>
                {program.barangay || 'All Barangays'}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Total Beneficiaries</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.95rem' }}>
                {beneficiaries.length}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Start Date</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.95rem' }}>{formatDate(program.start_date)}</Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>End Date</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.95rem' }}>{formatDate(program.end_date)}</Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Created By</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.95rem' }}>
                {program.creator ? `${program.creator.fname} ${program.creator.lname}` : 'Unknown'}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Approved By</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.95rem' }}>
                {program.approver ? `${program.approver.fname} ${program.approver.lname}` : 'Pending Approval'}
              </Typography>
            </Grid>
          </Grid>
          {program.description && (
            <Box sx={{ mt: 1.5 }}>
              <Typography variant="caption" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Description</Typography>
              <Typography variant="body2" sx={{ fontSize: '0.9rem' }}>{program.description}</Typography>
            </Box>
          )}
        </Box>

        <Divider sx={{ mb: 3, borderWidth: 1, borderColor: '#333' }} />

        {/* Beneficiary List */}
        <Box sx={{ mb: 3 }}>
          <Typography className="section-title" sx={{ color: forestGreen, fontWeight: 700, fontSize: '1.25rem', mb: 2 }}>
            Beneficiary List & Item Distribution
          </Typography>
          
          <TableContainer component={Paper} elevation={0} sx={{ border: '2px solid #333' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: alpha(leafGreen, 0.1) }}>
                  <TableCell sx={{ fontWeight: 700, color: forestGreen, fontSize: '0.85rem' }}>Beneficiary Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: forestGreen, minWidth: 100, fontSize: '0.85rem' }}>RSBSA Number</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: forestGreen, fontSize: '0.85rem' }}>Barangay</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: forestGreen, fontSize: '0.85rem' }}>Item Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: forestGreen, textAlign: 'center', fontSize: '0.85rem' }}>Quantity</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: forestGreen, textAlign: 'right', fontSize: '0.85rem' }}>Unit Value</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: forestGreen, textAlign: 'right', fontSize: '0.85rem' }}>Total Value</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {beneficiaries.map((beneficiary, beneficiaryIndex) => {
                  const items = beneficiary.items || [];
                  return items.map((item, itemIndex) => (
                    <TableRow key={`${beneficiaryIndex}-${itemIndex}`}>
                      <TableCell sx={{ fontWeight: itemIndex === 0 ? 600 : 400, fontSize: '0.85rem' }}>
                        {itemIndex === 0 ? getBeneficiaryName(beneficiary) : ''}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                        {itemIndex === 0 ? getRSBSANumber(beneficiary) : ''}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>
                        {itemIndex === 0 ? getBeneficiaryAddress(beneficiary) : ''}
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.85rem' }}>{item.item_name}</TableCell>
                      <TableCell sx={{ textAlign: 'center', fontWeight: 600, fontSize: '0.85rem' }}>
                        {item.quantity} {item.unit}
                      </TableCell>
                      <TableCell sx={{ textAlign: 'right', fontSize: '0.85rem' }}>
                        {formatCurrency(item.unit_value || 0)}
                      </TableCell>
                      <TableCell sx={{ textAlign: 'right', fontWeight: 600, fontSize: '0.85rem' }}>
                        {formatCurrency(item.total_value || 0)}
                      </TableCell>
                    </TableRow>
                  ));
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <div className="page-break" />

        {/* Summary */}
        <Box sx={{ mb: 3 }} className="avoid-break">
          <Typography className="section-title" sx={{ color: forestGreen, fontWeight: 700, fontSize: '1.25rem', mb: 2 }}>
            Program Summary
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={4}>
              <Paper className="summary-card" sx={{ 
                p: 2, 
                textAlign: 'center',
                border: '2px solid #333',
                bgcolor: alpha(leafGreen, 0.05)
              }}>
                <Typography variant="h4" fontWeight={800} sx={{ color: forestGreen, fontSize: '1.75rem' }}>
                  {beneficiaries.length}
                </Typography>
                <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                  TOTAL BENEFICIARIES
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={4}>
              <Paper className="summary-card" sx={{ 
                p: 2, 
                textAlign: 'center',
                border: '2px solid #333',
                bgcolor: alpha(skyBlue, 0.05)
              }}>
                <Typography variant="h4" fontWeight={800} sx={{ color: skyBlue, fontSize: '1.75rem' }}>
                  {beneficiaries.reduce((sum, b) => sum + (b.items?.length || 0), 0)}
                </Typography>
                <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                  TOTAL ITEMS
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={4}>
              <Paper className="summary-card" sx={{ 
                p: 2, 
                textAlign: 'center',
                border: '2px solid #333',
                bgcolor: alpha(mintGreen, 0.1)
              }}>
                <Typography variant="h5" fontWeight={800} sx={{ color: forestGreen, fontSize: '1.25rem' }}>
                  {formatCurrency(beneficiaries.reduce((sum, b) => 
                    sum + (b.items?.reduce((itemSum, item) => itemSum + (item.total_value || 0), 0) || 0), 0
                  ))}
                </Typography>
                <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                  TOTAL VALUE
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        <Divider sx={{ mb: 3, borderWidth: 1, borderColor: '#333' }} />

        {/* Signature Section */}
        <Box sx={{ mb: 3 }}>
          <Typography className="section-title" sx={{ color: forestGreen, fontWeight: 700, fontSize: '1.25rem', mb: 2 }}>
            Authorization & Signatures
          </Typography>
          
          {/* Coordinators Section */}
          {coordinators.length > 0 && (
            <Box sx={{ mb: 3 }} className="avoid-break">
              <Typography variant="subtitle1" fontWeight={700} sx={{ color: forestGreen, mb: 1.5, fontSize: '1rem' }}>
                Coordinators
              </Typography>
              <Grid container spacing={2}>
                {coordinators.map((coordinator, index) => (
                  <Grid item xs={6} key={index}>
                    <Box className="signature-box" sx={{ 
                      border: '2px solid #333', 
                      p: 2, 
                      borderRadius: 1,
                      minHeight: 80
                    }}>
                      <Typography variant="caption" sx={{ fontSize: '0.75rem', fontWeight: 600 }}>
                        {coordinator.sector || 'Coordinator'}
                      </Typography>
                      <Typography variant="body2" fontWeight={600} sx={{ mb: 2, fontSize: '0.9rem' }}>
                        {coordinator.name}
                      </Typography>
                      <Box sx={{ mt: 3, pt: 1, borderTop: '1px solid #333' }}>
                        <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>
                          Signature & Date: _____________________
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          <Grid container spacing={2} className="avoid-break">
            {/* Approving Officer */}
            <Grid item xs={6}>
              <Box className="signature-box" sx={{ 
                border: '2px solid #333', 
                p: 2, 
                borderRadius: 1,
                minHeight: 80
              }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: skyBlue, mb: 1, fontSize: '1rem' }}>
                  Approving Officer
                </Typography>
                <Typography variant="body2" sx={{ mb: 2, fontSize: '0.9rem' }}>
                  {program.approver ? `${program.approver.fname} ${program.approver.lname}` : 'Pending Assignment'}
                </Typography>
                <Box sx={{ mt: 3, pt: 1, borderTop: '1px solid #333' }}>
                  <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>
                    Signature & Date: _____________________
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Program Creator */}
            <Grid item xs={6}>
              <Box className="signature-box" sx={{ 
                border: '2px solid #333', 
                p: 2, 
                borderRadius: 1,
                minHeight: 80
              }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: forestGreen, mb: 1, fontSize: '1rem' }}>
                  Program Creator
                </Typography>
                <Typography variant="body2" sx={{ mb: 2, fontSize: '0.9rem' }}>
                  {program.creator ? `${program.creator.fname} ${program.creator.lname}` : 'N/A'}
                </Typography>
                <Box sx={{ mt: 3, pt: 1, borderTop: '1px solid #333' }}>
                  <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>
                    Signature & Date: _____________________
                  </Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>
        </Box>

        {/* Footer */}
        <Box sx={{ textAlign: 'center', mt: 4, pt: 2, borderTop: '1px solid #ddd' }} className="avoid-break">
          <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>
            This form serves as official documentation for the agricultural subsidy program.
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, fontSize: '0.85rem' }}>
            Generated on {formatDate(new Date().toISOString())}
          </Typography>
          <Typography variant="caption" sx={{ mt: 1.5, display: 'block', fontSize: '0.75rem' }}>
            Agricultural Subsidy Management System - Department of Agriculture
          </Typography>
        </Box>
      </Box>
    </>
  );
};

ProgramApprovalForm.propTypes = {
  program: PropTypes.object.isRequired,
  formatCurrency: PropTypes.func.isRequired,
  formatDate: PropTypes.func.isRequired
};

export default ProgramApprovalForm;