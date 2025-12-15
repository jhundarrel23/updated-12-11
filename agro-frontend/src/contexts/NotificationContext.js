/* eslint-disable no-unused-vars */
/**
 * NotificationContext - Manages notification state and operations
 * 
 * Best Practices for Handling Too Many Notifications:
 * 
 * 1. **Backend Limits**: Backend already limits to 50 most recent notifications (last 30 days)
 * 2. **Delete Individual**: Use deleteNotification(id) to permanently remove a notification
 * 3. **Delete All Read**: Use deleteAllRead() to clean up all read notifications
 * 4. **Auto-Cleanup**: Use deleteOldRead(days) to remove old read notifications (default 30 days)
 * 5. **Pagination**: Consider implementing "Load More" if needed (currently shows last 50)
 * 
 * Available Methods:
 * - deleteNotification(id) - Delete a specific notification
 * - deleteAllRead() - Delete all read notifications
 * - deleteOldRead(days) - Delete read notifications older than X days
 * - markAsRead(id) - Mark notification as read
 * - markAllAsRead() - Mark all as read
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import axiosInstance from '../api/axiosInstance';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within  a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children, userRole: propUserRole = null }) => {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  
  // Get user role from user object first, then fallback to prop
  const userRole = user?.role || propUserRole || 'coordinator';

  // ✅ Fetch unread count separately (lighter request, can be called more frequently)
  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated || !user || userRole === 'beneficiary') {
      return;
    }

    try {
      // Use generic unread-count endpoint (auto-detects role server-side)
      const endpoint = '/api/notifications/unread-count';
      const response = await axiosInstance.get(endpoint);
      
      if (response.data.success && response.data.unread_count !== undefined) {
        setUnreadCount(response.data.unread_count);
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
      // Fallback: calculate from local notifications if API fails
      const storedNotifications = localStorage.getItem(`notifications_${userRole}`);
      if (storedNotifications) {
        try {
          const notifications = JSON.parse(storedNotifications);
          setUnreadCount(notifications.filter(n => n.unread).length);
        } catch (e) {
          // Keep existing count on error
        }
      }
    }
  }, [isAuthenticated, user, userRole]);

  // Fetch notifications based on user type
  const fetchNotifications = useCallback(async () => {
    // Don't fetch if user is not authenticated
    if (!isAuthenticated || !user) return;

    // Beneficiary notifications not yet supported (avoid 404 spam)
    if (userRole === 'beneficiary') {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setLoading(true);
    try {
      // Try to fetch from API first
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // Use generic notifications endpoint (auto-detects role server-side)
      const endpoint = '/api/notifications';

      // Use axiosInstance from api/axiosInstance instead of hardcoded localhost
      const response = await axiosInstance.get(endpoint);
      const data = response.data;

      // ✅ Use API-provided unread status and unread_count (API is source of truth)
      const apiNotifications = (data.data || data || []).map(notification => ({
        ...notification,
        timestamp: new Date(notification.timestamp || notification.created_at || Date.now()),
        unread: notification.unread !== undefined ? notification.unread : true,
        priority: notification.priority || 'medium'
      }));
      
      // ✅ Get unread count from API response if available
      const apiUnreadCount = data.unread_count !== undefined ? data.unread_count : 
                            apiNotifications.filter(n => n.unread).length;
      
      // Use API notifications directly (backend is source of truth for read state)
      const normalized = apiNotifications
        .map(item => ({
          ...item,
          priority: item.priority || 'medium'
        }))
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      // ✅ Set notifications and unread count from API
      setNotifications(normalized);
      setUnreadCount(apiUnreadCount);
    } catch (error) {
      console.error('Error fetching notifications from API:', error);
      // On error, just clear notifications (API is source of truth)
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, userRole]);

  // Mark notification as read
  const markAsRead = async (notificationId) => {
    // Optimistic UI update (in memory only)
    setNotifications(prev => {
      const updated = prev.map(n => 
        n.id === notificationId ? { ...n, unread: false, read_at: n.read_at || new Date().toISOString() } : n
      );
      const newUnreadCount = updated.filter(n => n.unread).length;
      setUnreadCount(newUnreadCount);
      return updated;
    });

    // Sync with backend; if it fails, re-fetch to realign
    try {
      await axiosInstance.post(`/api/notifications/${notificationId}/mark-as-read`);
      // ✅ Refresh unread count after marking as read
      fetchUnreadCount();
    } catch (error) {
      console.error('Error marking notification as read:', error);
      // Re-fetch notifications to sync state with backend
      fetchNotifications();
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    // Optimistic UI update (in memory only)
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, unread: false, read_at: n.read_at || new Date().toISOString() }));
      setUnreadCount(0);
      return updated;
    });

    // Sync with backend; if it fails, re-fetch to realign
    try {
      await axiosInstance.post('/api/notifications/mark-all-as-read');
      // ✅ Refresh unread count after marking all as read
      fetchUnreadCount();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      // Re-fetch notifications to sync state with backend
      fetchNotifications();
    }
  };

  // Add new notification (in memory only, for optimistic UI)
  const addNotification = (notification) => {
    const newNotification = {
      id: notification.id || Date.now(),
      timestamp: new Date(),
      unread: true,
      priority: 'medium',
      ...notification
    };
    
    setNotifications(prev => {
      // Check for duplicate notifications using ID first, then type and message
      const isDuplicate = prev.some(existing => 
        existing.id === newNotification.id ||
        (existing.type === newNotification.type && 
        existing.message === newNotification.message &&
        (Date.now() - existing.timestamp.getTime()) < 300000) // Within last 5 minutes
      );
      
      if (isDuplicate) return prev;
      
      const updated = [newNotification, ...prev];
      setUnreadCount(updated.filter(n => n.unread).length);
      
      return updated;
    });
  };

  // Remove notification (in memory only, for optimistic UI)
  const removeNotification = (notificationId) => {
    setNotifications(prev => {
      const notification = prev.find(n => n.id === notificationId);
      if (notification && notification.unread) {
        setUnreadCount(prevCount => Math.max(0, prevCount - 1));
      }
      
      return prev.filter(n => n.id !== notificationId);
    });
  };

  // Delete notification from backend
  const deleteNotification = async (notificationId) => {
    // Optimistic UI update
    const notification = notifications.find(n => n.id === notificationId);
    if (notification && notification.unread) {
      setUnreadCount(prevCount => Math.max(0, prevCount - 1));
    }
    
    setNotifications(prev => prev.filter(n => n.id !== notificationId));

    // Sync with backend
    try {
      await axiosInstance.delete(`/api/notifications/${notificationId}`);
      // Refresh unread count after deletion
      fetchUnreadCount();
    } catch (error) {
      console.error('Error deleting notification:', error);
      // Re-fetch notifications to sync state with backend
      fetchNotifications();
    }
  };

  // Delete all read notifications
  const deleteAllRead = async () => {
    const readNotifications = notifications.filter(n => !n.unread);
    
    // Optimistic UI update
    setNotifications(prev => prev.filter(n => n.unread));

    // Sync with backend
    try {
      await axiosInstance.delete('/api/notifications/read/all');
      // Refresh notifications to get updated list
      fetchNotifications();
      fetchUnreadCount();
    } catch (error) {
      console.error('Error deleting all read notifications:', error);
      // Re-fetch notifications to sync state with backend
      fetchNotifications();
    }
  };

  // Delete old read notifications (older than specified days, default 30)
  const deleteOldRead = async (daysOld = 30) => {
    try {
      await axiosInstance.delete(`/api/notifications/read/old?days=${daysOld}`);
      // Refresh notifications to get updated list
      fetchNotifications();
      fetchUnreadCount();
    } catch (error) {
      console.error('Error deleting old read notifications:', error);
      // Re-fetch notifications to sync state with backend
      fetchNotifications();
    }
  };

  // Format timestamp
  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  // Auto-refresh notifications
  useEffect(() => {
    // Don't set up notification fetching if user is not authenticated
    if (!isAuthenticated || !user || userRole === 'beneficiary') {
      setNotifications([]);
      setUnreadCount(0);
      return () => {}; // Return empty cleanup function
    }

    // Always fetch from API on mount (backend is source of truth)
    fetchNotifications();
    
    // ✅ Fetch unread count immediately on mount
    fetchUnreadCount();
    
    // Only auto-refresh if the page is visible and user is active
    const handleVisibilityChange = () => {
      if (!document.hidden && isAuthenticated && user) fetchNotifications();
    };
    
    // ✅ Set up intervals:
    // - Fetch full notifications every 30 seconds
    // - Fetch unread count every 10 seconds (lighter, more frequent)
    const notificationsInterval = setInterval(() => {
      if (!document.hidden && isAuthenticated && user) fetchNotifications();
    }, 30000); // 30 seconds for full notifications
    
    const unreadCountInterval = setInterval(() => {
      if (!document.hidden && isAuthenticated && user) fetchUnreadCount();
    }, 10000); // 10 seconds for unread count (lighter request)
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      clearInterval(notificationsInterval);
      clearInterval(unreadCountInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [userRole, isAuthenticated, user, fetchNotifications, fetchUnreadCount]);

  // Clear notifications when user logs out
  useEffect(() => {
    if (!isAuthenticated || !user || userRole === 'beneficiary') {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, user]);

  // Clear all notifications (for testing/debugging) - clears in-memory state only
  const clearAllNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
    // Re-fetch from API to get actual state
    fetchNotifications();
  };

  const value = {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    addNotification,
    removeNotification,
    deleteNotification,
    deleteAllRead,
    deleteOldRead,
    formatTimestamp,
    fetchNotifications,
    fetchUnreadCount, // ✅ Expose for manual refresh if needed
    clearAllNotifications
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};