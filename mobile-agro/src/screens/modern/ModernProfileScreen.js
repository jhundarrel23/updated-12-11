/**
 * Modern Profile Screen
 * Redesigned profile screen with modern UI, animations, and better UX
 */

import React, { useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  StatusBar
} from 'react-native';
import {
  Text,
  Avatar,
  Button,
  IconButton,
  useTheme,
  Surface,
  Divider
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

// Modern components
import AnimatedCard from '../../components/modern/AnimatedCard';
import LoadingSpinner from '../../components/modern/LoadingSpinner';

// Hooks
import { useProfile } from '../../hooks/useProfile';
import { useApp } from '../../context/AppContext';

const { width, height } = Dimensions.get('window');

const ModernProfileScreen = ({ navigation }) => {
  const theme = useTheme();
  const { theme: appTheme, setTheme } = useApp();
  const {
    profile,
    stats,
    loading,
    error,
    refreshing,
    refreshProfile,
    clearError
  } = useProfile();

  const handleRefresh = useCallback(async () => {
    await refreshProfile();
  }, [refreshProfile]);

  const handleEditProfile = useCallback(() => {
    navigation.navigate('EditProfile');
  }, [navigation]);

  const handleSettings = useCallback(() => {
    navigation.navigate('Settings');
  }, [navigation]);

  const toggleTheme = useCallback(() => {
    setTheme(appTheme === 'light' ? 'dark' : 'light');
  }, [appTheme, setTheme]);

  if (loading && !profile) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <LoadingSpinner 
          size="large" 
          text="Loading your profile..." 
          overlay 
        />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.errorContainer}>
          <IconButton
            icon="alert-circle"
            size={64}
            iconColor={theme.colors.error}
            style={styles.errorIcon}
          />
          <Text style={[styles.errorTitle, { color: theme.colors.onSurface }]}>
            Oops! Something went wrong
          </Text>
          <Text style={[styles.errorText, { color: theme.colors.onSurfaceVariant }]}>
            {error}
          </Text>
          <Button 
            mode="contained" 
            onPress={clearError}
            style={styles.retryButton}
            buttonColor={theme.colors.primary}
            icon="refresh"
          >
            Try Again
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorTitle, { color: theme.colors.onSurface }]}>
            No profile data available
          </Text>
          <Button 
            mode="contained" 
            onPress={handleRefresh}
            style={styles.retryButton}
            buttonColor={theme.colors.primary}
            icon="refresh"
          >
            Refresh
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar 
        barStyle={appTheme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      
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
        showsVerticalScrollIndicator={false}
      >
        {/* Header with gradient background */}
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <IconButton
                icon="cog"
                size={24}
                iconColor="white"
                onPress={handleSettings}
              />
              <IconButton
                icon={appTheme === 'dark' ? 'weather-sunny' : 'weather-night'}
                size={24}
                iconColor="white"
                onPress={toggleTheme}
              />
            </View>
            
            <View style={styles.profileSection}>
              <Avatar.Text
                size={80}
                label={profile.name?.charAt(0) || 'U'}
                style={styles.avatar}
                labelStyle={styles.avatarLabel}
              />
              <Text style={styles.profileName}>{profile.name}</Text>
              <Text style={styles.profileRole}>{profile.role?.toUpperCase()}</Text>
              <Text style={styles.profileLocation}>
                📍 {profile.location}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <AnimatedCard
            gradient
            gradientColors={['#4facfe', '#00f2fe']}
            style={styles.statCard}
            onPress={() => navigation.navigate('Programs')}
          >
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>{stats?.totalPrograms || 0}</Text>
              <Text style={styles.statLabel}>Programs</Text>
            </View>
          </AnimatedCard>

          <AnimatedCard
            gradient
            gradientColors={['#43e97b', '#38f9d7']}
            style={styles.statCard}
            onPress={() => navigation.navigate('Beneficiaries')}
          >
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>{stats?.totalBeneficiaries || 0}</Text>
              <Text style={styles.statLabel}>Beneficiaries</Text>
            </View>
          </AnimatedCard>

          <AnimatedCard
            gradient
            gradientColors={['#fa709a', '#fee140']}
            style={styles.statCard}
            onPress={() => navigation.navigate('Distributions')}
          >
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>{stats?.totalDistributions || 0}</Text>
              <Text style={styles.statLabel}>Distributions</Text>
            </View>
          </AnimatedCard>
        </View>

        {/* Profile Details */}
        <AnimatedCard style={styles.detailsCard}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Profile Information
          </Text>
          
          <View style={styles.detailRow}>
            <IconButton icon="account" size={20} iconColor={theme.colors.primary} />
            <View style={styles.detailContent}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>
                Full Name
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>
                {profile.name}
              </Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.detailRow}>
            <IconButton icon="email" size={20} iconColor={theme.colors.primary} />
            <View style={styles.detailContent}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>
                Email
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>
                {profile.email}
              </Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.detailRow}>
            <IconButton icon="map-marker" size={20} iconColor={theme.colors.primary} />
            <View style={styles.detailContent}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>
                Location
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>
                {profile.location}
              </Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.detailRow}>
            <IconButton icon="shield-account" size={20} iconColor={theme.colors.primary} />
            <View style={styles.detailContent}>
              <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>
                Role
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>
                {profile.role?.toUpperCase()}
              </Text>
            </View>
          </View>
        </AnimatedCard>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <Button
            mode="contained"
            onPress={handleEditProfile}
            style={styles.actionButton}
            buttonColor={theme.colors.primary}
            icon="account-edit"
          >
            Edit Profile
          </Button>
          
          <Button
            mode="outlined"
            onPress={handleSettings}
            style={styles.actionButton}
            icon="cog"
          >
            Settings
          </Button>
        </View>

        {/* Loading overlay */}
        {loading && (
          <LoadingSpinner 
            size="large" 
            text="Updating..." 
            overlay 
          />
        )}
      </ScrollView>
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
  headerGradient: {
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
  },
  profileSection: {
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 16,
  },
  avatarLabel: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  profileRole: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
    letterSpacing: 1,
  },
  profileLocation: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 4,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  detailsCard: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailContent: {
    flex: 1,
    marginLeft: 8,
  },
  detailLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  divider: {
    marginVertical: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorIcon: {
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  retryButton: {
    borderRadius: 8,
  },
});

export default ModernProfileScreen;
