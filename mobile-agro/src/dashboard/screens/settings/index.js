// src/dashboard/screens/settings/index.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  ScrollView,
  StyleSheet,
  Alert
} from 'react-native';
import { 
  useTheme, 
  IconButton, 
  Text, 
  Card, 
  Button, 
  TextInput,
  ActivityIndicator,
  Divider
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axiosInstance from '../../../api/axiosInstance';

/**
 * Settings Screen
 * Shows app settings and preferences
 */
const SettingsScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [userProfile, setUserProfile] = useState(user);

  // Fetch user profile to ensure sector data is loaded
  useEffect(() => {
    const fetchUserProfile = async () => {
      // Only fetch if sector is missing but sector_id exists
      if (!userProfile?.sector && userProfile?.sector_id) {
        try {
          const response = await axiosInstance.get('/api/user/profile');
          if (response.data?.success && response.data?.data) {
            setUserProfile(response.data.data);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
          // Keep existing user data if fetch fails
        }
      }
    };

    fetchUserProfile();
  }, []);

  // Use userProfile if available, otherwise fall back to user prop
  const displayUser = userProfile || user;

  const handleChangePassword = async () => {
    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert('Error', 'New password must be at least 8 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New password and confirmation do not match');
      return;
    }

    if (currentPassword === newPassword) {
      Alert.alert('Error', 'New password cannot be the same as current password');
      return;
    }

    setLoading(true);
    try {
      const response = await axiosInstance.post('/api/coordinators/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });

      if (response.data.success) {
        Alert.alert(
          'Success',
          response.data.message || 'Password changed successfully',
          [
            {
              text: 'OK',
              onPress: () => {
                setShowChangePassword(false);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Failed to change password');
      }
    } catch (error) {
      console.error('Change password error:', error);
      
      let errorMessage = 'Failed to change password. Please try again.';
      
      if (error.response) {
        const { data, status } = error.response;
        
        if (status === 400) {
          errorMessage = data.message || 'Invalid request. Please check your current password.';
        } else if (status === 422) {
          // Validation errors
          const errors = data.errors || {};
          const errorMessages = Object.values(errors).flat();
          errorMessage = errorMessages.length > 0 
            ? errorMessages.join('\n') 
            : data.message || 'Validation failed';
        } else if (status === 401) {
          errorMessage = 'Session expired. Please login again.';
        } else {
          errorMessage = data.message || errorMessage;
        }
      } else if (error.isNetworkError) {
        errorMessage = 'Network error. Please check your connection.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      {canGoBack && (
        <View style={styles.headerBar}>
          <IconButton
            icon="arrow-left"
            size={24}
            onPress={onNavigateBack}
            iconColor={theme.colors.onSurface}
          />
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Settings
          </Text>
        </View>
      )}

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Account Settings Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons 
                name="account-cog" 
                size={24} 
                color={theme.colors.primary} 
              />
              <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>
                Account Settings
              </Text>
            </View>
            
            <Divider style={styles.divider} />
            
            {!showChangePassword ? (
              <View style={styles.section}>
                <View style={styles.settingItem}>
                  <View style={styles.settingInfo}>
                    <Text style={[styles.settingLabel, { color: theme.colors.onSurface }]}>
                      Change Password
                    </Text>
                    <Text style={[styles.settingDescription, { color: theme.colors.onSurfaceVariant }]}>
                      Update your account password
                    </Text>
                  </View>
                  <Button
                    mode="contained"
                    onPress={() => setShowChangePassword(true)}
                    style={styles.actionButton}
                  >
                    Change
                  </Button>
                </View>
              </View>
            ) : (
              <View style={styles.changePasswordForm}>
                <Text style={[styles.formTitle, { color: theme.colors.onSurface }]}>
                  Change Password
                </Text>
                
                <TextInput
                  label="Current Password"
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry={!showCurrentPassword}
                  mode="outlined"
                  style={styles.input}
                  right={
                    <TextInput.Icon
                      icon={showCurrentPassword ? "eye-off" : "eye"}
                      onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                    />
                  }
                />
                
                <TextInput
                  label="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNewPassword}
                  mode="outlined"
                  style={styles.input}
                  right={
                    <TextInput.Icon
                      icon={showNewPassword ? "eye-off" : "eye"}
                      onPress={() => setShowNewPassword(!showNewPassword)}
                    />
                  }
                  helperText="Must be at least 8 characters"
                />
                
                <TextInput
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  mode="outlined"
                  style={styles.input}
                  right={
                    <TextInput.Icon
                      icon={showConfirmPassword ? "eye-off" : "eye"}
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    />
                  }
                />
                
                <View style={styles.formActions}>
                  <Button
                    mode="outlined"
                    onPress={() => {
                      setShowChangePassword(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    disabled={loading}
                    style={styles.cancelButton}
                  >
                    Cancel
                  </Button>
                  <Button
                    mode="contained"
                    onPress={handleChangePassword}
                    disabled={loading}
                    loading={loading}
                    style={styles.submitButton}
                  >
                    {loading ? 'Changing...' : 'Change Password'}
                  </Button>
                </View>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* User Info Card */}
        {displayUser && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <View style={styles.cardHeader}>
                <MaterialCommunityIcons 
                  name="account" 
                  size={24} 
                  color={theme.colors.primary} 
                />
                <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>
                  Account Information
                </Text>
              </View>
              
              <Divider style={styles.divider} />
              
              <View style={styles.userInfo}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>
                    Name:
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
                    {displayUser.fname} {displayUser.mname ? displayUser.mname + ' ' : ''}{displayUser.lname}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>
                    Email:
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
                    {displayUser.email}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>
                    Username:
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
                    {displayUser.username}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>
                    Sector:
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
                    {displayUser.sector?.sector_name || 
                     displayUser.sector?.name || 
                     (displayUser.sector_id ? 'Not assigned' : 'Not assigned')}
                  </Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  card: {
    margin: 16,
    marginBottom: 8,
    elevation: 2,
    borderRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
  divider: {
    marginVertical: 12,
  },
  section: {
    marginTop: 8,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
  },
  actionButton: {
    minWidth: 100,
  },
  changePasswordForm: {
    marginTop: 8,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
  },
  submitButton: {
    flex: 1,
  },
  userInfo: {
    marginTop: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  infoValue: {
    fontSize: 14,
    flex: 2,
    textAlign: 'right',
  },
});

export default SettingsScreen;

