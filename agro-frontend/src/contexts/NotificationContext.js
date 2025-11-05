import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import axiosInstance from '../api/axiosInstance';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children, userRole = 'coordinator' }) => {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Fetch notifications based on user type
  const fetchNotifications = async () => {
    // Don't fetch if user is not authenticated
    if (!isAuthenticated || !user) {
      console.log('User not authenticated, skipping notification fetch');
      return;
    }

    setLoading(true);
    try {
      // Try to fetch from API first
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // Use axiosInstance from api/axiosInstance instead of hardcoded localhost
      const response = await axiosInstance.get('/api/notifications');
      const data = response.data;

      const isUnreadFromApi = (n) => {
        // Normalize unread state from various possible API fields
        // Prefer explicit flags if present, otherwise use read_at null semantics
        if (typeof n.unread === 'boolean') return n.unread;
        if (typeof n.read === 'boolean') return !n.read;
        if ('is_read' in n) return !n.is_read;
        if ('read_at' in n) return n.read_at === null || n.read_at === undefined;
        return true; // default to unread when unknown
      };

      const apiNotifications = (data.data || data || []).map(notification => ({
        ...notification,
        timestamp: new Date(notification.timestamp || notification.created_at || Date.now()),
        unread: isUnreadFromApi(notification)
      }));
      
      // Merge with existing notifications, preserving read status
      setNotifications(prev => {
        const merged = [...prev];
        
        apiNotifications.forEach(apiNotif => {
          const existingIndex = merged.findIndex(n => n.id === apiNotif.id);
          
          if (existingIndex === -1) {
            // New notification - use API-provided unread state
            merged.unshift(apiNotif);
          } else {
            // Existing notification - preserve its read status
            const existing = merged[existingIndex];
            merged[existingIndex] = {
              ...apiNotif,
              // Keep existing unread state if defined, else use API-derived unread
              unread: (typeof existing.unread === 'boolean') ? existing.unread : apiNotif.unread
            };
          }
        });
        
        // Sort by timestamp (newest first)
        merged.sort((a, b) => b.timestamp - a.timestamp);
        
        setUnreadCount(merged.filter(n => n.unread).length);
        
        // Save merged notifications
        localStorage.setItem(`notifications_${userRole}`, JSON.stringify(merged));
        sessionStorage.setItem(`notifications_${userRole}`, JSON.stringify(merged));
        localStorage.setItem(`notifications_${userRole}_timestamp`, Date.now().toString());
        
        return merged;
      });
    } catch (error) {
      console.error('Error fetching notifications from API:', error);
      
      // Enhanced fallback: try sessionStorage first, then localStorage
      try {
        let storedNotifications = sessionStorage.getItem(`notifications_${userRole}`);
        
        // If sessionStorage is empty, try localStorage
        if (!storedNotifications) {
          storedNotifications = localStorage.getItem(`notifications_${userRole}`);
        }
        
        if (storedNotifications) {
          const notifications = JSON.parse(storedNotifications).map(notification => ({
            ...notification,
            timestamp: new Date(notification.timestamp)
          }));
          // Loaded from storage fallback
          setNotifications(notifications);
          setUnreadCount(notifications.filter(n => n.unread).length);
        } else {
          // No notifications available
          setNotifications([]);
          setUnreadCount(0);
        }
      } catch (storageError) {
        console.error('Error with storage fallback:', storageError);
        setNotifications([]);
        setUnreadCount(0);
      }
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId) => {
    // Optimistic UI update
    setNotifications(prev => {
      const updated = prev.map(n => 
        n.id === notificationId ? { ...n, unread: false, read_at: n.read_at || new Date().toISOString() } : n
      );
      setUnreadCount(updated.filter(n => n.unread).length);
      localStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      sessionStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      return updated;
    });

    // Sync with backend; if it fails, re-fetch to realign
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        const resp = await fetch(`http://localhost:8000/api/notifications/${notificationId}/read`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        });
        if (!resp.ok) throw new Error(`Backend responded ${resp.status}`);
      }
    } catch (error) {
      console.log('Could not sync read status to backend, refetching:', error.message);
      fetchNotifications();
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    // Optimistic UI update
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, unread: false, read_at: n.read_at || new Date().toISOString() }));
      setUnreadCount(0);
      localStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      sessionStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      return updated;
    });

    // Sync with backend; if it fails, re-fetch to realign
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        const resp = await fetch('http://localhost:8000/api/notifications/mark-all-read', {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        });
        if (!resp.ok) throw new Error(`Backend responded ${resp.status}`);
      }
    } catch (error) {
      console.log('Could not sync mark-all-read to backend, refetching:', error.message);
      fetchNotifications();
    }
  };

  // Add new notification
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
      
      if (isDuplicate) {
        console.log('Duplicate notification prevented:', newNotification.id);
        return prev;
      }
      
      const updated = [newNotification, ...prev];
      setUnreadCount(updated.filter(n => n.unread).length);
      
      // Save to storage
      localStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      sessionStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      
      return updated;
    });
  };

  // Remove notification
  const removeNotification = (notificationId) => {
    setNotifications(prev => {
      const notification = prev.find(n => n.id === notificationId);
      if (notification && notification.unread) {
        setUnreadCount(prevCount => Math.max(0, prevCount - 1));
      }
      
      const updated = prev.filter(n => n.id !== notificationId);
      
      // Save to storage
      localStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      sessionStorage.setItem(`notifications_${userRole}`, JSON.stringify(updated));
      
      return updated;
    });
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

  // Clear any old mock data from localStorage
  useEffect(() => {
    const storedNotifications = localStorage.getItem(`notifications_${userRole}`);
    if (storedNotifications) {
      try {
        const notifications = JSON.parse(storedNotifications);
        // Check if any notification contains mock data patterns
        const hasMockData = notifications.some(notification => 
          notification.message?.includes('Rice Sector') ||
          notification.message?.includes('8 new beneficiaries') ||
          notification.message?.includes('Rice Category')
        );
        
        if (hasMockData) {
          console.log('NotificationProvider: Clearing old mock data from localStorage');
          localStorage.removeItem(`notifications_${userRole}`);
        }
      } catch (error) {
        console.log('NotificationProvider: Clearing corrupted localStorage data');
        localStorage.removeItem(`notifications_${userRole}`);
      }
    }
  }, [userRole]);

  // Auto-refresh notifications every 5 minutes
  useEffect(() => {
    // Don't set up notification fetching if user is not authenticated
    if (!isAuthenticated || !user) {
      console.log('NotificationProvider: User not authenticated, clearing notifications');
      setNotifications([]);
      setUnreadCount(0);
      return () => {}; // Return empty cleanup function
    }

    console.log('NotificationProvider: Setting up notifications for role:', userRole);
    
    // Check if this is a page refresh and restore notifications immediately
    const performance = window.performance;
    const isPageRefresh = performance.navigation?.type === 1 || 
                         performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
    
    if (isPageRefresh) {
      console.log('NotificationProvider: Page refresh detected, restoring from storage');
      const sessionNotifications = sessionStorage.getItem(`notifications_${userRole}`);
      if (sessionNotifications) {
        try {
          const notifications = JSON.parse(sessionNotifications).map(notification => ({
            ...notification,
            timestamp: new Date(notification.timestamp)
          }));
          setNotifications(notifications);
          setUnreadCount(notifications.filter(n => n.unread).length);
          console.log(`NotificationProvider: Restored ${notifications.length} notifications`);
        } catch (error) {
          console.error('Error restoring notifications:', error);
          fetchNotifications();
        }
      } else {
        fetchNotifications();
      }
    } else {
      fetchNotifications();
    }
    
    // Only auto-refresh if the page is visible and user is active
    const handleVisibilityChange = () => {
      if (!document.hidden && isAuthenticated && user) {
        console.log('NotificationProvider: Page visible, fetching notifications');
        fetchNotifications();
      }
    };
    
    // Set up interval for auto-refresh every 5 minutes
    const interval = setInterval(() => {
      if (!document.hidden && isAuthenticated && user) {
        console.log('NotificationProvider: Auto-refresh triggered');
        fetchNotifications();
      }
    }, 300000); // 5 minutes = 300000ms
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [userRole, isAuthenticated, user]);

  // Clear notifications when user logs out
  useEffect(() => {
    if (!isAuthenticated || !user) {
      console.log('NotificationProvider: User logged out, clearing notifications');
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, user]);

  // Clear all notifications (for testing/debugging)
  const clearAllNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
    localStorage.removeItem(`notifications_${userRole}`);
    sessionStorage.removeItem(`notifications_${userRole}`);
    localStorage.removeItem(`notifications_${userRole}_timestamp`);
    console.log('NotificationProvider: All notifications cleared');
  };

  // Clean up old notifications (older than 7 days) and action notifications (older than 1 day)
  const cleanupOldNotifications = () => {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    setNotifications(prev => {
      const filtered = prev.filter(notification => {
        const notificationDate = new Date(notification.timestamp);
        
        // Remove very old notifications (7 days)
        if (notificationDate < sevenDaysAgo) {
          return false;
        }
        
        // Remove action notifications that are older than 1 day
        const actionTypes = ['program_approval', 'enrollment_approved', 'coordinator_registration', 'beneficiary_assigned'];
        if (actionTypes.includes(notification.type) && notificationDate < oneDayAgo) {
          return false;
        }
        
        return true;
      });
      
      if (filtered.length !== prev.length) {
        console.log(`NotificationProvider: Cleaned up ${prev.length - filtered.length} old notifications`);
        // Save cleaned notifications to both storages
        localStorage.setItem(`notifications_${userRole}`, JSON.stringify(filtered));
        sessionStorage.setItem(`notifications_${userRole}`, JSON.stringify(filtered));
      }
      
      return filtered;
    });
  };

  // Run cleanup on component mount
  useEffect(() => {
    cleanupOldNotifications();
  }, []);

  const value = {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    addNotification,
    removeNotification,
    formatTimestamp,
    fetchNotifications,
    clearAllNotifications,
    cleanupOldNotifications
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};