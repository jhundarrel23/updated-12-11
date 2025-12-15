/* eslint-disable no-undef */
import React, { useState } from 'react';
import {
  Badge,
  IconButton,
  Popover,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Button,
  Chip,
  Stack,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions
} from '@mui/material';
import {
  Bell,
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Settings,
  UserPlus,
  Trash2,
  X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../contexts/NotificationContext';
import notificationService from '../../services/notificationService';

const NotificationBell = () => {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);
  const [notificationToDelete, setNotificationToDelete] = useState(null);
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification,
    deleteAllRead,
    removeNotification,  // Keep for backward compatibility
    formatTimestamp
  } = useNotifications();

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = async (notification) => {
    // Mark as read
    if (notification.unread) {
      markAsRead(notification.id);
    }

    // Navigate based on notification type or action_url
    const routes = notificationService.getNotificationRoutes();
    const destination = notification.action_url || routes[notification.type];
    
    if (destination) {
      if (destination.startsWith('http')) {
        window.open(destination, '_blank', 'noopener,noreferrer');
      } else {
        navigate(destination);
      }
    }
    
    // Auto-delete action notifications after clicking (they're no longer needed)
    // Note: We use removeNotification (local only) for auto-removal to avoid unnecessary API calls
    // Users can manually delete notifications if they want permanent removal
    const actionTypes = ['program_approval', 'enrollment_approved', 'coordinator_registration', 'beneficiary_assigned'];
    if (actionTypes.includes(notification.type)) {
      setTimeout(() => {
        removeNotification(notification.id);
      }, 3000); // Remove after 3 seconds (local only, not permanent)
    }
    
    handleClose();
  };

  const handleMarkAllAsRead = async () => {
    markAllAsRead();
  };

  const handleDeleteClick = (e, notification) => {
    e.stopPropagation(); // Prevent notification click
    setNotificationToDelete(notification);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (notificationToDelete) {
      await deleteNotification(notificationToDelete.id);
      setDeleteDialogOpen(false);
      setNotificationToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setNotificationToDelete(null);
  };

  const handleDeleteAllReadClick = () => {
    const readCount = notifications.filter(n => !n.unread).length;
    if (readCount > 0) {
      setDeleteAllDialogOpen(true);
    }
  };

  const handleDeleteAllReadConfirm = async () => {
    await deleteAllRead();
    setDeleteAllDialogOpen(false);
  };

  const handleDeleteAllReadCancel = () => {
    setDeleteAllDialogOpen(false);
  };

  const getNotificationIcon = (type) => {
    const style = notificationService.getNotificationStyle(type);
    const iconProps = { size: 20, color: style.color };
    
    switch (style.icon) {
      case 'Calendar':
        return <Calendar {...iconProps} />;
      case 'Users':
        return <Users {...iconProps} />;
      case 'AlertTriangle':
        return <AlertTriangle {...iconProps} />;
      case 'CheckCircle':
        return <CheckCircle {...iconProps} />;
      case 'Settings':
        return <Settings {...iconProps} />;
      case 'UserPlus':
        return <UserPlus {...iconProps} />;
      default:
        return <Bell {...iconProps} />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return '#eba39dff';
      case 'medium':
        return '#ff9800';
      case 'low':
        return '#4caf50';
      default:
        return '#9e9e9e';
    }
  };

  const open = Boolean(anchorEl);

  return (
    <>
      <IconButton
        onClick={handleClick}
        sx={{
          color: '#333333',
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          border: '1px solid rgba(0, 0, 0, 0.1)',
          borderRadius: '8px',
          '&:hover': {
            backgroundColor: 'rgba(0, 0, 0, 0.1)',
            color: '#000000'
          },
          '& svg': {
            color: 'inherit'
          }
        }}
      >
        <Badge 
          badgeContent={unreadCount > 0 ? unreadCount : null} 
          color="error"
          max={99}
        >
          <Bell size={24} />
        </Badge>
      </IconButton>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: {
            width: 400,
            maxHeight: 500,
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
          }
        }}
      >
        <Box sx={{ p: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h6" fontWeight={600}>
              Notifications
            </Typography>
            <Stack direction="row" spacing={1}>
              {notifications.filter(n => !n.unread).length > 0 && (
                <Tooltip title="Delete all read notifications">
                  <IconButton
                    size="small"
                    onClick={handleDeleteAllReadClick}
                    sx={{ 
                      color: 'error.main',
                      '&:hover': { backgroundColor: 'error.light', color: 'error.dark' }
                    }}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </Tooltip>
              )}
              {unreadCount > 0 && (
                <Button size="small" onClick={handleMarkAllAsRead} sx={{ fontSize: '0.75rem' }}>
                  Mark all as read
                </Button>
              )}
            </Stack>
          </Stack>

          <Divider sx={{ mb: 1 }} />

          {notifications.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Bell size={48} color="#ccc" />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                No notifications
              </Typography>
            </Box>
          ) : (
            <List sx={{ p: 0 }}>
              {notifications.map((notification, index) => {
                const notificationStyle = notificationService.getNotificationStyle(notification.type);
                const priorityLabel = notification.priority || notificationStyle.priority || 'medium';

                return (
                <React.Fragment key={notification.id}>
                  <ListItem
                    button
                    onClick={() => handleNotificationClick(notification)}
                    sx={{
                      py: 1.5,
                      px: 2,
                      backgroundColor: notification.unread ? '#f5f5f5' : 'transparent',
                      '&:hover': {
                        backgroundColor: notification.unread ? '#eeeeee' : '#f9f9f9'
                      },
                      cursor: 'pointer'
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      {getNotificationIcon(notification.type)}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Typography variant="body2" fontWeight={notification.unread ? 600 : 400}>
                            {notification.title}
                          </Typography>
                          <Stack direction="row" spacing={0.5} alignItems="center">
                            <Chip
                              label={priorityLabel}
                              size="small"
                              sx={{
                                height: 16,
                                fontSize: '0.65rem',
                                backgroundColor: getPriorityColor(priorityLabel),
                                color: 'white',
                                fontWeight: 600
                              }}
                            />
                            <Tooltip title="Delete notification">
                              <IconButton
                                size="small"
                                onClick={(e) => handleDeleteClick(e, notification)}
                                sx={{
                                  width: 24,
                                  height: 24,
                                  color: 'error.main',
                                  '&:hover': {
                                    backgroundColor: 'error.light',
                                    color: 'error.dark'
                                  }
                                }}
                              >
                                <X size={14} />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </Stack>
                      }
                      secondary={
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            {notification.message}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            {formatTimestamp(notification.timestamp)}
                          </Typography>
                        </Box>
                      }
                    />
                    {notification.unread && (
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: '#2196F3',
                          ml: 1
                        }}
                      />
                    )}
                  </ListItem>
                  {index < notifications.length - 1 && <Divider />}
                </React.Fragment>
              )})}
            </List>
          )}
        </Box>
      </Popover>

      {/* Delete Single Notification Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">
          Delete Notification?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Are you sure you want to delete "{notificationToDelete?.title}"? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained" autoFocus>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete All Read Notifications Dialog */}
      <Dialog
        open={deleteAllDialogOpen}
        onClose={handleDeleteAllReadCancel}
        aria-labelledby="delete-all-dialog-title"
        aria-describedby="delete-all-dialog-description"
      >
        <DialogTitle id="delete-all-dialog-title">
          Delete All Read Notifications?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-all-dialog-description">
            Are you sure you want to delete all {notifications.filter(n => !n.unread).length} read notification(s)? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteAllReadCancel} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleDeleteAllReadConfirm} color="error" variant="contained" autoFocus>
            Delete All
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default NotificationBell;