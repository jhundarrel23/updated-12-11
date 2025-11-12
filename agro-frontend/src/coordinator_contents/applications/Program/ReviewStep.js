/* eslint-disable no-unused-vars */
import { useMemo, useState, useRef } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Typography,
  Paper,
  Stack,
  Grid,
  Chip,
  Alert,
  Divider,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton
} from '@mui/material';
import { 
  Calendar, MapPin, Users, Package, AlertCircle, 
  Printer, X, CheckCircle, FileText 
} from 'lucide-react';
import ProgramApprovalForm from './ProgramApprovalForm';

function ReviewStep({
  programInfo,
  beneficiaryOptions,
  selectedBeneficiaryIds,
  inventoryOptions,
  selectedItemIds,
  batchAllocations,
  getTotalQty,
  formatDate
}) {
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const printRef = useRef(null);

  const selectedBeneficiaries = useMemo(() => {
    return beneficiaryOptions.filter(b => selectedBeneficiaryIds.has(b.id));
  }, [beneficiaryOptions, selectedBeneficiaryIds]);

  const selectedItems = useMemo(() => {
    return inventoryOptions.filter(item => selectedItemIds.has(item.id));
  }, [inventoryOptions, selectedItemIds]);

  // Check for incomplete allocations
  const hasIncompleteAllocations = useMemo(() => {
    return selectedBeneficiaries.some(beneficiary =>
      selectedItems.every(item => getTotalQty(beneficiary.id, item.id) === 0)
    );
  }, [selectedBeneficiaries, selectedItems, getTotalQty]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(value);
  };

  // Calculate total value
  const totalValue = useMemo(() => {
    let total = 0;
    selectedBeneficiaries.forEach(beneficiary => {
      selectedItems.forEach(item => {
        const qty = getTotalQty(beneficiary.id, item.id);
        total += qty * (item.unit_cost || 0);
      });
    });
    return total;
  }, [selectedBeneficiaries, selectedItems, getTotalQty]);

  // Transform data for ProgramApprovalForm
  const programPreview = useMemo(() => {
    const beneficiaries = selectedBeneficiaries.map(beneficiary => {
      const items = selectedItems
        .map(item => {
          const qty = getTotalQty(beneficiary.id, item.id);
          if (qty <= 0) return null;

          return {
            id: item.id,
            item_name: item.item_name,
            quantity: qty,
            unit: item.unit || item.unit_of_measure || '',
            unit_value: item.unit_cost || 0,
            total_value: qty * (item.unit_cost || 0)
          };
        })
        .filter(Boolean);

      return {
        id: beneficiary.id,
        beneficiary_id: beneficiary.id,
        reference_code: beneficiary.reference_code,
        rsbsa_number: beneficiary.rsbsa_number,
        full_name: beneficiary.full_name,
        barangay: beneficiary.barangay,
        beneficiary: {
          user: {
            fname: beneficiary.full_name?.split(' ')[0] || '',
            lname: beneficiary.full_name?.split(' ').slice(1).join(' ') || ''
          },
          rsbsa_number: beneficiary.rsbsa_number,
          barangay: beneficiary.barangay
        },
        items: items
      };
    });

    return {
      title: programInfo.title,
      description: programInfo.description,
      start_date: programInfo.start_date,
      end_date: programInfo.end_date,
      barangay: programInfo.barangay,
      status: 'draft',
      beneficiaries: beneficiaries,
      creator: {
        fname: 'Current',
        lname: 'User'
      }
    };
  }, [programInfo, selectedBeneficiaries, selectedItems, getTotalQty]);

  const handlePrint = () => {
    setPrintDialogOpen(true);
  };

  const handlePrintNow = () => {
    // Use browser's print dialog
    window.print();
  };

  const handleDownloadPDF = () => {
    // Trigger print which allows "Save as PDF"
    window.print();
  };

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto', py: 3, px: 2 }}>
      {hasIncompleteAllocations && (
        <Alert 
          severity="warning" 
          icon={<AlertCircle size={20} />} 
          sx={{ mb: 3, borderRadius: 2 }}
        >
          Some beneficiaries have no item allocations. They will be included in the program but won't receive any items.
        </Alert>
      )}

      {/* Modern Header */}
      <Box sx={{ mb: 4 }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
          <Box sx={{ 
            p: 1.5, 
            borderRadius: 2, 
            bgcolor: 'success.lighter',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <CheckCircle size={24} color="#2e7d32" />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 0.5 }}>
              Review Program Details
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Verify all information before creating the program
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<Printer size={18} />}
            onClick={handlePrint}
            color="primary"
            size="large"
            sx={{ 
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              px: 3
            }}
          >
            Preview & Print
          </Button>
        </Stack>
      </Box>

      {/* Program Information */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          mb: 3, 
          border: '2px solid',
          borderColor: 'divider',
          borderRadius: 3,
          bgcolor: 'background.paper'
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
          <FileText size={20} color="#1976d2" />
          <Typography variant="h6" fontWeight={700}>
            Program Information
          </Typography>
        </Stack>

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Program Title
            </Typography>
            <Typography variant="h6" fontWeight={700} sx={{ mt: 0.5 }}>
              {programInfo.title}
            </Typography>
          </Grid>

          {programInfo.description && (
            <Grid item xs={12}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Description
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {programInfo.description}
              </Typography>
            </Grid>
          )}

          <Grid item xs={12}>
            <Divider />
          </Grid>

          <Grid item xs={12} sm={6}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box sx={{
                p: 1,
                borderRadius: 1.5,
                bgcolor: 'primary.lighter',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <MapPin size={18} color="#1976d2" />
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  Target Barangay
                </Typography>
                <Typography variant="body1" fontWeight={700}>
                  {programInfo.barangay || 'All Barangays'}
                </Typography>
              </Box>
            </Stack>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box sx={{
                p: 1,
                borderRadius: 1.5,
                bgcolor: 'info.lighter',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Calendar size={18} color="#0288d1" />
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  Program Duration
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {formatDate(programInfo.start_date)} - {formatDate(programInfo.end_date)}
                </Typography>
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Beneficiary Summary */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          mb: 3, 
          border: '2px solid',
          borderColor: 'divider',
          borderRadius: 3,
          bgcolor: 'background.paper'
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Users size={20} color="#2e7d32" />
            <Typography variant="h6" fontWeight={700}>
              Beneficiaries
            </Typography>
          </Stack>
          <Chip
            label={`${selectedBeneficiaries.length} Total`}
            color="success"
            sx={{ fontWeight: 600, height: 32 }}
          />
        </Stack>

        <TableContainer sx={{ 
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden'
        }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.50' }}>
                <TableCell sx={{ fontWeight: 700, py: 1.5 }}>#</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Reference Code</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>RSBSA Number</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Barangay</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {selectedBeneficiaries.map((beneficiary, index) => (
                <TableRow 
                  key={beneficiary.id}
                  sx={{ 
                    '&:hover': { bgcolor: 'action.hover' },
                    '&:last-child td': { border: 0 }
                  }}
                >
                  <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{beneficiary.full_name}</TableCell>
                  <TableCell>
                    <Chip
                      label={beneficiary.reference_code || 'N/A'}
                      size="small"
                      variant="outlined"
                      sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={beneficiary.rsbsa_number || 'Not Set'}
                      size="small"
                      color={beneficiary.rsbsa_number ? 'success' : 'default'}
                      variant="outlined"
                      sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                    />
                  </TableCell>
                  <TableCell>{beneficiary.barangay || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Items Summary */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          mb: 3, 
          border: '2px solid',
          borderColor: 'divider',
          borderRadius: 3,
          bgcolor: 'background.paper'
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2.5 }}>
          <Package size={20} color="#ed6c02" />
          <Typography variant="h6" fontWeight={700}>
            Items to Distribute
          </Typography>
        </Stack>

        <Stack spacing={2.5}>
          {selectedItems.map(item => {
            const totalQty = selectedBeneficiaries.reduce((sum, beneficiary) => {
              return sum + getTotalQty(beneficiary.id, item.id);
            }, 0);

            if (totalQty === 0) return null;

            return (
              <Paper
                key={item.id}
                elevation={0}
                sx={{
                  p: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  bgcolor: 'background.default'
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.5 }}>
                      {item.item_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Unit Value: {formatCurrency(item.unit_cost || 0)}
                    </Typography>
                  </Box>
                  <Stack alignItems="flex-end" spacing={0.5}>
                    <Chip
                      label={`${totalQty} ${item.unit}`}
                      color="primary"
                      sx={{ fontWeight: 700, height: 28 }}
                    />
                    <Typography variant="body2" color="text.secondary" fontWeight={700}>
                      {formatCurrency(totalQty * (item.unit_cost || 0))}
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>
            );
          })}
        </Stack>

        <Divider sx={{ my: 3 }} />

        {/* Total Value */}
        <Paper
          elevation={0}
          sx={{ 
            p: 3, 
            bgcolor: 'success.lighter',
            borderRadius: 2,
            border: '2px solid',
            borderColor: 'success.main'
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" fontWeight={700} color="success.dark">
              Total Program Value
            </Typography>
            <Typography variant="h5" fontWeight={800} color="success.dark">
              {formatCurrency(totalValue)}
            </Typography>
          </Stack>
        </Paper>
      </Paper>

      {/* Final Note */}
      <Paper
        elevation={0}
        sx={{ 
          p: 2.5, 
          bgcolor: 'info.lighter', 
          borderRadius: 3,
          border: '2px solid',
          borderColor: 'info.main'
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <Box sx={{ color: 'info.main', mt: 0.25 }}>
            <AlertCircle size={20} />
          </Box>
          <Box>
            <Typography variant="body2" color="info.dark" fontWeight={700} sx={{ mb: 0.5 }}>
              Ready to Submit?
            </Typography>
            <Typography variant="body2" color="info.dark" fontWeight={500}>
              Review all details carefully before submitting. Click "Preview & Print" to see the full approval form and save as PDF.
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Print Dialog */}
      <Dialog
        open={printDialogOpen}
        onClose={() => setPrintDialogOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: { 
            height: '95vh',
            borderRadius: 3
          }
        }}
      >
        <DialogTitle sx={{ borderBottom: '2px solid', borderColor: 'divider', py: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Printer size={24} color="#1976d2" />
              <Typography variant="h6" fontWeight={700}>
                Program Approval Form - Print Preview
              </Typography>
            </Stack>
            <IconButton 
              onClick={() => setPrintDialogOpen(false)} 
              size="small"
              sx={{ 
                '&:hover': { bgcolor: 'action.hover' }
              }}
            >
              <X size={20} />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent sx={{ p: 0, overflow: 'auto' }} className="no-print">
          <Box ref={printRef}>
            <ProgramApprovalForm
              program={programPreview}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ borderTop: '2px solid', borderColor: 'divider', p: 2.5, gap: 1.5 }} className="no-print">
          <Button 
            onClick={() => setPrintDialogOpen(false)} 
            color="inherit"
            variant="outlined"
            sx={{ 
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            Close
          </Button>
          <Button
            variant="contained"
            startIcon={<Printer size={18} />}
            onClick={handlePrintNow}
            color="primary"
            sx={{ 
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              px: 3
            }}
          >
            Print / Save as PDF
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

ReviewStep.propTypes = {
  programInfo: PropTypes.object.isRequired,
  beneficiaryOptions: PropTypes.array.isRequired,
  selectedBeneficiaryIds: PropTypes.instanceOf(Set).isRequired,
  inventoryOptions: PropTypes.array.isRequired,
  selectedItemIds: PropTypes.instanceOf(Set).isRequired,
  batchAllocations: PropTypes.object.isRequired,
  getTotalQty: PropTypes.func.isRequired,
  formatDate: PropTypes.func.isRequired
};

export default ReviewStep;