// ProfileHeader.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Avatar, useTheme } from 'react-native-paper';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

const ProfileHeader = ({ profileData, onEditPress }) => {
  const theme = useTheme();
  
  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const getRoleDisplay = (role) => {
    switch (role) {
      case 'coordinator':
        return 'Distribution Coordinator';
      case 'admin':
        return 'System Administrator';
      case 'beneficiary':
        return 'Program Beneficiary';
      default:
        return 'User';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.profileTop}>
        <View style={styles.avatarContainer}>
          <Avatar.Text 
            size={80} 
            label={getInitials(profileData?.name)}
            style={{ backgroundColor: theme.colors.primary }}
          />
        </View>
        
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>
            {profileData?.name || 'Unknown User'}
          </Text>
          <Text style={[styles.profileRole, { color: theme.colors.primary }]}>
            {getRoleDisplay(profileData?.role)}
          </Text>
          <View style={styles.profileLocation}>
            <Text style={styles.locationIcon}>📍</Text>
            <Text style={styles.locationText}>
              {profileData?.location || 'Location not set'}
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity 
        style={[styles.editButton, { backgroundColor: theme.colors.primary }]}
        onPress={onEditPress}
      >
        <Text style={styles.editButtonText}>Edit Profile</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING.lg,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  avatarContainer: {
    marginRight: SPACING.lg,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    fontWeight: '800',
    marginBottom: SPACING.xs,
  },
  profileRole: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  profileLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    marginRight: 4,
    fontSize: 12,
  },
  locationText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
  },
  editButton: {
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    alignSelf: 'flex-start',
  },
  editButtonText: {
    ...TYPOGRAPHY.smallBold,
    color: COLORS.white,
  },
});

export default ProfileHeader;
