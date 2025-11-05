import PropTypes from 'prop-types';
import { Box, Typography, IconButton, Card } from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CloseIcon from '@mui/icons-material/Close';
import { useState, useEffect } from 'react';

function FileAttachments({ attachments, handleFileSelect, removeAttachment }) {
  const [previews, setPreviews] = useState([]);

  // Create preview URLs for image files
  useEffect(() => {
    const previewObjects = attachments.map((file) => {
      if (file instanceof File && file.type.startsWith('image/')) {
        return {
          file,
          url: URL.createObjectURL(file),
          name: file.name,
          type: file.type,
          size: file.size
        };
      }
      if (file.url) {
        // Already uploaded file with URL
        return {
          file,
          url: file.url,
          name: file.file_name || file.name,
          type: file.file_type || file.type,
          size: file.size || file.file_size
        };
      }
      // Non-image file
      return {
        file,
        url: null,
        name: file.file_name || file.name,
        type: file.file_type || file.type,
        size: file.size || file.file_size
      };
    });

    setPreviews(previewObjects);

    // Cleanup: revoke object URLs when component unmounts or files change
    return () => {
      previewObjects.forEach((preview) => {
        if (preview.url && preview.file instanceof File) {
          URL.revokeObjectURL(preview.url);
        }
      });
    };
  }, [attachments]);

  return (
    <Box sx={{ borderTop: '1px solid', borderColor: 'grey.200', pt: 3 }}>
      {/* Title - Exact match to sample */}
      <Typography variant="body2" fontWeight="600" sx={{ mb: 2, fontSize: '0.875rem', color: '#111827' }}>
        Attachments (Optional)
      </Typography>
      <input
        type="file"
        multiple
        accept="image/*,application/pdf,.pdf,.doc,.docx"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        id="file-upload"
      />
      <label htmlFor="file-upload">
        <Box
          component="span"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.5,
            width: '100%',
            px: 2,
            py: 1.5,
            border: '2px dashed',
            borderColor: '#d1d5db',
            borderRadius: 2,
            cursor: 'pointer',
            transition: 'all 0.2s',
            '&:hover': {
              borderColor: '#2563eb',
              backgroundColor: '#eff6ff'
            }
          }}
        >
          <AttachFileIcon sx={{ fontSize: '1.125rem', color: '#9ca3af' }} />
          <Typography variant="body2" sx={{ fontSize: '0.875rem', color: '#4b5563' }}>
            Click to attach files (images, documents, etc.)
          </Typography>
        </Box>
      </label>
      {previews.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" sx={{ mb: 1.5, fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>
            Attached Files ({previews.length})
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {previews.map((preview, index) => (
              <Card key={index} sx={{ width: 150, p: 1, position: 'relative' }}>
                <Box
                  sx={{
                    width: '100%',
                    height: 100,
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'grey.300',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'grey.50',
                    mb: 1,
                    position: 'relative'
                  }}
                >
                  {preview.url && preview.type?.startsWith('image/') ? (
                    <img
                      src={preview.url}
                      alt={preview.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                      }}
                      onError={(e) => {
                        console.error('Failed to load image:', preview.url);
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography variant="h6" color="primary">
                        {preview.type === 'application/pdf' ? '📄' : '📎'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                        {preview.type === 'application/pdf' ? 'PDF' : 'File'}
                      </Typography>
                    </Box>
                  )}
                  <IconButton
                    size="small"
                    onClick={() => removeAttachment(index)}
                    sx={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      backgroundColor: 'rgba(255, 255, 255, 0.9)',
                      color: '#dc2626',
                      width: 24,
                      height: 24,
                      padding: 0,
                      '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 1)',
                        color: '#b91c1c'
                      }
                    }}
                  >
                    <CloseIcon sx={{ fontSize: '0.875rem' }} />
                  </IconButton>
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontSize: '0.75rem',
                    color: '#374151'
                  }}
                  title={preview.name}
                >
                  {preview.name}
                </Typography>
                {preview.size && (
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', display: 'block' }}>
                    {(preview.size / 1024).toFixed(1)} KB
                  </Typography>
                )}
              </Card>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}

FileAttachments.propTypes = {
  attachments: PropTypes.array.isRequired,
  handleFileSelect: PropTypes.func.isRequired,
  removeAttachment: PropTypes.func.isRequired
};

export default FileAttachments;

