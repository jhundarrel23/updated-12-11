// src/dashboard/screens/notifications/index.js
import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl
} from 'react-native';
import { 
  useTheme, 
  IconButton, 
  Text, 
  Card, 
  ActivityIndicator,
  Chip,
  Button,
  Divider,
  Badge
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axiosInstance from '../../../api/axiosInstance';

/**
 * Notifications Screen - Coordinator Mobile App
 * ✨ Features:
 * - Auto-detects new notifications and loads them instantly
 * - Dynamic polling that stops when unfocused
 * - Smart intervals based on activity
 * - Optimistic UI updates for instant feedback
 */
const NotificationsScreen = ({ user, onNavigate, onNavigateBack, canGoBack, isFocused }) => {
  const theme = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [readNotifications, setReadNotifications] = useState(new Set());
  const [removingNotifications, setRemovingNotifications] = useState(new Set());
  
  // 🎯 Dynamic polling state
  const [lastUnreadCount, setLastUnreadCount] = useState(0);
  const lastFetchTime = useRef(Date.now());
  
  // 🔥 Smart polling configuration
  const POLLING_CONFIG = {
    notifications: 30000, // 30 seconds for full notifications
    unreadCount: 10000,   // 10 seconds for lightweight check
    minInterval: 5000,    // Minimum 5 seconds between fetches
  };

  // Fetch coordinator-specific notifications
  const fetchNotifications = async (isBackground = false) => {
    try {
      // Prevent too frequent requests
      const timeSinceLastFetch = Date.now() - lastFetchTime.current;
      if (isBackground && timeSinceLastFetch < POLLING_CONFIG.minInterval) {
        return;
      }
      
      if (!isBackground) {
        setLoading(true);
      }
      setError(null);
      
      const response = await axiosInstance.get('/api/notifications/coordinator');
      
      if (response.data.success) {
        const newNotifications = response.data.data || [];
        setNotifications(newNotifications);
        
        // Update unread count
        const unreadCount = newNotifications.filter(n => n.unread).length;
        setLastUnreadCount(unreadCount);
        
        lastFetchTime.current = Date.now();
        
        // Log if new notifications detected
        if (isBackground && newNotifications.length > notifications.length) {
          console.log('✨ New notifications loaded!', {
            previous: notifications.length,
            current: newNotifications.length,
            new: newNotifications.length - notifications.length
          });
        }
      }
    } catch (err) {
      console.error('Error fetching coordinator notifications:', err);
      if (!isBackground) {
        setError(err.response?.data?.message || 'Failed to load notifications');
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
      setRefreshing(false);
    }
  };

  // 🔔 Fetch unread count and auto-trigger full fetch if new notifications detected
  const fetchUnreadCount = async () => {
    try {
      const response = await axiosInstance.get('/api/notifications/coordinator/unread-count');
      
      if (response.data.success) {
        const serverUnreadCount = response.data.unread_count || 0;
        
        // Calculate current local unread count
        const localUnreadCount = notifications.filter(n => 
          !readNotifications.has(n.id) && n.unread
        ).length;
        
        // 🎯 NEW NOTIFICATION DETECTED! Fetch immediately
        if (serverUnreadCount > localUnreadCount) {
          console.log('🔔 New notification detected!', {
            server: serverUnreadCount,
            local: localUnreadCount,
            difference: serverUnreadCount - localUnreadCount
          });
          
          // Fetch full list immediately
          await fetchNotifications(true);
        }
        
        setLastUnreadCount(serverUnreadCount);
      }
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  };

  // 🎯 Main polling effect - only runs when screen is focused
  useEffect(() => {
    // Stop polling if screen is not focused
    if (isFocused === false) {
      console.log('📴 Screen unfocused - stopping polling');
      return;
    }

    console.log('📱 Screen focused - starting polling');
    
    // Initial fetch immediately
    fetchNotifications(false);
    fetchUnreadCount();
    
    // Set up polling intervals
    const notificationsInterval = setInterval(() => {
      console.log('⏰ Polling full notifications (30s interval)');
      fetchNotifications(true);
    }, POLLING_CONFIG.notifications);
    
    const unreadCountInterval = setInterval(() => {
      console.log('⏰ Checking unread count (10s interval)');
      fetchUnreadCount();
    }, POLLING_CONFIG.unreadCount);

    // Cleanup when unmounted or unfocused
    return () => {
      console.log('🧹 Cleaning up polling intervals');
      clearInterval(notificationsInterval);
      clearInterval(unreadCountInterval);
    };
  }, [isFocused]); // Re-run when focus changes

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchNotifications(false), fetchUnreadCount()]);
  };

  // Mark notification as read with optimistic update
  const markAsRead = (notificationId, removeImmediately = false) => {
    if (removeImmediately) {
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setReadNotifications(prev => new Set([...prev, notificationId]));
    } else {
      setReadNotifications(prev => new Set([...prev, notificationId]));
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, unread: false } : n
        )
      );
    }
    
    // Backend update (non-blocking)
    setTimeout(() => {
      axiosInstance.post(`/api/notifications/${notificationId}/mark-as-read`)
        .then(() => fetchUnreadCount())
        .catch(err => console.error('Error marking as read:', err));
    }, 0);
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      await axiosInstance.post('/api/notifications/mark-all-as-read');
      setReadNotifications(new Set(notifications.map(n => n.id)));
      setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
      fetchUnreadCount();
    } catch (err) {
      console.error('Error marking all as read:', err);
      fetchNotifications(false);
    }
  };

  // Get notification icon based on type
  const getNotificationIcon = (type) => {
    const icons = {
      'beneficiary_available': 'account-group',
      'beneficiary_assigned': 'account-check',
      'program_pending': 'clock-outline',
      'stock_transaction_pending': 'package-variant',
      'program_submitted': 'file-document-edit',
      'program_approved': 'check-circle',
      'program_rejected': 'close-circle',
      'enrollment_pending': 'account-plus',
      'coordinator_registration': 'account-plus',
      'inventory_low_stock': 'alert',
      'distribution_completed': 'check-all',
      'distribution_failed': 'alert-circle',
    };
    return icons[type] || 'bell';
  };

  // Get notification color based on type
  const getNotificationColor = (type) => {
    const colors = {
      'beneficiary_available': '#3b82f6',
      'beneficiary_assigned': '#10b981',
      'program_pending': '#f59e0b',
      'stock_transaction_pending': '#8b5cf6',
      'program_approved': '#10b981',
      'program_rejected': '#ef4444',
      'inventory_low_stock': '#ef4444',
    };
    return colors[type] || '#64748b';
  };

  // Format timestamp
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Just now';
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    } catch {
      return 'Recently';
    }
  };

  // Filter notifications
  const filteredNotifications = notifications.filter(notification => {
    const isRead = readNotifications.has(notification.id) || !notification.unread;
    
    if (filter === 'unread') return !isRead;
    if (filter === 'read') return isRead;
    return true;
  });

  const unreadCount = notifications.filter(n => 
    !readNotifications.has(n.id) && n.unread
  ).length;

  // Map web routes to mobile routes
  const mapWebRouteToMobile = (actionUrl) => {
    if (!actionUrl) return null;
    
    if (actionUrl.startsWith('http://') || actionUrl.startsWith('https://')) {
      return null;
    }
    
    const routeMap = {
      '/coordinator/Beneficiary-list': 'beneficiaries',
      '/coordinator/beneficiaries': 'beneficiaries',
      '/coordinator/program-management': 'programs',
      '/coordinator/programs': 'programs',
      '/coordinator/interviews': 'pending',
      '/coordinator/pending': 'pending',
      '/management/Program': 'programs',
      '/management/enrollement-beneficary-management': 'pending',
      '/management/mao-inventory': 'programs',
      '/dashboards/Admin': 'home',
    };
    
    for (const [webRoute, mobileRoute] of Object.entries(routeMap)) {
      if (actionUrl.includes(webRoute) || actionUrl === webRoute) {
        return mobileRoute;
      }
    }
    
    return null;
  };

  // Handle notification press
  const handleNotificationPress = (notification) => {
    const notificationId = notification.id;
    
    // Remove from UI immediately
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    setReadNotifications(prev => new Set([...prev, notificationId]));
    
    // Determine target route
    let targetRoute = null;
    if (notification.action_url) {
      targetRoute = mapWebRouteToMobile(notification.action_url);
    }
    
    // Fall back to type-based navigation
    if (!targetRoute) {
      if (notification.type === 'beneficiary_available' || 
          notification.type === 'beneficiary_assigned' ||
          notification.type === 'beneficiary_update') {
        targetRoute = 'beneficiaries';
      } else if (notification.type === 'program_pending' ||
                notification.type === 'program_created' ||
                notification.type === 'program_alert' ||
                notification.type === 'program_submitted' ||
                notification.type === 'program_approval' ||
                notification.type === 'subsidy_pending' ||
                notification.type === 'subsidy_approved' ||
                notification.type === 'subsidy_rejected') {
        targetRoute = 'programs';
      } else if (notification.type === 'stock_transaction_pending' ||
                notification.type === 'inventory_low_stock') {
        targetRoute = 'programs';
      } else if (notification.type === 'interview_request' ||
                notification.type === 'interview_completed' ||
                notification.type === 'rsbsa_submitted' ||
                notification.type === 'rsbsa_ready_for_approval' ||
                notification.type === 'rsbsa_finalized' ||
                notification.type === 'enrollment_pending' ||
                notification.type === 'enrollment_approved') {
        targetRoute = 'pending';
      } else if (notification.data?.action_required === 'approval') {
        targetRoute = 'programs';
      }
    }
    
    // Navigate immediately
    if (targetRoute && onNavigate) {
      onNavigate(targetRoute);
    }
    
    // Mark as read in background
    setTimeout(() => {
      axiosInstance.post(`/api/notifications/${notificationId}/mark-as-read`)
        .then(() => fetchUnreadCount())
        .catch(err => console.error('Error marking as read:', err));
    }, 0);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        {canGoBack && (
          <IconButton
            icon="arrow-left"
            size={24}
            onPress={onNavigateBack}
            iconColor={theme.colors.onSurface}
          />
        )}
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Notifications
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
          </Text>
        </View>
        {unreadCount > 0 && (
          <Button
            mode="text"
            onPress={markAllAsRead}
            textColor={theme.colors.primary}
            compact
          >
            Mark all read
          </Button>
        )}
        <IconButton
          icon="refresh"
          size={24}
          onPress={handleRefresh}
          disabled={refreshing}
          iconColor={theme.colors.primary}
        />
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <Chip
          selected={filter === 'all'}
          onPress={() => setFilter('all')}
          style={styles.filterChip}
          selectedColor={theme.colors.primary}
        >
          All ({notifications.length})
        </Chip>
        <Chip
          selected={filter === 'unread'}
          onPress={() => setFilter('unread')}
          style={styles.filterChip}
          selectedColor={theme.colors.primary}
        >
          Unread ({unreadCount})
        </Chip>
        <Chip
          selected={filter === 'read'}
          onPress={() => setFilter('read')}
          style={styles.filterChip}
          selectedColor={theme.colors.primary}
        >
          Read ({notifications.length - unreadCount})
        </Chip>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
              Loading notifications...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <MaterialCommunityIcons 
              name="alert-circle" 
              size={64} 
              color={theme.colors.error} 
            />
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              {error}
            </Text>
            <Button
              mode="contained"
              onPress={handleRefresh}
              style={{ marginTop: 16 }}
            >
              Retry
            </Button>
          </View>
        ) : filteredNotifications.length === 0 ? (
          <View style={styles.centerContainer}>
            <MaterialCommunityIcons 
              name="bell-off" 
              size={64} 
              color={theme.colors.onSurfaceVariant} 
            />
            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              {filter === 'unread' 
                ? 'No unread notifications' 
                : filter === 'read'
                ? 'No read notifications'
                : 'No notifications yet'}
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
              {filter === 'all' 
                ? 'You\'re all caught up! New notifications will appear here.'
                : 'Try selecting a different filter.'}
            </Text>
          </View>
        ) : (
          <>
            {filteredNotifications.map((notification, index) => {
              const isRead = readNotifications.has(notification.id) || !notification.unread;
              const isRemoving = removingNotifications.has(notification.id);
              const iconColor = getNotificationColor(notification.type);
              
              return (
                <TouchableOpacity
                  key={notification.id || index}
                  onPress={() => handleNotificationPress(notification)}
                  activeOpacity={0.7}
                >
                  <Card 
                    style={[
                      styles.notificationCard, 
                      { 
                        backgroundColor: theme.colors.surface,
                        borderLeftWidth: isRead ? 0 : 4,
                        borderLeftColor: iconColor
                      }
                    ]}
                  >
                    <Card.Content style={styles.notificationContent}>
                      <View style={styles.notificationLeft}>
                        <View style={[styles.iconWrapper, { backgroundColor: `${iconColor}15` }]}>
                          <MaterialCommunityIcons 
                            name={getNotificationIcon(notification.type)} 
                            size={24} 
                            color={iconColor} 
                          />
                        </View>
                        <View style={styles.notificationText}>
                          <View style={styles.notificationHeader}>
                            <Text 
                              style={[
                                styles.notificationTitle, 
                                { 
                                  color: theme.colors.onSurface,
                                  fontWeight: isRead ? '500' : '700'
                                }
                              ]}
                            >
                              {notification.title}
                            </Text>
                            {!isRead && (
                              <View style={[styles.unreadDot, { backgroundColor: iconColor }]} />
                            )}
                          </View>
                          <Text 
                            style={[
                              styles.notificationMessage, 
                              { color: theme.colors.onSurfaceVariant }
                            ]}
                            numberOfLines={2}
                          >
                            {notification.message}
                          </Text>
                          <View style={styles.notificationFooter}>
                            <Text 
                              style={[
                                styles.notificationTime, 
                                { color: theme.colors.onSurfaceVariant }
                              ]}
                            >
                              {formatTimestamp(notification.created_at)}
                            </Text>
                          </View>
                        </View>
                      </View>
                      {!isRead && !isRemoving && (
                        <IconButton
                          icon="circle"
                          size={16}
                          iconColor={iconColor}
                          onPress={(e) => {
                            e.stopPropagation();
                            markAsRead(notification.id, true);
                          }}
                        />
                      )}
                    </Card.Content>
                  </Card>
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 32 }} />
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  headerSubtitle: {
    fontSize: 12,
    marginLeft: 8,
    marginTop: 2,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    marginRight: 4,
  },
  scrollView: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  notificationCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 1,
    borderRadius: 12,
  },
  notificationContent: {
    padding: 12,
  },
  notificationLeft: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationText: {
    flex: 1,
    gap: 4,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationTitle: {
    fontSize: 15,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  }, 
  notificationMessage: {
    fontSize: 13,
    lineHeight: 18,
  },
  notificationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  notificationTime: {
    fontSize: 11,
  },
});

export default NotificationsScreen;