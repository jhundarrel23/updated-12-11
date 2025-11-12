// ProfileScreen.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  ScrollView, 
  Text, 
  TouchableOpacity, 
  Alert,
  RefreshControl 
} from 'react-native';
import { 
  Card, 
  Title, 
  Paragraph, 
  Avatar,
  useTheme,
  IconButton,
  Button,
  Divider
} from 'react-native-paper';

// Import components
import ProfileHeader from '../components/ProfileHeader';
import ProfileStats from '../components/ProfileStats';
import ProfileMenu from '../components/ProfileMenu';
import ProfileSettings from '../components/ProfileSettings';

// Import hooks
import useProfileData from '../hooks/useProfileData';
import useProfileSettings from '../hooks/useProfileSettings';

// Import styles
import { styles } from './ProfileScreen.styles';

const ProfileScreen = ({ user, onNavigateBack, onLogout, canGoBack }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();

  // Use custom hooks
  const { 
    profileData, 
    loading, 
    error, 
    refreshProfile 
  } = useProfileData();

  // Use user prop if profileData is not available yet
  const displayUser = profileData || user;

  const { 
    settings, 
    updateSettings, 
    loading: settingsLoading 
  } = useProfileSettings();

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  };

  const handleMenuPress = (menuItem) => {
    switch (menuItem.key) {
      case 'edit-profile':
        setActiveTab('edit');
        break;
      case 'settings':
        setActiveTab('settings');
        break;
      case 'notifications':
        Alert.alert('Notifications', 'Notification settings coming soon!');
        break;
      case 'help':
        Alert.alert('Help', 'Help center coming soon!');
        break;
      case 'about':
        Alert.alert('About', 'App version 1.0.0');
        break;
      case 'logout':
        Alert.alert(
          'Logout',
          'Are you sure you want to logout?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Logout', style: 'destructive', onPress: onLogout }
          ]
        );
        break;
      default:
        break;
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <>
            <ProfileHeader 
              profileData={displayUser}
              onEditPress={() => setActiveTab('edit')}
            />
            <ProfileStats profileData={displayUser} />
            <ProfileMenu onMenuPress={handleMenuPress} />
          </>
        );
      case 'edit':
        return (
          <ProfileSettings 
            profileData={profileData}
            onSave={updateSettings}
            onCancel={() => setActiveTab('overview')}
            loading={settingsLoading}
          />
        );
      case 'settings':
        return (
          <ProfileSettings 
            profileData={profileData}
            onSave={updateSettings}
            onCancel={() => setActiveTab('overview')}
            loading={settingsLoading}
          />
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.errorContainer}>
          <IconButton
            icon="alert-circle"
            size={48}
            iconColor={theme.colors.error}
            style={styles.errorIcon}
          />
          <Text style={[styles.errorTitle, { color: theme.colors.onSurface }]}>
            Unable to Load Profile
          </Text>
          <Text style={[styles.errorText, { color: theme.colors.onSurfaceVariant }]}>
            {error.includes('404') 
              ? 'Profile service is temporarily unavailable. Please try again later.'
              : error.includes('401') || error.includes('403')
              ? 'Please log in again to access your profile.'
              : error.includes('500')
              ? 'Server error occurred. Please try again later.'
              : 'Something went wrong while loading your profile. Please check your connection and try again.'
            }
          </Text>
          <Button 
            mode="contained" 
            onPress={handleRefresh}
            style={styles.retryButton}
            buttonColor={theme.colors.primary}
          >
            Try Again
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header with tabs */}
      <Card style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Card.Content>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              {canGoBack && onNavigateBack && (
                <IconButton
                  icon="arrow-left"
                  size={24}
                  iconColor={theme.colors.onSurfaceVariant}
                  onPress={onNavigateBack}
                  style={styles.backButton}
                />
              )}
              <Title style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
                My Profile
              </Title>
            </View>
            <IconButton
              icon="cog"
              size={24}
              iconColor={theme.colors.onSurfaceVariant}
              onPress={() => setActiveTab('settings')}
            />
          </View>
          
          {/* Tab Navigation */}
          <View style={styles.tabContainer}>
            {[
              { key: 'overview', label: 'Overview', icon: 'account' },
              { key: 'edit', label: 'Edit', icon: 'pencil' },
              { key: 'settings', label: 'Settings', icon: 'cog' }
            ].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tab,
                  activeTab === tab.key && styles.activeTab
                ]}
                onPress={() => setActiveTab(tab.key)}
              >
                <IconButton
                  icon={tab.icon}
                  size={20}
                  iconColor={activeTab === tab.key ? theme.colors.primary : theme.colors.onSurfaceVariant}
                />
                <Text style={[
                  styles.tabLabel,
                  { color: activeTab === tab.key ? theme.colors.primary : theme.colors.onSurfaceVariant }
                ]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* Content */}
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
        {renderContent()}
      </ScrollView>
    </View>
  );
};

export default ProfileScreen;
