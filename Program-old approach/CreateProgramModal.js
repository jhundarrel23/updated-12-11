import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Grid, TextField, Typography, Box, Chip,
  Stepper, Step, StepLabel, Alert, CircularProgress,
  Card, CardContent, Table, TableBody, TableHead, TableRow, TableCell,
  Stack, Autocomplete, IconButton
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InventoryCardSelector from './InventoryCardSelector';
import { useBeneficiaries } from './useBeneficiaries';
import { useInventory } from './useInventory';
import { useNotifications } from '../../../contexts/NotificationContext';
import axiosInstance from '../../../api/axiosInstance';
import ProgramDocument from './ProgramDocument';
import { printElementContent } from '../../../utils/printUtils';
import { OPOL_BARANGAYS } from './useProgram';

const theme = {
  primary: '#2d5016',
  success: '#2e7d32',
  outline: '#4a7c59',
  background: '#f8fdf9',
  surface: '#ffffff',
};

const steps = [
  { label: 'Program Info' },
  { label: 'Select Beneficiaries' },
  { label: 'Allocate Items' },
  { label: 'Review' }
];

const toInt = (v) => {
  const n = parseInt(String(v), 10);
  return Number.isFinite(n) ? n : null;
};

export default function CreateProgramModal({ isOpen, open, onClose, onSubmit }) {
  // support both props (isOpen used by SAMPLE pattern, open used by current header)
  const visible = typeof open === 'boolean' ? open : !!isOpen;

  const { addNotification } = useNotifications();
  const { beneficiaryOptions, beneficiariesLoading, fetchBeneficiaries } = useBeneficiaries();
  const { inventoryOptions, inventoryLoading, fetchInventoryItems } = useInventory();

  const [activeStep, setActiveStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [successProgram, setSuccessProgram] = useState(null);
  const [showPrint, setShowPrint] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    start_date: null,
    end_date: null,
    barangay: '',
    beneficiaries: [], // array of beneficiary objects from API
    program_items: [], // selected inventory items
    allocations: {},   // key: `${beneficiaryId}:${item.inventory_id}` -> quantity
  });

  useEffect(() => {
    if (visible) {
      fetchBeneficiaries();
      fetchInventoryItems();
      setActiveStep(0);
      setErrors({});
    }
  }, [visible, fetchBeneficiaries, fetchInventoryItems]);

  const selectedBeneficiaryIds = useMemo(
    () => new Set(form.beneficiaries.map(b => Number(b.beneficiary_id ?? b.id))),
    [form.beneficiaries]
  );

  const availableBeneficiaries = useMemo(() => {
    return beneficiaryOptions.filter(opt => !selectedBeneficiaryIds.has(Number(opt.beneficiary_id ?? opt.id)));
  }, [beneficiaryOptions, selectedBeneficiaryIds]);

  const handleAddBeneficiary = (opt) => {
    if (!opt) return;
    const id = toInt(opt.beneficiary_id ?? opt.id);
    if (!id || selectedBeneficiaryIds.has(id)) return;
    setForm(prev => ({ ...prev, beneficiaries: [...prev.beneficiaries, {
      id,
      beneficiary_id: id,
      beneficiary_name: opt.full_name,
      rsbsa_number: opt.rsbsa_number,
      address: opt.address
    }] }));
  };

  const handleRemoveBeneficiary = (id) => {
    setForm(prev => {
      const next = { ...prev };
      next.beneficiaries = prev.beneficiaries.filter(b => Number(b.beneficiary_id) !== Number(id));
      // prune allocations
      const nextAlloc = {};
      Object.entries(prev.allocations).forEach(([k, v]) => {
        const [bid] = k.split(':');
        if (Number(bid) !== Number(id)) nextAlloc[k] = v;
      });
      next.allocations = nextAlloc;
      return next;
    });
  };

  const handleSelectItem = (inventoryItem, batchIds) => {
    if (!inventoryItem) return;
    setForm(prev => {
      const exists = prev.program_items.some(pi => pi.inventory_id === inventoryItem.id);
      const base = {
        id: Date.now(),
        inventory_id: inventoryItem.id,
        item_name: inventoryItem.item_name,
        unit: inventoryItem.unit,
        assistance_type: inventoryItem.assistance_category || 'aid',
        inventory_batch_id: batchIds?.length ? batchIds[0] : null,
        inventory_batch_ids: Array.isArray(batchIds) ? batchIds : []
      };
      return {
        ...prev,
        program_items: exists
          ? prev.program_items.map(pi => pi.inventory_id === inventoryItem.id ? { ...pi, ...base } : pi)
          : [...prev.program_items, base]
      };
    });
  };

  const handleRemoveItem = (inventoryId) => {
    setForm(prev => {
      const next = { ...prev, program_items: prev.program_items.filter(pi => pi.inventory_id !== inventoryId) };
      // prune allocations referencing this item
      const nextAlloc = {};
      Object.entries(prev.allocations).forEach(([k, v]) => {
        const [, itemId] = k.split(':');
        if (Number(itemId) !== Number(inventoryId)) nextAlloc[k] = v;
      });
      next.allocations = nextAlloc;
      return next;
    });
  };

  const setAllocation = (beneficiaryId, inventoryId, quantity) => {
    const key = `${beneficiaryId}:${inventoryId}`;
    setForm(prev => ({ ...prev, allocations: { ...prev.allocations, [key]: quantity } }));
  };

  const validateStep = (stepIndex) => {
    const e = {};
    if (stepIndex === 0) {
      if (!form.title.trim()) e.title = 'Program title is required';
      if (!form.start_date) e.start_date = 'Start date is required';
      if (!form.end_date) e.end_date = 'End date is required';
      if (form.start_date && form.end_date && form.end_date <= form.start_date) e.end_date = 'End date must be after start date';
    }
    if (stepIndex === 1) {
      if (form.beneficiaries.length === 0) e.beneficiaries = 'Select at least one beneficiary';
    }
    if (stepIndex === 2) {
      if (form.program_items.length === 0) e.program_items = 'Select at least one item';
      // require at least one non-empty allocation
      const hasQty = Object.values(form.allocations).some(v => v !== '' && Number(v) > 0);
      if (!hasQty) e.allocations = 'Enter at least one allocation quantity';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildPayload = useCallback(() => {
    const beneficiariesPayload = form.beneficiaries.map(b => {
      const items = form.program_items
        .map(pi => {
          const qty = form.allocations[`${b.beneficiary_id}:${pi.inventory_id}`];
          if (qty === '' || qty === undefined || qty === null) return null;
          const n = Number(qty);
          if (!Number.isFinite(n) || n <= 0) return null;
          return {
            item_name: pi.item_name || 'Unnamed Item',
            quantity: n,
            unit: pi.unit || '',
            assistance_type: pi.assistance_type || 'aid',
            inventory_id: pi.inventory_id || null,
            inventory_batch_id: Array.isArray(pi.inventory_batch_ids) && pi.inventory_batch_ids.length > 0
              ? pi.inventory_batch_ids[0]
              : (pi.inventory_batch_id || null)
          };
        })
        .filter(Boolean);
      return items.length > 0 ? { beneficiary_id: toInt(b.beneficiary_id ?? b.id), items } : null;
    }).filter(Boolean);

    return {
      title: form.title,
      description: form.description,
      barangay: form.barangay || null,
      start_date: form.start_date ? form.start_date.toISOString().split('T')[0] : null,
      end_date: form.end_date ? form.end_date.toISOString().split('T')[0] : null,
      beneficiaries: beneficiariesPayload
    };
  }, [form]);

  const submit = async () => {
    const payload = buildPayload();
    if (!payload.beneficiaries || payload.beneficiaries.length === 0) {
      setErrors({ general: 'Please add at least one beneficiary with items.' });
      return;
    }
    setLoading(true);
    try {
      const response = await axiosInstance.post('/api/subsidy-programs', payload);
      if (response.status === 201) {
        addNotification({
          type: 'program_created',
          title: 'Program Created Successfully',
          message: `"${response.data.program.title}" has been created with ${payload.beneficiaries.length} beneficiaries`,
          priority: 'medium',
          data: {
            program_id: response.data.program.id,
            program_title: response.data.program.title
          }
        });
        setSuccessProgram(response.data.program);
      }
    } catch (error) {
      if (error.response?.data?.errors) {
        const errorMessages = Object.entries(error.response.data.errors)
          .map(([field, messages]) => {
            const arr = Array.isArray(messages) ? messages : [messages];
            return `${field}: ${arr.join(', ')}`;
          })
          .join(' | ');
        setErrors({ general: errorMessages });
      } else {
        setErrors({ general: error.response?.data?.message || error.message || 'Failed to create program.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => { if (validateStep(activeStep)) setActiveStep(s => s + 1); };
  const handleBack = () => { setActiveStep(s => Math.max(0, s - 1)); };

  return (
    <Dialog open={visible} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <AssignmentIcon />
        <Typography variant="h6">Create New Subsidy Program</Typography>
      </DialogTitle>
      <DialogContent sx={{ bgcolor: theme.background }}>
        {successProgram && (
          <Card sx={{ mb: 2, borderRadius: 2, border: `1px solid ${theme.outline}` }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                <Box display="flex" alignItems="center" gap={1.5}>
                  <CheckCircleIcon color="success" />
                  <Typography variant="subtitle1" fontWeight={700}>Program created successfully</Typography>
                </Box>
                <IconButton onClick={() => setShowPrint(true)} color="primary"><PrintIcon /></IconButton>
              </Box>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {successProgram.title} • Status: pending • Beneficiaries: {form.beneficiaries.length}
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <Button variant="contained" startIcon={<PrintIcon />} onClick={() => setShowPrint(true)}>Print Program Document</Button>
                <Button variant="outlined" onClick={() => { onSubmit?.(successProgram); onClose?.(); }}>Close & Continue</Button>
              </Stack>
            </CardContent>
          </Card>
        )}
        {errors.general && (
          <Alert severity="error" sx={{ mb: 2 }}>{errors.general}</Alert>
        )}

        <Stepper activeStep={activeStep} sx={{ my: 2 }}>
          {steps.map((s, i) => (
            <Step key={i}><StepLabel>{s.label}</StepLabel></Step>
          ))}
        </Stepper>

        {activeStep === 0 && (
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Card sx={{ borderRadius: 2, mb: 2 }}>
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField fullWidth required label="Program Title" value={form.title}
                      onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                      error={!!errors.title} helperText={errors.title} />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth multiline rows={3} label="Description" value={form.description}
                      onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} />
                  </Grid>
                  <Grid item xs={12}>
                    <Autocomplete
                      options={OPOL_BARANGAYS}
                      value={form.barangay || null}
                      onChange={(_, v) => setForm(prev => ({ ...prev, barangay: v || '' }))}
                      renderInput={(params) => <TextField {...params} label="Target Barangay" placeholder="Optional" />}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <DatePicker label="Start Date" value={form.start_date}
                      onChange={(d) => setForm(prev => ({ ...prev, start_date: d }))}
                      renderInput={(params) => <TextField {...params} fullWidth required error={!!errors.start_date} helperText={errors.start_date} />} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <DatePicker label="End Date" value={form.end_date}
                      onChange={(d) => setForm(prev => ({ ...prev, end_date: d }))}
                      renderInput={(params) => <TextField {...params} fullWidth required error={!!errors.end_date} helperText={errors.end_date} />} />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </LocalizationProvider>
        )}

        {activeStep === 1 && (
          <Card sx={{ borderRadius: 2, mb: 2 }}>
            <CardContent>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={8}>
                  <Autocomplete
                    options={availableBeneficiaries}
                    getOptionLabel={(o) => `${o.full_name} (${o.rsbsa_number})`}
                    loading={beneficiariesLoading}
                    onChange={(_, v) => handleAddBeneficiary(v)}
                    renderInput={(params) => <TextField {...params} label="Add Beneficiary" placeholder="Search by name or RSBSA..." />}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Chip label={`${form.beneficiaries.length} selected`} />
                </Grid>
                {errors.beneficiaries && (
                  <Grid item xs={12}>
                    <Alert severity="error">{errors.beneficiaries}</Alert>
                  </Grid>
                )}
              </Grid>
              <Box sx={{ mt: 2 }}>
                <Grid container spacing={1}>
                  {form.beneficiaries.map((b) => (
                    <Grid key={b.beneficiary_id} item xs={12} md={6} lg={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Box>
                              <Typography variant="subtitle2" fontWeight={600}>{b.beneficiary_name}</Typography>
                              <Typography variant="caption" color="text.secondary">{b.rsbsa_number}</Typography>
                            </Box>
                            <Button size="small" color="error" onClick={() => handleRemoveBeneficiary(b.beneficiary_id)}>Remove</Button>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </CardContent>
          </Card>
        )}

        {activeStep === 2 && (
          <Stack spacing={2}>
            {errors.program_items && <Alert severity="error">{errors.program_items}</Alert>}
            {errors.allocations && <Alert severity="error">{errors.allocations}</Alert>}

            <InventoryCardSelector
              inventoryOptions={inventoryOptions}
              selectedItems={form.program_items}
              onSelectItem={handleSelectItem}
              onRemoveItem={handleRemoveItem}
              loading={inventoryLoading}
              disabled={loading || inventoryLoading}
            />

            {form.beneficiaries.length > 0 && form.program_items.length > 0 && (
              <Card>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>Enter Allocation Quantities</Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Beneficiary</TableCell>
                        {form.program_items.map((pi) => (
                          <TableCell key={pi.inventory_id} align="center">{pi.item_name}<br /><Typography variant="caption" color="text.secondary">({pi.unit})</Typography></TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {form.beneficiaries.map((b) => (
                        <TableRow key={b.beneficiary_id}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>{b.beneficiary_name}</Typography>
                            <Typography variant="caption" color="text.secondary">{b.rsbsa_number}</Typography>
                          </TableCell>
                          {form.program_items.map((pi) => (
                            <TableCell key={`${b.beneficiary_id}:${pi.inventory_id}`} align="center">
                              <TextField type="number" size="small" value={form.allocations[`${b.beneficiary_id}:${pi.inventory_id}`] ?? ''}
                                onChange={(e) => setAllocation(b.beneficiary_id, pi.inventory_id, e.target.value)} inputProps={{ min: 0, step: 'any' }} sx={{ width: 90 }} />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </Stack>
        )}

        {activeStep === 3 && (
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Review</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined"><CardContent>
                    <Typography variant="subtitle2" fontWeight={600}>Program Information</Typography>
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2"><strong>Title:</strong> {form.title}</Typography>
                      <Typography variant="body2"><strong>Barangay:</strong> {form.barangay || '—'}</Typography>
                      <Typography variant="body2"><strong>Start:</strong> {form.start_date ? form.start_date.toLocaleDateString() : '—'}</Typography>
                      <Typography variant="body2"><strong>End:</strong> {form.end_date ? form.end_date.toLocaleDateString() : '—'}</Typography>
                    </Box>
                  </CardContent></Card>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined"><CardContent>
                    <Typography variant="subtitle2" fontWeight={600}>Summary</Typography>
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2"><strong>Beneficiaries:</strong> {form.beneficiaries.length}</Typography>
                      <Typography variant="body2"><strong>Items:</strong> {form.program_items.length}</Typography>
                      <Typography variant="body2"><strong>Status:</strong> pending</Typography>
                    </Box>
                  </CardContent></Card>
                </Grid>
              </Grid>
              {form.program_items.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>Item Movement Preview</Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Item</TableCell>
                        <TableCell>Unit</TableCell>
                        <TableCell>Selected Batches</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {form.program_items.map(pi => (
                        <TableRow key={pi.inventory_id}>
                          <TableCell>{pi.item_name}</TableCell>
                          <TableCell>{pi.unit}</TableCell>
                          <TableCell>{pi.inventory_batch_ids?.length ? `${pi.inventory_batch_ids.length} batch(es)` : 'All available'}</TableCell>
                          <TableCell>Pending reservation</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              )}
            </CardContent>
          </Card>
        )}
      </DialogContent>
      <DialogActions>
        <Box display="flex" justifyContent="space-between" alignItems="center" width="100%">
          <Button onClick={onClose}>Cancel</Button>
          <Box display="flex" gap={1}>
            <Button onClick={handleBack} disabled={activeStep === 0 || loading}>Back</Button>
            {activeStep < steps.length - 1 ? (
              <Button variant="contained" onClick={handleNext} disabled={loading}>Next</Button>
            ) : (
              <Button variant="contained" color="success" onClick={submit} disabled={loading}
                startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <CheckCircleIcon />}>
                {loading ? 'Creating...' : 'Create Program'}
              </Button>
            )}
          </Box>
        </Box>
      </DialogActions>
      {/* Print Dialog */}
      <Dialog open={showPrint} onClose={() => setShowPrint(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h6">Program Document</Typography>
            <Button startIcon={<PrintIcon />} variant="contained" onClick={() => {
              const el = document.getElementById('program-document');
              printElementContent(`Program Document - ${successProgram?.title}`, el, {
                stylesheets: ['/static/css/professional-print-styles.css']
              });
            }}>Print</Button>
          </Stack>
        </DialogTitle>
        <DialogContent>
          {successProgram && (
            <div id="program-document">
              <ProgramDocument
                program={successProgram}
                beneficiaries={form.beneficiaries}
                formatDate={(dateString) => {
                  if (!dateString) return 'Not specified';
                  const date = new Date(dateString);
                  return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
                }}
                coordinatorName="Program Coordinator"
              />
            </div>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowPrint(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}


