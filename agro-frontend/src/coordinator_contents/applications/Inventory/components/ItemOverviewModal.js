/* eslint-disable no-unused-vars */
import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Grid,
  Card,
  Chip,
  Button,
  CircularProgress,
  Divider,
  Tooltip,
  TextField,
  InputAdornment,
  ToggleButtonGroup,
  ToggleButton,
  Collapse,
  Avatar,
  DialogTitle
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PackageIcon from '@mui/icons-material/Inventory';
import LayersIcon from '@mui/icons-material/Layers';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ImageIcon from '@mui/icons-material/Image';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import DownloadIcon from '@mui/icons-material/Download';
import PersonIcon from '@mui/icons-material/Person';
import { useItemOverviewModal } from './useItemOverviewModal';

function ItemOverviewModal({ item, onClose }) {
  const {
    batches,
    loading,
    error,
    totalQuantity,
    totalBatches,
    activeBatches,
    totalValue,
    totalAttachments,
    formatDate,
    getUnitDisplay,
    getDaysUntilExpiry,
    getExpiryStatus,
    handleSelectBatch,
    handleShowImages
  } = useItemOverviewModal(item);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedBatch, setExpandedBatch] = useState(null);
  
  // Image viewer state
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [currentImages, setCurrentImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageZoom, setImageZoom] = useState(1);

  if (!item) return null;

  // Filter and search batches
  const filteredBatches = batches.filter(batch => {
    const matchesSearch = 
      batch.batch_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.source?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.location?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.created_by?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterStatus === 'all') return matchesSearch;
    
    const expiryStatus = getExpiryStatus(batch.expiry_date);
    if (filterStatus === 'active') return matchesSearch && expiryStatus.status === 'active';
    if (filterStatus === 'expiring') return matchesSearch && expiryStatus.status === 'warning';
    if (filterStatus === 'expired') return matchesSearch && expiryStatus.status === 'expired';
    
    return matchesSearch;
  });

  const fixImageUrl = (url) => {
    if (!url) return null;
    if (url.includes('localhost') && !url.includes('192.168.254.101')) {
      return url.replace(/http:\/\/localhost:8000/g, 'http://192.168.254.101:8000');
    }
    if (!url.startsWith('http')) {
      return `http://192.168.254.101:8000/${url.replace(/^\//, '')}`;
    }
    return url;
  };

  // Image viewer functions
  const openImageViewer = (batch, startIndex = 0) => {
    const images = batch.attachments
      .filter(att => att.file_type?.startsWith('image/'))
      .map(att => ({
        url: fixImageUrl(att.url || att.file_path),
        name: att.file_name,
        ...att
      }));
    
    setCurrentImages(images);
    setCurrentImageIndex(startIndex);
    setImageZoom(1);
    setImageViewerOpen(true);
  };

  const closeImageViewer = () => {
    setImageViewerOpen(false);
    setCurrentImages([]);
    setCurrentImageIndex(0);
    setImageZoom(1);
  };

  const handlePreviousImage = () => {
    setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : currentImages.length - 1));
    setImageZoom(1);
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev < currentImages.length - 1 ? prev + 1 : 0));
    setImageZoom(1);
  };

  const handleZoomIn = () => {
    setImageZoom((prev) => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setImageZoom((prev) => Math.max(prev - 0.25, 0.5));
  };

  const handleDownloadImage = () => {
    if (currentImages[currentImageIndex]) {
      const link = document.createElement('a');
      link.href = currentImages[currentImageIndex].url;
      link.download = currentImages[currentImageIndex].name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <>
      <Dialog
        open={!!item}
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
        {/* Header */}
        <Box
          sx={{
            p: 2.5,
            borderBottom: '1px solid',
            borderColor: 'grey.200',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            backgroundColor: '#f9fafb'
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight="bold" sx={{ mb: 0.5 }}>
              {item.item_name}
            </Typography>
            <Box display="flex" gap={1.5} alignItems="center" flexWrap="wrap">
              <Chip label={item.item_code || 'No Code'} size="small" variant="outlined" />
              <Chip label={item.category || 'Uncategorized'} size="small" />
           
            </Box>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>

        <DialogContent sx={{ p: 0, overflowY: 'auto' }}>
          {/* Compact Stats Row */}
          <Box sx={{ p: 2, backgroundColor: '#fafafa', borderBottom: '1px solid #e5e7eb' }}>
            <Grid container spacing={1.5}>
              <Grid item xs={6} sm={3}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: '#eff6ff' }}>
                    <PackageIcon sx={{ fontSize: '1rem', color: '#2563eb' }} />
                  </Avatar>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                      Total Stock
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {totalQuantity.toLocaleString()} {getUnitDisplay(item.unit_of_measure)}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: '#f0fdf4' }}>
                    <LayersIcon sx={{ fontSize: '1rem', color: '#10b981' }} />
                  </Avatar>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                      Batches
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {activeBatches}/{totalBatches}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: '#fffbeb' }}>
                    <AttachMoneyIcon sx={{ fontSize: '1rem', color: '#f59e0b' }} />
                  </Avatar>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                      Total Value
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      ₱{(totalValue / 1000).toFixed(1)}K
                    </Typography>
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: '#f3e8ff' }}>
                    <AttachFileIcon sx={{ fontSize: '1rem', color: '#9333ea' }} />
                  </Avatar>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                      Attachments
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {totalAttachments > 0 ? `${totalAttachments} files` : 'None'}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </Box>

          {/* Search and Filter Bar */}
          <Box sx={{ p: 2, backgroundColor: 'white', borderBottom: '1px solid #e5e7eb' }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Search by batch number, source, location, or user..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    )
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <ToggleButtonGroup
                  value={filterStatus}
                  exclusive
                  onChange={(e, newValue) => newValue && setFilterStatus(newValue)}
                  size="small"
                  fullWidth
                >
                  <ToggleButton value="all">All ({batches.length})</ToggleButton>
                  <ToggleButton value="active">Active</ToggleButton>
                  <ToggleButton value="expiring">Expiring</ToggleButton>
                  <ToggleButton value="expired">Expired</ToggleButton>
                </ToggleButtonGroup>
              </Grid>
            </Grid>
          </Box>

          {/* Batch List */}
          <Box sx={{ p: 2 }}>
            {loading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Box sx={{ p: 2, textAlign: 'center', backgroundColor: '#fee2e2', borderRadius: 1 }}>
                <Typography variant="body2" color="error">{error}</Typography>
              </Box>
            ) : filteredBatches.length === 0 ? (
              <Box sx={{ p: 3, textAlign: 'center', backgroundColor: '#f9fafb', borderRadius: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {searchQuery || filterStatus !== 'all' ? 'No batches match your filters' : 'No batches found'}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {filteredBatches.map((batch) => {
                  const isExpanded = expandedBatch === batch.id;
                  const expiryStatus = getExpiryStatus(batch.expiry_date);
                  const daysUntilExpiry = getDaysUntilExpiry(batch.expiry_date);
                  const batchValue = (parseFloat(batch.current_balance) || 0) * (parseFloat(batch.unit_cost) || 0);
                  const hasAttachments = Array.isArray(batch.attachments) && batch.attachments.length > 0;

                  return (
                    <Card
                      key={batch.id}
                      sx={{
                        border: '1px solid',
                        borderColor: isExpanded ? '#2563eb' : 'grey.200',
                        borderRadius: 1.5,
                        overflow: 'hidden',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {/* Compact Header - Always Visible */}
                      <Box
                        sx={{
                          p: 1.5,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                          '&:hover': { backgroundColor: '#fafafa' }
                        }}
                        onClick={() => setExpandedBatch(isExpanded ? null : batch.id)}
                      >
                        <Box display="flex" alignItems="center" gap={2} flex={1}>
                          {/* Batch Number & Location */}
                          <Box minWidth={180}>
                            <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.875rem' }}>
                              {batch.batch_number}
                            </Typography>
                            <Box display="flex" alignItems="center" gap={0.5} mt={0.25}>
                              <LocationOnIcon sx={{ fontSize: '0.75rem', color: 'text.secondary' }} />
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                                {batch.location?.name || 'No location'}
                              </Typography>
                            </Box>
                          </Box>

                          {/* Balance */}
                          <Box minWidth={100}>
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                              Balance
                            </Typography>
                            <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.875rem' }}>
                              {parseFloat(batch.current_balance || 0).toLocaleString()}
                            </Typography>
                          </Box>

                          {/* Value */}
                          <Box minWidth={100} display={{ xs: 'none', sm: 'block' }}>
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                              Value
                            </Typography>
                            <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.875rem', color: '#f59e0b' }}>
                              ₱{(batchValue / 1000).toFixed(1)}K
                            </Typography>
                          </Box>

                          {/* Expiry Status */}
                          <Box flex={1} display="flex" justifyContent="flex-end" gap={1}>
                            <Chip
                              label={expiryStatus.label}
                              size="small"
                              sx={{
                                backgroundColor: expiryStatus.bgColor,
                                color: expiryStatus.color,
                                fontSize: '0.7rem',
                                height: '22px'
                              }}
                            />
                            {hasAttachments && (
                              <Chip
                                icon={<AttachFileIcon sx={{ fontSize: '0.7rem !important' }} />}
                                label={batch.attachments.length}
                                size="small"
                                sx={{
                                  fontSize: '0.7rem',
                                  height: '22px',
                                  backgroundColor: '#f0f9ff',
                                  color: '#2563eb'
                                }}
                              />
                            )}
                          </Box>
                        </Box>

                        <IconButton size="small" sx={{ ml: 1 }}>
                          {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                        </IconButton>
                      </Box>

                      {/* Expanded Details */}
                      <Collapse in={isExpanded}>
                        <Divider />
                        <Box sx={{ p: 2, backgroundColor: '#fafafa' }}>
                          <Grid container spacing={2}>
                            {/* Detailed Info */}
                            <Grid item xs={12} sm={6} md={3}>
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                  UNIT COST
                                </Typography>
                                <Typography variant="body2" fontWeight="600">
                                  ₱{parseFloat(batch.unit_cost || 0).toFixed(2)}
                                </Typography>
                              </Box>
                            </Grid>

                            <Grid item xs={12} sm={6} md={3}>
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                  DATE RECEIVED
                                </Typography>
                                <Typography variant="body2" fontWeight="500">
                                  {formatDate(batch.date_received)}
                                </Typography>
                              </Box>
                            </Grid>

                            <Grid item xs={12} sm={6} md={3}>
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                  EXPIRY DATE
                                </Typography>
                                <Typography variant="body2" fontWeight="500">
                                  {formatDate(batch.expiry_date)}
                                  {daysUntilExpiry !== null && (
                                    <Typography
                                      component="span"
                                      sx={{
                                        ml: 0.5,
                                        fontSize: '0.7rem',
                                        color: daysUntilExpiry <= 30 ? '#dc2626' : '#6b7280'
                                      }}
                                    >
                                      ({daysUntilExpiry > 0 ? `${daysUntilExpiry}d` : 'Expired'})
                                    </Typography>
                                  )}
                                </Typography>
                              </Box>
                            </Grid>

                            <Grid item xs={12} sm={6} md={3}>
                              <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                  SOURCE
                                </Typography>
                                <Tooltip title={batch.source || 'Not specified'}>
                                  <Typography
                                    variant="body2"
                                    fontWeight="500"
                                    sx={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    {batch.source || '—'}
                                  </Typography>
                                </Tooltip>
                              </Box>
                            </Grid>

                        {/* Transacted By */}
                            {(batch.created_by_name || batch.creator_info || batch.created_by) && (
                              <Grid item xs={12} sm={6} md={3}>
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                    TRANSACTED BY
                                  </Typography>
                                  <Box display="flex" alignItems="center" gap={0.5}>
                                    <PersonIcon sx={{ fontSize: '0.9rem', color: '#6b7280' }} />
                                    <Tooltip title={batch.creator_info?.email || batch.creator_info?.role || ''}>
                                      <Typography
                                        variant="body2"
                                        fontWeight="500"
                                        sx={{
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          whiteSpace: 'nowrap'
                                        }}
                                      >
                                        {batch.created_by_name || batch.creator_info?.name || 'Unknown'}
                                      </Typography>
                                    </Tooltip>
                                    {batch.creator_info?.role && (
                                      <Chip 
                                        label={batch.creator_info.role} 
                                        size="small" 
                                        sx={{ 
                                          height: '18px', 
                                          fontSize: '0.65rem',
                                          backgroundColor: batch.creator_info.role === 'admin' ? '#dbeafe' : '#fef3c7',
                                          color: batch.creator_info.role === 'admin' ? '#1e40af' : '#92400e'
                                        }} 
                                      />
                                    )}
                                  </Box>
                                </Box>
                              </Grid>
                            )}

                            {/* Remarks */}
                            {batch.remarks && (
                              <Grid item xs={12}>
                                <Box
                                  sx={{
                                    p: 1.5,
                                    backgroundColor: 'white',
                                    borderRadius: 1,
                                    border: '1px solid #e5e7eb'
                                  }}
                                >
                                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', display: 'block', mb: 0.5 }}>
                                    REMARKS
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                                    {batch.remarks}
                                  </Typography>
                                </Box>
                              </Grid>
                            )}

                            {/* Attachments Preview */}
                            {hasAttachments && (
                              <Grid item xs={12}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                  <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.875rem' }}>
                                    📎 Attachments ({batch.attachments.length})
                                  </Typography>
                                  <Button
                                    size="small"
                                    endIcon={<ImageIcon />}
                                    onClick={() => openImageViewer(batch)}
                                    sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                                  >
                                    View All
                                  </Button>
                                </Box>
                                <Box display="flex" gap={1} flexWrap="wrap">
                                  {batch.attachments.slice(0, 6).map((attachment, index) => {
                                    const imageUrl = fixImageUrl(attachment.url || attachment.file_path);
                                    const isImage = attachment.file_type?.startsWith('image/');
                                    const imageIndex = batch.attachments
                                      .filter(att => att.file_type?.startsWith('image/'))
                                      .findIndex(att => att.id === attachment.id);

                                    return (
                                      <Box
                                        key={attachment.id || index}
                                        sx={{
                                          width: 80,
                                          height: 80,
                                          borderRadius: 1,
                                          border: '1px solid #e5e7eb',
                                          overflow: 'hidden',
                                          cursor: 'pointer',
                                          position: 'relative',
                                          backgroundColor: 'white',
                                          '&:hover': {
                                            borderColor: '#2563eb',
                                            boxShadow: '0 2px 8px rgba(37, 99, 235, 0.2)'
                                          }
                                        }}
                                        onClick={() => isImage ? openImageViewer(batch, imageIndex) : null}
                                      >
                                        {isImage && imageUrl ? (
                                          <img
                                            src={imageUrl}
                                            alt={attachment.file_name}
                                            style={{
                                              width: '100%',
                                              height: '100%',
                                              objectFit: 'cover'
                                            }}
                                            onError={(e) => {
                                              e.target.style.display = 'none';
                                              e.target.parentElement.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #6b7280; font-size: 24px;">📎</div>';
                                            }}
                                          />
                                        ) : (
                                          <Box display="flex" alignItems="center" justifyContent="center" height="100%" color="#6b7280">
                                            <Typography sx={{ fontSize: '1.5rem' }}>
                                              {attachment.file_type === 'application/pdf' ? '📄' : '📎'}
                                            </Typography>
                                          </Box>
                                        )}
                                        {index === 5 && batch.attachments.length > 6 && (
                                          <Box
                                            sx={{
                                              position: 'absolute',
                                              inset: 0,
                                              backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              color: 'white',
                                              fontWeight: 'bold'
                                            }}
                                          >
                                            +{batch.attachments.length - 6}
                                          </Box>
                                        )}
                                      </Box>
                                    );
                                  })}
                                </Box>
                              </Grid>
                            )}

                            {/* Actions */}
                            <Grid item xs={12}>
                              <Button
                                fullWidth
                                variant="outlined"
                                size="small"
                                startIcon={<WarningAmberIcon />}
                                onClick={() => handleSelectBatch(batch)}
                                sx={{
                                  borderColor: '#fca5a5',
                                  color: '#dc2626',
                                  textTransform: 'none',
                                  fontWeight: 500,
                                  '&:hover': {
                                    borderColor: '#f87171',
                                    backgroundColor: '#fef2f2'
                                  }
                                }}
                              >
                                Report Damage / Expired
                              </Button>
                            </Grid>
                          </Grid>
                        </Box>
                      </Collapse>
                    </Card>
                  );
                })}
              </Box>
            )}
          </Box>
        </DialogContent>
      </Dialog>

      {/* Image Viewer Modal */}
      <Dialog
        open={imageViewerOpen}
        onClose={closeImageViewer}
        maxWidth={false}
        fullScreen
        PaperProps={{
          sx: {
            backgroundColor: 'rgba(0, 0, 0, 0.95)'
          }
        }}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          py: 1.5
        }}>
          <Box display="flex" alignItems="center" gap={2}>
            <Typography variant="h6">
              {currentImages[currentImageIndex]?.name || 'Image Viewer'}
            </Typography>
            <Typography variant="body2" color="grey.400">
              {currentImageIndex + 1} / {currentImages.length}
            </Typography>
          </Box>
          <Box display="flex" gap={1}>
            <Tooltip title="Zoom Out">
              <IconButton onClick={handleZoomOut} sx={{ color: 'white' }}>
                <ZoomOutIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Reset Zoom">
              <Button 
                onClick={() => setImageZoom(1)} 
                size="small"
                sx={{ color: 'white', minWidth: 60 }}
              >
                {Math.round(imageZoom * 100)}%
              </Button>
            </Tooltip>
            <Tooltip title="Zoom In">
              <IconButton onClick={handleZoomIn} sx={{ color: 'white' }}>
                <ZoomInIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download">
              <IconButton onClick={handleDownloadImage} sx={{ color: 'white' }}>
                <DownloadIcon />
              </IconButton>
            </Tooltip>
            <IconButton onClick={closeImageViewer} sx={{ color: 'white' }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent 
          sx={{ 
            p: 0, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Previous Button */}
          {currentImages.length > 1 && (
            <IconButton
              onClick={handlePreviousImage}
              sx={{
                position: 'absolute',
                left: 20,
                top: '50%',
                transform: 'translateY(-50%)',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: 'white',
                zIndex: 10,
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.2)'
                }
              }}
            >
              <NavigateBeforeIcon fontSize="large" />
            </IconButton>
          )}

          {/* Image Display */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
              overflow: 'auto',
              p: 4
            }}
          >
            {currentImages[currentImageIndex] && (
              <img
                src={currentImages[currentImageIndex].url}
                alt={currentImages[currentImageIndex].name}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  transform: `scale(${imageZoom})`,
                  transition: 'transform 0.2s ease',
                  cursor: imageZoom > 1 ? 'move' : 'default'
                }}
                onError={(e) => {
                  e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" fill="%23999" font-size="16"%3EImage not found%3C/text%3E%3C/svg%3E';
                }}
              />
            )}
          </Box>

          {/* Next Button */}
          {currentImages.length > 1 && (
            <IconButton
              onClick={handleNextImage}
              sx={{
                position: 'absolute',
                right: 20,
                top: '50%',
                transform: 'translateY(-50%)',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: 'white',
                zIndex: 10,
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.2)'
                }
              }}
            >
              <NavigateNextIcon fontSize="large" />
            </IconButton>
          )}

          {/* Thumbnail Strip */}
          {currentImages.length > 1 && (
            <Box
              sx={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                p: 2,
                display: 'flex',
                gap: 1,
                overflowX: 'auto',
                justifyContent: 'center',
                '&::-webkit-scrollbar': {
                  height: 8
                },
                '&::-webkit-scrollbar-thumb': {
                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                  borderRadius: 4
                }
              }}
            >
              {currentImages.map((img, index) => (
                <Box
                  key={index}
                  onClick={() => {
                    setCurrentImageIndex(index);
                    setImageZoom(1);
                  }}
                  sx={{
                    width: 80,
                    height: 80,
                    borderRadius: 1,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: index === currentImageIndex ? '3px solid #2563eb' : '2px solid transparent',
                    opacity: index === currentImageIndex ? 1 : 0.6,
                    flexShrink: 0,
                    transition: 'all 0.2s',
                    '&:hover': {
                      opacity: 1,
                      borderColor: '#2563eb'
                    }
                  }}
                >
                  <img
                    src={img.url}
                    alt={img.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

ItemOverviewModal.propTypes = {
  item: PropTypes.object,
  onClose: PropTypes.func.isRequired
};

export default ItemOverviewModal;