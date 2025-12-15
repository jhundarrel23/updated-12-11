// ProfileView.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { 
  Avatar,
  IconButton
} from 'react-native-paper';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

const ProfileView = ({ 
  profileData
}) => {
  const getInitials = () => {
    const first = profileData?.fname?.[0] || profileData?.firstName?.[0] || '';
    const last = profileData?.lname?.[0] || profileData?.lastName?.[0] || '';
    return (first + last).toUpperCase() || 'U';
  };

  const getFullName = () => {
    if (profileData?.full_name) return profileData.full_name;
    const first = profileData?.fname || profileData?.firstName || '';
    const middle = profileData?.mname || '';
    const last = profileData?.lname || profileData?.lastName || '';
    return `${first} ${middle} ${last}`.replace(/\s+/g, ' ').trim() || 'User';
  };

  const formatDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const InfoRow = ({ iconName, label, value }) => {
    if (!value) return null;
    
    return (
      <View style={styles.infoRow}>
        <View style={styles.iconContainer}>
          <IconButton 
            icon={iconName} 
            size={20} 
            iconColor={COLORS.primary}
            style={styles.infoIcon}
          />
        </View>
        <View style={styles.infoContent}>
          <Text style={styles.infoLabel}>{label}</Text>
          <Text style={styles.infoValue}>{value}</Text>
        </View>
      </View>
    );
  };

  const getSectorName = () => {
    return profileData?.coordinator_detail?.sector?.sector_name || 
           profileData?.sector?.sector_name || 
           profileData?.location;
  };

  const getAssignedDate = () => {
    const assignedAt = profileData?.coordinator_detail?.assigned_at || 
                       profileData?.coordinatorDetail?.assigned_at;
    return formatDate(assignedAt);
  };

  return (
    <ScrollView 
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header with Avatar */}
      <View style={styles.header}>
        <Avatar.Text 
          size={120} 
          label={getInitials()}
          style={styles.avatar}
        />
        <Text style={styles.userName}>{getFullName()}</Text>
        {getSectorName() && (
          <View style={styles.locationContainer}>
            <Text style={styles.userLocation}>{getSectorName()}</Text>
          </View>
        )}
      </View>

      <View style={styles.contentContainer}>
        {/* Contact Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          
          <InfoRow 
            iconName="email-outline"
            label="Email"
            value={profileData?.email}
          />
          
          <InfoRow 
            iconName="account-outline"
            label="Username"
            value={profileData?.username}
          />
          
          <InfoRow 
            iconName="briefcase-outline"
            label="Role"
            value={profileData?.role}
          />
          
          <InfoRow 
            iconName="map-marker-outline"
            label="Sector"
            value={getSectorName()}
          />
        </View>

        {/* Personal Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          
          <View style={styles.detailsGrid}>
            {profileData?.fname && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>First Name</Text>
                <Text style={styles.detailValue}>{profileData.fname}</Text>
              </View>
            )}
            
            {profileData?.mname && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Middle Name</Text>
                <Text style={styles.detailValue}>{profileData.mname}</Text>
              </View>
            )}
          </View>

          <View style={styles.detailsGrid}>
            {profileData?.lname && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Last Name</Text>
                <Text style={styles.detailValue}>{profileData.lname}</Text>
              </View>
            )}
            
            {profileData?.extension_name && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Extension</Text>
                <Text style={styles.detailValue}>{profileData.extension_name}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Account Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Information</Text>
          
          <View style={styles.detailsGrid}>
            {profileData?.status && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Status</Text>
                <Text style={[styles.detailValue, styles.statusText]}>
                  {profileData.status.charAt(0).toUpperCase() + profileData.status.slice(1)}
                </Text>
              </View>
            )}
            
            {profileData?.created_at && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Member Since</Text>
                <Text style={styles.detailValue}>{formatDate(profileData.created_at)}</Text>
              </View>
            )}
          </View>

          {getAssignedDate() && (
            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Assigned Date</Text>
                <Text style={styles.detailValue}>{getAssignedDate()}</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray50,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING['3xl'],
    alignItems: 'center',
    borderBottomLeftRadius: RADIUS['3xl'],
    borderBottomRightRadius: RADIUS['3xl'],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  avatar: {
    backgroundColor: COLORS.primary,
    marginBottom: SPACING.md,
  },
  userName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  userLocation: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contentContainer: {
    marginTop: -SPACING['2xl'],
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h5,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.gray50,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  infoIcon: {
    margin: 0,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
    marginBottom: 2,
    fontSize: 12,
  },
  infoValue: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  detailItem: {
    flex: 1,
    backgroundColor: COLORS.gray50,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  detailLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
    fontSize: 12,
  },
  detailValue: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  statusText: {
    textTransform: 'capitalize',
  },
});

export default ProfileView;