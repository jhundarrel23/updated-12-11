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

const DrawerNavigation = ({ 
  user, 
  stats, 
  currentRoute = 'home',
  onNavigate, 
  onLogout,
  onClose 
}) => {
  const theme = useTheme();

  // Get user initials for avatar
  const getUserInitials = () => {
    if (user?.fname && user?.lname) {
      return `${user.fname[0]}${user.lname[0]}`.toUpperCase();
    }
    return 'U';
  };

  // Get full name
  const getFullName = () => {
    const parts = [user?.fname, user?.mname, user?.lname, user?.extension_name]
      .filter(Boolean);
    return parts.join(' ') || 'User';
  };

  // Navigation items configuration
  const navigationItems = [
    {
      id: 'home',
      icon: 'home',
      label: 'Dashboard',
      route: 'home',
      badge: null
    },
    {
      id: 'programs',
      icon: 'package-variant',
      label: 'Distribution Programs',
      route: 'programs',
      badge: stats?.activePrograms || 0
    },
    {
      id: 'beneficiaries',
      icon: 'account-group',
      label: 'My Beneficiaries',
      route: 'beneficiaries',
      badge: null
    },
    {
      id: 'pending',
      icon: 'clock-outline',
      label: 'Pending Distributions',
      route: 'pending',
      badge: stats?.pendingDistributions || 0,
      badgeColor: '#f59e0b'
    }
  ];

  const secondaryItems = [
    {
      id: 'statistics',
      icon: 'chart-line',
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
      icon: 'map-marker-multiple',
      label: 'Locations & Barangays',
      route: 'locations',
      badge: null
    }
  ];

  const settingsItems = [
    {
      id: 'profile',
      icon: 'account',
      label: 'My Profile',
      route: 'profile',
      badge: null
    },
    {
      id: 'notifications',
      icon: 'bell-outline',
      label: 'Notifications',
      route: 'notifications',
      badge: 3,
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
            backgroundColor: theme.colors.primaryContainer,
            borderLeftWidth: 4,
            borderLeftColor: theme.colors.primary
          }
        ]}
        onPress={() => handleNavigation(item.route)}
        activeOpacity={0.7}
      >
        <IconButton
          icon={item.icon}
          size={24}
          iconColor={isActive ? theme.colors.primary : theme.colors.onSurfaceVariant}
          style={styles.drawerIcon}
        />
        <Text 
          style={[
            styles.drawerItemText,
            { color: isActive ? theme.colors.primary : theme.colors.onSurface }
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
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <StatusBar 
        backgroundColor={theme.colors.primary} 
        barStyle="light-content" 
      />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* User Profile Header */}
        <View style={[styles.drawerHeader, { backgroundColor: theme.colors.primary }]}>
          <TouchableOpacity 
            style={styles.closeButton}
            onPress={onClose}
          >
            <IconButton icon="close" iconColor="#fff" size={24} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.profileSection}
            onPress={() => handleNavigation('profile')}
            activeOpacity={0.8}
          >
            <Avatar.Text 
              size={70} 
              label={getUserInitials()} 
              style={styles.avatar}
            />
            <Text style={styles.drawerName}>{getFullName()}</Text>
            <Text style={styles.drawerRole}>
              {user?.role === 'coordinator' ? '👤 Coordinator' : '👤 User'}
            </Text>
            {user?.sector?.sector_name && (
              <View style={styles.sectorBadge}>
                <Text style={styles.sectorText}>
                  📋 {user.sector.sector_name}
                </Text>
              </View>
            )}
            <View style={styles.viewProfileButton}>
              <Text style={styles.viewProfileText}>View Profile →</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Divider style={styles.divider} />

        {/* Main Navigation */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
            MAIN NAVIGATION
          </Text>
          {navigationItems.map(renderMenuItem)}
        </View>

        <Divider style={styles.divider} />

        {/* Secondary Navigation */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
            REPORTS & DATA
          </Text>
          {secondaryItems.map(renderMenuItem)}
        </View>

        <Divider style={styles.divider} />

        {/* Settings & Support */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
            SETTINGS & SUPPORT
          </Text>
          {settingsItems.map(renderMenuItem)}
        </View>

        {/* App Version */}
        <View style={styles.versionContainer}>
          <Text style={[styles.versionText, { color: theme.colors.onSurfaceVariant }]}>
            MAO Distribution v1.0.0
          </Text>
          <Text style={[styles.versionSubtext, { color: theme.colors.onSurfaceVariant }]}>
            Municipal Agriculture Office
          </Text>
        </View>
      </ScrollView>

      {/* Logout Button (Fixed at Bottom) */}
      <View style={[styles.logoutContainer, { borderTopColor: theme.colors.outlineVariant }]}>
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: theme.colors.errorContainer }]}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <IconButton
            icon="logout"
            size={24}
            iconColor={theme.colors.error}
            style={styles.logoutIcon}
          />
          <Text style={[styles.logoutText, { color: theme.colors.error }]}>
            Logout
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
  scrollView: {
    flex: 1,
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
  },
  drawerHeader: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  profileSection: {
    alignItems: 'center',
  },
  avatar: {
    marginBottom: 12,
    elevation: 4,
  },
  drawerName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  drawerRole: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 8,
  },
  sectorBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  sectorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  viewProfileButton: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  viewProfileText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    marginVertical: 8,
  },
  section: {
    paddingVertical: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 20,
    paddingVertical: 8,
    letterSpacing: 0.5,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 8,
    borderRadius: 8,
  },
  drawerIcon: {
    margin: 0,
  },
  drawerItemText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 12,
  },
  badge: {
    marginLeft: 8,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  versionSubtext: {
    fontSize: 10,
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
    paddingVertical: 12,
    borderRadius: 8,
  },
  logoutIcon: {
    margin: 0,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default DrawerNavigation;