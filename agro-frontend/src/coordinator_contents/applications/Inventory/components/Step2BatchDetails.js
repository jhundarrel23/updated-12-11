import PropTypes from 'prop-types';
import { Box, Button, Typography } from '@mui/material';
import ItemInformation from './ItemInformation';
import BatchInformation from './BatchInformation';
import FileAttachments from './FileAttachments';

function Step2BatchDetails({
  formData,
  setFormData,
  selectedExisting,
  attachments,
  handleFileSelect,
  removeAttachment,
  handleSubmit,
  setStep,
  onClose,
  submitting
}) {
  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {!selectedExisting ? (
          <ItemInformation formData={formData} setFormData={setFormData} />
        ) : (
          <Box
            sx={{
              backgroundColor: '#eff6ff',
              border: '1px solid',
              borderColor: '#bfdbfe',
              borderRadius: 2,
              p: 2
            }}
          >
            <Typography variant="body2" fontWeight="500" sx={{ mb: 0, fontSize: '0.875rem', color: '#111827' }}>
              Adding batch to: {selectedExisting.item_name}
            </Typography>
            <Typography variant="caption" sx={{ fontSize: '0.75rem', color: '#4b5563' }}>
              Code: {selectedExisting.item_code || '—'}
            </Typography>
          </Box>
        )}

        <BatchInformation formData={formData} setFormData={setFormData} />
        <FileAttachments
          attachments={attachments}
          handleFileSelect={handleFileSelect}
          removeAttachment={removeAttachment}
        />
      </Box>

      {/* Footer buttons - Exact match to sample */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 3, pt: 3, borderTop: '1px solid', borderColor: 'grey.200' }}>
        <Button
          type="button"
          variant="outlined"
          onClick={() => setStep(1)}
          disabled={submitting}
          sx={{
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 500,
            borderColor: '#d1d5db',
            color: '#374151',
            px: 3,
            '&:hover': {
              borderColor: '#9ca3af',
              backgroundColor: '#f9fafb'
            }
          }}
        >
          Back
        </Button>
        <Button
          type="button"
          variant="outlined"
          onClick={onClose}
          disabled={submitting}
          sx={{
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 500,
            borderColor: '#d1d5db',
            color: '#374151',
            px: 3,
            '&:hover': {
              borderColor: '#9ca3af',
              backgroundColor: '#f9fafb'
            }
          }}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={submitting}
          sx={{
            borderRadius: 2,
            backgroundColor: '#2563eb',
            '&:hover': {
              backgroundColor: '#1d4ed8'
            },
            '&:disabled': {
              backgroundColor: '#9ca3af'
            },
            textTransform: 'none',
            fontWeight: 500,
            px: 3
          }}
        >
          {submitting ? 'Saving...' : (selectedExisting ? 'Add Batch' : 'Add Item & Batch')}
        </Button>
      </Box>
    </Box>
  );
}

Step2BatchDetails.propTypes = {
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  selectedExisting: PropTypes.object,
  attachments: PropTypes.array.isRequired,
  handleFileSelect: PropTypes.func.isRequired,
  removeAttachment: PropTypes.func.isRequired,
  handleSubmit: PropTypes.func.isRequired,
  setStep: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  submitting: PropTypes.bool
};

export default Step2BatchDetails;

