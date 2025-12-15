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
  const [isPrinting, setIsPrinting] = useState(false);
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

  // Calculate total value from batch allocations
  const totalValue = useMemo(() => {
    let total = 0;
    selectedBeneficiaries.forEach(beneficiary => {
      selectedItems.forEach(item => {
        const batchRows = batchAllocations?.[beneficiary.id]?.[item.id] || [];
        // Calculate value from actual batch allocations
        batchRows.forEach(row => {
          if (row.batchId && Number(row.quantity) > 0) {
            const batch = item?.batches?.find(b => b.id === Number(row.batchId));
            const batchValue = Number(row.quantity) * (batch?.unit_cost || 0);
            total += batchValue;
          }
        });
      });
    });
    return total;
  }, [selectedBeneficiaries, selectedItems, batchAllocations]);

  // Transform data for ProgramApprovalForm
  const programPreview = useMemo(() => {
    const beneficiaries = selectedBeneficiaries.map(beneficiary => {
      const items = selectedItems
        .map(item => {
          const qty = getTotalQty(beneficiary.id, item.id);
          if (qty <= 0) return null;

          // Calculate value from actual batch allocations
          const batchRows = batchAllocations?.[beneficiary.id]?.[item.id] || [];
          let totalValue = 0;
          batchRows.forEach(row => {
            if (row.batchId && Number(row.quantity) > 0) {
              const batch = item?.batches?.find(b => b.id === Number(row.batchId));
              totalValue += Number(row.quantity) * (batch?.unit_cost || 0);
            }
          });

          // Calculate weighted average unit_value
          const unitValue = qty > 0 ? totalValue / qty : 0;

          return {
            id: item.id,
            item_name: item.item_name,
            quantity: qty,
            unit: item.unit || item.unit_of_measure || '',
            unit_value: Number(unitValue.toFixed(2)),
            total_value: Number(totalValue.toFixed(2))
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
  }, [programInfo, selectedBeneficiaries, selectedItems, getTotalQty, batchAllocations]);

  const handlePrint = () => {
    setPrintDialogOpen(true);
  };

  const launchPrintWindow = () => {
    if (!printRef.current) {
      alert('Printable form is still preparing. Please try again in a moment.');
      return;
    }

    const printContent = printRef.current.innerHTML;
    const newWindow = window.open('', '', 'width=900,height=650');

    if (!newWindow) {
      alert('Please allow pop-ups to print or save the report.');
      return;
    }

    setIsPrinting(true);

    newWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Program Approval Form - ${programInfo?.title || 'Program'}</title>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap" rel="stylesheet">
          <style>
            body {
              margin: 0;
              padding: 0;
              font-family: 'Roboto', 'Helvetica', 'Arial', sans-serif;
              background: #fff;
            }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);
    newWindow.document.close();
    newWindow.focus();

    const finalize = () => {
      setIsPrinting(false);
      newWindow.close();
      newWindow.removeEventListener('afterprint', finalize);
    };

    newWindow.addEventListener('afterprint', finalize);
    newWindow.onload = () => {
      newWindow.print();
      setTimeout(finalize, 1000);
    };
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

            // Calculate total value from batch allocations
            let itemTotalValue = 0;
            selectedBeneficiaries.forEach(beneficiary => {
              const batchRows = batchAllocations?.[beneficiary.id]?.[item.id] || [];
              batchRows.forEach(row => {
                if (row.batchId && Number(row.quantity) > 0) {
                  const batch = item?.batches?.find(b => b.id === Number(row.batchId));
                  itemTotalValue += Number(row.quantity) * (batch?.unit_cost || 0);
                }
              });
            });

            const avgUnitValue = totalQty > 0 ? itemTotalValue / totalQty : 0;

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
                      Avg. Unit Value: {formatCurrency(avgUnitValue)}
                    </Typography>
                  </Box>
                  <Stack alignItems="flex-end" spacing={0.5}>
                    <Chip
                      label={`${totalQty} ${item.unit}`}
                      color="primary"
                      sx={{ fontWeight: 700, height: 28 }}
                    />
                    <Typography variant="body2" color="text.secondary" fontWeight={700}>
                      {formatCurrency(itemTotalValue)}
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
            onClick={launchPrintWindow}
            color="primary"
            disabled={isPrinting}
            sx={{ 
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              px: 3
            }}
          >
            {isPrinting ? 'Preparing...' : 'Print / Save as PDF'}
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