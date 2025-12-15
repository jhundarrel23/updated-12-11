// src/dashboard/layouts/DashboardLayout.js
import React, { useState, useRef } from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView, 
  StatusBar,
  Dimensions,
  TouchableOpacity,
  Animated,
  Text
} from 'react-native';
import { 
  Provider as PaperProvider, 
  DefaultTheme,
  Appbar,
  Badge
} from 'react-native-paper';
import DrawerNavigation from '../components/DrawerNavigation';
import useDashboardStats from '../hooks/useDashboardStats';
import { useNotificationBadge } from '../hooks/useNotificationBadge';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#10b981',
    primaryContainer: '#d1fae5',
    secondary: '#3b82f6',
    secondaryContainer: '#dbeafe',
    tertiary: '#8b5cf6',
    tertiaryContainer: '#e9d5ff',
    surface: '#ffffff',
    surfaceVariant: '#f8fafc',
    background: '#f8fafc',
    onSurface: '#1e293b',
    onSurfaceVariant: '#64748b',
    outline: '#e2e8f0',
    error: '#dc2626',
    errorContainer: '#fee2e2',
    onPrimary: '#ffffff',
    onPrimaryContainer: '#14532d',
    onSecondary: '#ffffff',
    onError: '#ffffff',
    onBackground: '#1e293b',
    outlineVariant: '#e5e7eb',
    shadow: '#000000',
  },
};

const DashboardLayout = ({ 
  children, 
  user, 
  onLogout, 
  onNavigate, 
  showAppBar = true, 
  title = 'Dashboard',
  currentRoute = 'home' 
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const drawerAnimation = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayAnimation = useRef(new Animated.Value(0)).current;

  // Get stats for drawer
  const { stats } = useDashboardStats();
  
  // Get notification badge count
  const { unreadCount } = useNotificationBadge(user?.role || 'coordinator');

  // Open drawer animation
  const openDrawer = () => {
    setIsDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerAnimation, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnimation, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      })
    ]).start();
  };

  // Close drawer animation
  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerAnimation, {
        toValue: -DRAWER_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnimation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      })
    ]).start(() => setIsDrawerOpen(false));
  };

  // Handle navigation from drawer
  const handleDrawerNavigation = (route) => {
    closeDrawer();
    
    // Small delay to allow drawer to close smoothly
    setTimeout(() => {
      if (onNavigate) {
        onNavigate(route);
      }
    }, 200);
  };

  // Handle logout
  const handleLogout = () => {
    closeDrawer();
    setTimeout(() => {
      if (onLogout) {
        onLogout();
      }
    }, 200);
  };

  return (
    <PaperProvider theme={theme}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={theme.colors.surface} />
        
        {/* App Bar with Menu Icon */}
        {showAppBar && (
          <Appbar.Header style={styles.appbar} elevated={true}>
            <Appbar.Action 
              icon="menu" 
              onPress={openDrawer}
              color={theme.colors.primary}
            />
            <Appbar.Content 
              title={title}
              titleStyle={styles.appbarTitle}
            />
            <Appbar.Action 
              icon="account-circle" 
              onPress={() => handleDrawerNavigation('profile')}
              color={theme.colors.onSurfaceVariant}
            />
            <View style={styles.bellContainer}>
              <Appbar.Action 
                icon="bell-outline" 
                onPress={() => handleDrawerNavigation('notifications')}
                color={theme.colors.onSurfaceVariant}
              />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          </Appbar.Header>
        )}

        {/* Main Content Area */}
        <View style={styles.content}>
          {children}
        </View>

        {/* Drawer Overlay */}
        {isDrawerOpen && (
          <TouchableOpacity
            style={styles.overlayContainer}
            activeOpacity={1}
            onPress={closeDrawer}
          >
            <Animated.View
              style={[
                styles.overlay,
                {
                  opacity: overlayAnimation
                }
              ]}
            />
          </TouchableOpacity>
        )}

        {/* Drawer Navigation */}
        {isDrawerOpen && (
          <Animated.View
            style={[
              styles.drawer,
              {
                transform: [{ translateX: drawerAnimation }]
              }
            ]}
          >
            <DrawerNavigation
              user={user}
              stats={stats}
              currentRoute={currentRoute}
              onNavigate={handleDrawerNavigation}
              onLogout={handleLogout}
              onClose={closeDrawer}
            />
          </Animated.View>
        )}
      </SafeAreaView>
    </PaperProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  appbar: {
    backgroundColor: theme.colors.surface,
    elevation: 2,
  },
  appbarTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  content: {
    flex: 1,
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 998,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    zIndex: 999,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 2,
      height: 0,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  bellContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.surface,
    zIndex: 1,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
});

export default DashboardLayout;