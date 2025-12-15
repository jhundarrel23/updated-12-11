// src/dashboard/components/DrawerNavigation.js
import React from 'react';
import { 
  View, 
  ScrollView, 
  TouchableOpacity, 
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { 
  Avatar, 
  IconButton, 
  Badge,
  Divider,
  useTheme
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNotificationBadge } from '../hooks/useNotificationBadge';

const DrawerNavigation = ({ 
  user, 
  stats, 
  currentRoute = 'home',
  onNavigate, 
  onLogout,
  onClose 
}) => {
  const theme = useTheme();
  
  // Use the notification badge hook for consistent count
  const { unreadCount: unreadNotifications } = useNotificationBadge(user?.role || 'coordinator');

  const getUserInitials = () => {
    if (user?.fname && user?.lname) {
      return `${user.fname[0]}${user.lname[0]}`.toUpperCase();
    }
    return 'U';
  };

  const getFullName = () => {
    const parts = [user?.fname, user?.mname, user?.lname, user?.extension_name]
      .filter(Boolean);
    return parts.join(' ') || 'User';
  };

  const navigationItems = [
    {
      id: 'home',
      icon: 'view-dashboard-outline',
      label: 'Dashboard',
      route: 'home',
      badge: null
    },
    {
      id: 'programs',
      icon: 'package-variant-closed',
      label: 'Distribution Programs',
      route: 'programs',
      badge: stats?.activePrograms || 0
    },
    {
      id: 'beneficiaries',
      icon: 'account-group-outline',
      label: 'My Beneficiaries',
      route: 'beneficiaries',
      badge: null
    },
    {
      id: 'pending',
      icon: 'clock-time-four-outline',
      label: 'Enrollment Pending',
      route: 'pending',
      badge: stats?.pendingEnrollments || 0,
      badgeColor: '#f59e0b'
    }
  ];

  const secondaryItems = [
    {
      id: 'statistics',
      icon: 'chart-bar',
      label: 'Statistics & Reports',
      route: 'statistics',
      badge: null
    },
    {
      id: 'history',
      icon: 'history',
      label: 'Distribution History',
      route: 'history',
      badge: null
    },
    {
      id: 'locations',
      icon: 'map-marker-radius-outline',
      label: 'Locations & Barangays',
      route: 'locations',
      badge: null
    }
  ];

  const settingsItems = [
    {
      id: 'profile',
      icon: 'account-circle-outline',
      label: 'My Profile',
      route: 'profile',
      badge: null
    },
    {
      id: 'notifications',
      icon: 'bell-outline',
      label: 'Notifications',
      route: 'notifications',
      badge: unreadNotifications,
      badgeColor: '#ef4444'
    },
    {
      id: 'settings',
      icon: 'cog-outline',
      label: 'Settings',
      route: 'settings',
      badge: null
    },
    {
      id: 'help',
      icon: 'help-circle-outline',
      label: 'Help & Support',
      route: 'help',
      badge: null
    }
  ];

  const handleNavigation = (route) => {
    if (onNavigate) {
      onNavigate(route);
    }
    if (onClose) {
      onClose();
    }
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
  };

  const renderMenuItem = (item) => {
    const isActive = currentRoute === item.route;
    
    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.drawerItem,
          isActive && { 
            backgroundColor: `${theme.colors.primary}08`,
          }
        ]}
        onPress={() => handleNavigation(item.route)}
        activeOpacity={0.6}
      >
        <View style={[
          styles.iconWrapper,
          isActive && { 
            backgroundColor: `${theme.colors.primary}15`,
          }
        ]}>
          <MaterialCommunityIcons
            name={item.icon}
            size={22}
            color={isActive ? theme.colors.primary : theme.colors.onSurfaceVariant}
          />
        </View>
        <Text 
          style={[
            styles.drawerItemText,
            { color: isActive ? theme.colors.primary : theme.colors.onSurface },
            isActive && { fontWeight: '600' }
          ]}
        >
          {item.label}
        </Text>
        {item.badge !== null && item.badge > 0 && (
          <Badge 
            size={20}
            style={[
              styles.badge,
              { backgroundColor: item.badgeColor || theme.colors.primary }
            ]}
          >
            {item.badge > 99 ? '99+' : item.badge}
          </Badge>
        )}
        {isActive && (
          <View style={[styles.activeIndicator, { backgroundColor: theme.colors.primary }]} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <StatusBar 
        backgroundColor={theme.colors.surface} 
        barStyle="dark-content" 
      />
      
      {/* Header with Close Button */}
      <View style={[styles.topHeader, { borderBottomColor: theme.colors.outlineVariant }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>Menu</Text>
        <IconButton 
          icon="close" 
          size={24} 
          onPress={onClose}
          iconColor={theme.colors.onSurfaceVariant}
        />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* User Profile Card */}
        <TouchableOpacity 
          style={[styles.profileCard, { backgroundColor: theme.colors.surfaceVariant }]}
          onPress={() => handleNavigation('profile')}
          activeOpacity={0.7}
        >
          <View style={styles.profileCardContent}>
            <Avatar.Text 
              size={56} 
              label={getUserInitials()} 
              style={[styles.avatar, { backgroundColor: theme.colors.primary }]}
              labelStyle={styles.avatarLabel}
            />
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: theme.colors.onSurface }]} numberOfLines={1}>
                {getFullName()}
              </Text>
              <View style={styles.roleContainer}>
                <MaterialCommunityIcons 
                  name="shield-account-outline" 
                  size={14} 
                  color={theme.colors.onSurfaceVariant} 
                />
                <Text style={[styles.profileRole, { color: theme.colors.onSurfaceVariant }]}>
                  {user?.role === 'coordinator' ? 'Coordinator' : 'User'}
                </Text>
              </View>
              {user?.sector?.sector_name && (
                <View style={styles.sectorContainer}>
                  <MaterialCommunityIcons 
                    name="briefcase-outline" 
                    size={12} 
                    color={theme.colors.primary} 
                  />
                  <Text style={[styles.sectorText, { color: theme.colors.primary }]} numberOfLines={1}>
                    {user.sector.sector_name}
                  </Text>
                </View>
              )}
            </View>
            <MaterialCommunityIcons 
              name="chevron-right" 
              size={24} 
              color={theme.colors.onSurfaceVariant} 
            />
          </View>
        </TouchableOpacity>

        {/* Main Navigation */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
            Main Navigation
          </Text>
          <View style={styles.menuGroup}>
            {navigationItems.map(renderMenuItem)}
          </View>
        </View>

        {/* Secondary Navigation */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
            Reports & Data
          </Text>
          <View style={styles.menuGroup}>
            {secondaryItems.map(renderMenuItem)}
          </View>
        </View>

        {/* Settings & Support */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
            Settings & Support
          </Text>
          <View style={styles.menuGroup}>
            {settingsItems.map(renderMenuItem)}
          </View>
        </View>

        {/* App Version */}
        <View style={styles.versionContainer}>
          <Text style={[styles.versionText, { color: theme.colors.onSurfaceVariant }]}>
            MAO Distribution System
          </Text>
          <Text style={[styles.versionSubtext, { color: theme.colors.onSurfaceVariant }]}>
            Version 1.0.0
          </Text>
        </View>
      </ScrollView>

      {/* Logout Button */}
      <View style={[styles.logoutContainer, { borderTopColor: theme.colors.outlineVariant }]}>
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: theme.colors.errorContainer }]}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons
            name="logout-variant"
            size={20}
            color={theme.colors.error}
          />
          <Text style={[styles.logoutText, { color: theme.colors.error }]}>
            Sign Out
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  scrollView: {
    flex: 1,
  },
  profileCard: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  profileCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  avatar: {
    elevation: 0,
  },
  avatarLabel: {
    fontSize: 20,
    fontWeight: '600',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  profileRole: {
    fontSize: 13,
  },
  sectorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  sectorText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  section: {
    marginTop: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    paddingVertical: 8,
    letterSpacing: 0.8,
  },
  menuGroup: {
    paddingHorizontal: 8,
    gap: 2,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    position: 'relative',
    gap: 12,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerItemText: {
    flex: 1,
    fontSize: 15,
    letterSpacing: -0.1,
  },
  badge: {
    marginLeft: 8,
  },
  activeIndicator: {
    position: 'absolute',
    right: 0,
    top: '50%',
    marginTop: -12,
    width: 3,
    height: 24,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  versionSubtext: {
    fontSize: 11,
    opacity: 0.6,
  },
  logoutContainer: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});

export default DrawerNavigation;