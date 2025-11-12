import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stepper,
  Step,
  StepLabel,
  Box,
  Typography,
  Stack
} from '@mui/material';
import { Info, Users, Package, CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import axiosInstance from '../../../api/axiosInstance';
import { useBeneficiaries } from './useBeneficiaries';
import { useInventory } from './useInventory';

// Import step components
import ProgramDetailsStep from './ProgramDetailsStep';
import BeneficiariesStep from './BeneficiariesStep';
import ItemsAllocationStep from './ItemsAllocationStep';
import ReviewStep from './ReviewStep';

const steps = ['Program Details', 'Beneficiaries', 'Items & Allocation', 'Review'];

function CreateProgramWizard({ open, onClose, onCreated }) {
  const [activeStep, setActiveStep] = useState(0);
  const [programInfo, setProgramInfo] = useState({
    title: '',
    description: '',
    start_date: null,
    end_date: null,
    barangay: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Beneficiaries
  const { beneficiaryOptions, beneficiariesLoading, beneficiariesError, fetchBeneficiaries } = useBeneficiaries();
  const [selectedBeneficiaryIds, setSelectedBeneficiaryIds] = useState(new Set());

  // Inventory
  const { 
    inventoryOptions, 
    inventoryLoading, 
    inventoryError,
    batchesByInventory,
    fetchInventoryBatches
  } = useInventory();
  const [selectedItemIds, setSelectedItemIds] = useState(new Set());
  const [batchAllocations, setBatchAllocations] = useState({});
  const [expandedBeneficiary, setExpandedBeneficiary] = useState(null);

  // Fetch beneficiaries on dialog open
  useEffect(() => {
    if (open) {
      fetchBeneficiaries('');
      // Reset state when dialog opens
      setActiveStep(0);
      setError('');
      setSelectedBeneficiaryIds(new Set());
      setSelectedItemIds(new Set());
      setBatchAllocations({});
      setProgramInfo({
        title: '',
        description: '',
        start_date: null,
        end_date: null,
        barangay: ''
      });
    }
  }, [open, fetchBeneficiaries]);

  // Auto-initialize batch allocations
  useEffect(() => {
    const bids = Array.from(selectedBeneficiaryIds);
    const iids = Array.from(selectedItemIds);

    bids.forEach((bid) => {
      iids.forEach((iid) => {
        const inv = inventoryOptions.find((x) => x.id === iid);
        if (inv) {
          ensureBatchesLoaded(inv.id);
        }
        setBatchAllocations((prev) => {
          const existing = prev[bid]?.[iid];
          if (existing && existing.length > 0) return prev;
          const next = { ...prev };
          next[bid] = { ...(next[bid] || {}), [iid]: [{ batchId: '', quantity: '' }] };
          return next;
        });
      });
    });

    // Clean up allocations for unselected items/beneficiaries
    setBatchAllocations((prev) => {
      const next = {};
      bids.forEach((bid) => {
        const perBid = {};
        iids.forEach((iid) => {
          if (prev[bid]?.[iid]) perBid[iid] = prev[bid][iid];
        });
        if (Object.keys(perBid).length) next[bid] = perBid;
      });
      return next;
    });
  }, [selectedBeneficiaryIds, selectedItemIds, inventoryOptions]);

  const toggleBeneficiary = (id) => {
    setSelectedBeneficiaryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleItem = (id) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getTotalQty = (beneficiaryId, itemId) => {
    const rows = batchAllocations?.[beneficiaryId]?.[itemId] || [];
    return rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0);
  };

  const ensureBatchesLoaded = async (inventoryId) => {
    if (batchesByInventory[inventoryId]) return;
    await fetchInventoryBatches(inventoryId);
  };

  const addBatchRow = async (beneficiaryId, itemId) => {
    const inv = inventoryOptions.find((x) => x.id === itemId);
    if (inv) await ensureBatchesLoaded(inv.id);

    setBatchAllocations((prev) => {
      const current = prev[beneficiaryId]?.[itemId] || [];
      const next = { ...prev };
      next[beneficiaryId] = { 
        ...(next[beneficiaryId] || {}), 
        [itemId]: [...current, { batchId: '', quantity: '' }] 
      };
      return next;
    });
  };

  const updateBatchRow = (beneficiaryId, itemId, rowIndex, field, value) => {
    setBatchAllocations((prev) => {
      const rows = (prev[beneficiaryId]?.[itemId] || []).slice();
      const updated = { ...rows[rowIndex], [field]: value };
      rows[rowIndex] = updated;
      return {
        ...prev,
        [beneficiaryId]: { ...(prev[beneficiaryId] || {}), [itemId]: rows }
      };
    });
  };

  const removeBatchRow = (beneficiaryId, itemId, rowIndex) => {
    setBatchAllocations((prev) => {
      const rows = (prev[beneficiaryId]?.[itemId] || []).slice();
      rows.splice(rowIndex, 1);
      return {
        ...prev,
        [beneficiaryId]: { ...(prev[beneficiaryId] || {}), [itemId]: rows }
      };
    });
  };

  const toISO = (dateObj) => {
    if (!dateObj) return '';
    const d = new Date(dateObj);
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
  };

  const formatDate = (dateObj) => {
    if (!dateObj) return '';
    return new Date(dateObj).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleNext = () => {
    setError('');

    // Step 0: Program Details validation
    if (activeStep === 0) {
      if (!programInfo.title.trim()) {
        setError('Program title is required');
        return;
      }
      if (!programInfo.start_date || !programInfo.end_date) {
        setError('Start date and end date are required');
        return;
      }
      if (new Date(programInfo.end_date).getTime() < new Date(programInfo.start_date).getTime()) {
        setError('End date must be on or after start date');
        return;
      }
    }

    // Step 1: Beneficiaries validation
    if (activeStep === 1) {
      if (selectedBeneficiaryIds.size === 0) {
        setError('Select at least one beneficiary');
        return;
      }
    }

    // Step 2: Items & Allocation validation
    if (activeStep === 2) {
      if (selectedItemIds.size === 0) {
        setError('Select at least one item to distribute');
        return;
      }
      const hasValidAllocation = Array.from(selectedBeneficiaryIds).some((bid) =>
        Array.from(selectedItemIds).some((iid) => {
          const rows = batchAllocations?.[bid]?.[iid] || [];
          return rows.some((row) => row.batchId && Number(row.quantity) > 0);
        })
      );
      if (!hasValidAllocation) {
        setError('Add at least one batch allocation with batch and quantity');
        return;
      }
    }

    setActiveStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const handleBack = () => {
    setError('');
    setActiveStep((s) => Math.max(0, s - 1));
  };

  const handleSubmit = async () => {
  setSubmitting(true);
  setError('');
  
  try {
    // ✅ BUILD PAYLOAD WITH BATCH ALLOCATIONS
    const beneficiariesPayload = Array.from(selectedBeneficiaryIds).map((bid) => {
      const items = Array.from(selectedItemIds).map((iid) => {
        const inv = inventoryOptions.find((x) => x.id === iid);
        const batchRows = batchAllocations?.[bid]?.[iid] || [];
        
        // ✅ Filter valid batch allocations
        const validBatches = batchRows
          .filter(row => row.batchId && Number(row.quantity) > 0)
          .map(row => ({
            batch_id: Number(row.batchId),
            quantity: Number(row.quantity)
          }));
        
        // ✅ Skip items with no valid allocations
        if (!inv || validBatches.length === 0) return null;
        
        // ✅ Calculate total quantity from batch allocations
        const totalQty = validBatches.reduce((sum, b) => sum + b.quantity, 0);
        
        return {
          item_name: inv.item_name,
          quantity: Number(totalQty),
          unit: inv.unit || inv.unit_of_measure || '',
          assistance_type: inv.assistance_category || 'aid',
          inventory_id: inv.id,
          unit_value: inv.unit_cost || 0,
          total_value: totalQty * (inv.unit_cost || 0),
          // ✅ INCLUDE BATCH ALLOCATIONS IN PAYLOAD
          batch_allocations: validBatches
        };
      }).filter(Boolean);
      
      return {
        beneficiary_id: bid,
        items
      };
    }).filter((b) => b.items && b.items.length > 0);

    // ✅ Validate we have allocations
    if (beneficiariesPayload.length === 0) {
      setError('No valid allocations found. Please allocate items to beneficiaries.');
      setSubmitting(false);
      return;
    }

    const payload = {
      title: programInfo.title,
      description: programInfo.description || null,
      start_date: toISO(programInfo.start_date),
      end_date: toISO(programInfo.end_date),
      barangay: programInfo.barangay || null,
      beneficiaries: beneficiariesPayload
    };

    console.log('[CreateProgram] Creating program with batch allocations:', payload);
    
    const res = await axiosInstance.post('/api/subsidy-programs', payload);
    const createdProgram = res.data?.program || res.data?.data || res.data;

    console.log('[CreateProgram] Program created successfully:', createdProgram);
    
    onCreated?.(createdProgram);
    onClose?.();
    
  } catch (e) {
    console.error('[CreateProgram] Error:', e);
    
    // ✅ Better error handling
    let errorMessage = 'Failed to create program';
    
    if (e.response?.data?.message) {
      errorMessage = e.response.data.message;
    } else if (e.response?.data?.errors) {
      // Handle Laravel validation errors
      const errors = e.response.data.errors;
      const firstError = Object.values(errors)[0];
      errorMessage = Array.isArray(firstError) ? firstError[0] : firstError;
    } else if (e.message) {
      errorMessage = e.message;
    }
    
    setError(errorMessage);
  } finally {
    setSubmitting(false);
  }
};
  const getStepIcon = (index) => {
    const icons = [
      <Info size={20} key="info" />, 
      <Users size={20} key="users" />, 
      <Package size={20} key="package" />, 
      <CheckCircle size={20} key="check" />
    ];
    return icons[index];
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <ProgramDetailsStep
            programInfo={programInfo}
            setProgramInfo={setProgramInfo}
            error={error}
          />
        );
      case 1:
        return (
          <BeneficiariesStep
            beneficiaryOptions={beneficiaryOptions}
            beneficiariesLoading={beneficiariesLoading}
            beneficiariesError={beneficiariesError}
            selectedBeneficiaryIds={selectedBeneficiaryIds}
            toggleBeneficiary={toggleBeneficiary}
            error={error}
          />
        );
      case 2:
        return (
          <ItemsAllocationStep
            inventoryOptions={inventoryOptions}
            inventoryLoading={inventoryLoading}
            inventoryError={inventoryError}
            selectedItemIds={selectedItemIds}
            toggleItem={toggleItem}
            beneficiaryOptions={beneficiaryOptions}
            selectedBeneficiaryIds={selectedBeneficiaryIds}
            batchAllocations={batchAllocations}
            batchesByInventory={batchesByInventory}
            addBatchRow={addBatchRow}
            updateBatchRow={updateBatchRow}
            removeBatchRow={removeBatchRow}
            getTotalQty={getTotalQty}
            error={error}
            expandedBeneficiary={expandedBeneficiary}
            setExpandedBeneficiary={setExpandedBeneficiary}
          />
        );
      case 3:
        return (
          <ReviewStep
            programInfo={programInfo}
            beneficiaryOptions={beneficiaryOptions}
            selectedBeneficiaryIds={selectedBeneficiaryIds}
            inventoryOptions={inventoryOptions}
            selectedItemIds={selectedItemIds}
            batchAllocations={batchAllocations}
            batchesByInventory={batchesByInventory}
            getTotalQty={getTotalQty}
            formatDate={formatDate}
          />
        );
      default:
        return null;
    }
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
          height: '90vh',
          maxWidth: '1100px'
        }
      }}
    >
      <DialogTitle sx={{ borderBottom: '1px solid', borderColor: 'divider', pb: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h5" fontWeight={700} color="primary">
            Create New Program
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Step {activeStep + 1} of {steps.length}
          </Typography>
        </Stack>
      </DialogTitle>

      <Box sx={{ px: 3, pt: 3, pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label, index) => (
            <Step key={label}>
              <StepLabel
                StepIconComponent={() => (
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: activeStep >= index ? 'primary.main' : 'grey.300',
                      color: 'white',
                      transition: 'all 0.3s'
                    }}
                  >
                    {getStepIcon(index)}
                  </Box>
                )}
              >
                <Typography variant="caption" fontWeight={activeStep === index ? 700 : 400}>
                  {label}
                </Typography>
              </StepLabel>
            </Step>
          ))}
        </Stepper>
      </Box>

      <DialogContent sx={{ p: 0, overflow: 'auto' }}>
        <Box sx={{ minHeight: 400 }}>
          {renderStepContent()}
        </Box>
      </DialogContent>

      <DialogActions sx={{ borderTop: '1px solid', borderColor: 'divider', p: 2.5 }}>
        <Button
          onClick={onClose}
          variant="outlined"
          color="inherit"
          disabled={submitting}
        >
          Cancel
        </Button>
        <Box sx={{ flex: 1 }} />
        {activeStep > 0 && (
          <Button
            onClick={handleBack}
            variant="outlined"
            startIcon={<ArrowLeft size={18} />}
            disabled={submitting}
          >
            Back
          </Button>
        )}
        {activeStep < steps.length - 1 ? (
          <Button
            onClick={handleNext}
            variant="contained"
            endIcon={<ArrowRight size={18} />}
            disabled={submitting}
          >
            Next
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            variant="contained"
            color="success"
            disabled={submitting}
            endIcon={<CheckCircle size={18} />}
          >
            {submitting ? 'Creating...' : 'Create Program'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

CreateProgramWizard.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onCreated: PropTypes.func
};

export default CreateProgramWizard;