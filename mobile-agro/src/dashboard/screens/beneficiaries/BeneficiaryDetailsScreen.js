// src/dashboard/screens/beneficiaries/BeneficiaryDetailsScreen.js
import React from 'react';
import { View, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { 
  useTheme, 
  Text, 
  Card, 
  Chip, 
  Divider,
  Avatar,
  Surface,
  ActivityIndicator,
  Button,
  Icon
} from 'react-native-paper';
import { useBeneficiaryDetails } from './hooks/useBeneficiaries';
import Header from './components/Header'; // Import reusable Header

/**
 * Format date string to readable format
 */
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  } catch (error) {
    return 'N/A';
  }
};

/**
 * Redesigned Beneficiary Details Screen
 * Clean, organized layout with proper spacing
 */
const BeneficiaryDetailsScreen = ({ beneficiaryId, onNavigateBack }) => {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  
  const isSmallScreen = width < 360;
  const { beneficiary, loading, error, refetch } = useBeneficiaryDetails(beneficiaryId);

  // Loading State
  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header title="Beneficiary Details" onBack={onNavigateBack} />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading details...
          </Text>
        </View>
      </View>
    );
  }

  // Error State
  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header title="Beneficiary Details" onBack={onNavigateBack} />
        <View style={styles.centerContainer}>
          <Icon source="alert-circle-outline" size={64} color={theme.colors.error} />
          <Text variant="titleMedium" style={[styles.errorText, { color: theme.colors.error }]}>
            {error}
          </Text>
          <Button mode="outlined" onPress={refetch} icon="refresh">
            Try Again
          </Button>
        </View>
      </View>
    );
  }

  if (!beneficiary) return null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Reusable Header Component */}
      <Header title="Beneficiary Details" onBack={onNavigateBack} />

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header Card */}
        <Surface style={[styles.profileCard, { backgroundColor: theme.colors.elevation.level2 }]} elevation={2}>
          <View style={styles.profileContent}>
            <Avatar.Text 
              size={72} 
              label={beneficiary.name?.substring(0, 2).toUpperCase() || 'NA'}
              style={{ backgroundColor: theme.colors.primary }}
            />
            <View style={styles.profileInfo}>
              <Text variant="headlineSmall" style={[styles.profileName, { color: theme.colors.onSurface }]}>
                {beneficiary.name}
              </Text>
              <View style={styles.profileMeta}>
                <Icon source="badge-account-outline" size={16} color={theme.colors.onSurfaceVariant} />
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 4 }}>
                  {beneficiary.rsbsaNumber || 'No RSBSA Number'}
                </Text>
              </View>
            </View>
          </View>
          
          {/* Status Badges Row */}
          <View style={styles.badgesRow}>
            <Chip 
              icon={beneficiary.status?.toLowerCase() === 'approved' ? 'check-circle' : 'clock-outline'}
              mode="flat"
              style={[
                styles.statusBadge,
                { backgroundColor: beneficiary.status?.toLowerCase() === 'approved' 
                    ? theme.colors.tertiaryContainer 
                    : theme.colors.errorContainer 
                }
              ]}
              textStyle={{ 
                color: beneficiary.status?.toLowerCase() === 'approved'
                  ? theme.colors.onTertiaryContainer
                  : theme.colors.onErrorContainer,
                fontSize: 12,
                fontWeight: '600'
              }}
              compact
            >
              {beneficiary.status || 'Unknown'}
            </Chip>
            
            {beneficiary.isPwd && (
              <Chip 
                icon="wheelchair-accessibility" 
                mode="outlined" 
                style={styles.badge}
                textStyle={styles.badgeText}
                compact
              >
                PWD
              </Chip>
            )}
            
            {beneficiary.is4ps && (
              <Chip 
                icon="hand-heart" 
                mode="outlined" 
                style={styles.badge}
                textStyle={styles.badgeText}
                compact
              >
                4Ps
              </Chip>
            )}
          </View>
        </Surface>

       {/* Quick Stats Grid */}
          <View style={styles.statsGrid}>
            <StatCard 
              icon="map-marker" 
              label="Barangay" 
              value={`${beneficiary.houseNo || ''} ${beneficiary.street || ''} ${beneficiary.streetPurokBarangay || ''} ${beneficiary.barangay || ''}`}
              color={theme.colors.primary}
              bgColor={theme.colors.primaryContainer}
            />
            
            <StatCard 
              icon="land-fields" 
              label="Farm Area" 
              value={`${beneficiary.farmArea || 0} ha`}
              color={theme.colors.secondary}
              bgColor={theme.colors.secondaryContainer}
            />
            
            <StatCard 
              icon="sprout" 
              label="Commodities" 
              value={beneficiary.commodities?.length || 0}
              color={theme.colors.tertiary}
              bgColor={theme.colors.tertiaryContainer}
            />
          </View>


        {/* Section: Personal Information */}
        <SectionCard title="Personal Information" icon="account-outline" theme={theme}>
          <InfoRow icon="gender-male-female" label="Sex" value={beneficiary.sex || 'N/A'} theme={theme} />
          <Divider style={styles.infoRowDivider} />
          <InfoRow icon="cake-variant" label="Birth Date" value={formatDate(beneficiary.birthDate)} theme={theme} />
          <Divider style={styles.infoRowDivider} />
          <InfoRow icon="heart-outline" label="Civil Status" value={beneficiary.civilStatus || 'N/A'} theme={theme} />
          <Divider style={styles.infoRowDivider} />
          <InfoRow icon="phone-outline" label="Contact" value={beneficiary.contactNo || 'N/A'} theme={theme} />
          <Divider style={styles.infoRowDivider} />
          <InfoRow icon="email-outline" label="Email" value={beneficiary.email || 'N/A'} theme={theme} />
          
          {beneficiary.isIndigenous && (
            <>
              <Divider style={styles.infoRowDivider} />
              <InfoRow 
                icon="account-group" 
                label="Indigenous Group" 
                value={beneficiary.indigenousGroup || 'Yes'} 
                theme={theme}
                valueColor={theme.colors.tertiary}
              />
            </>
          )}
        </SectionCard>

        {/* Section: RSBSA Information */}
        <SectionCard title="RSBSA Information" icon="file-document-outline" theme={theme}>
          <InfoRow 
            icon="barcode" 
            label="RSBSA Number" 
            value={beneficiary.rsbsaNumber || 'Not Assigned'} 
            theme={theme}
            valueWeight="bold"
          />
          <Divider style={styles.infoRowDivider} />
          <InfoRow 
            icon="identifier" 
            label="System Number" 
            value={beneficiary.systemGeneratedRsbaNumber || 'N/A'} 
            theme={theme} 
          />
          {beneficiary.user_status && (
            <>
              <Divider style={styles.infoRowDivider} />
              <InfoRow 
                icon="account-check-outline" 
                label="Account Status" 
                value={beneficiary.user_status} 
                theme={theme}
                valueColor={beneficiary.is_inactive ? theme.colors.error : theme.colors.primary}
                valueWeight="bold"
              />
            </>
          )}
        </SectionCard>

        {/* Section: Address Information */}
        <SectionCard title="Address Information" icon="map-marker-radius-outline" theme={theme}>
          <InfoRow 
            icon="home-outline" 
            label="Complete Address" 
            value={
              [
                beneficiary.houseNo,
                beneficiary.street,
                beneficiary.streetPurokBarangay,
                beneficiary.barangay
              ]
              .filter(Boolean)
              .join(', ') || 'N/A'
            }
            theme={theme} 
          />
          <Divider style={styles.infoRowDivider} />
          <InfoRow icon="city" label="Municipality" value={beneficiary.municipality || 'N/A'} theme={theme} />
          <Divider style={styles.infoRowDivider} />
          <InfoRow icon="map" label="Province" value={beneficiary.province || 'N/A'} theme={theme} />
          <Divider style={styles.infoRowDivider} />
          <InfoRow icon="earth" label="Region" value={beneficiary.region || 'N/A'} theme={theme} />
        </SectionCard>

        {/* Section: Farm Information */}
        <SectionCard title="Farm Information" icon="tractor" theme={theme}>
          <InfoRow 
            icon="land-fields" 
            label="Total Farm Area" 
            value={`${beneficiary.farmArea || 0} hectares`} 
            theme={theme}
            valueWeight="bold"
          />
        </SectionCard>

        {/* Section: Commodities */}
        {beneficiary.commodities && beneficiary.commodities.length > 0 && (
          <SectionCard 
            title={`Commodities (${beneficiary.commodities.length})`} 
            icon="sprout-outline" 
            theme={theme}
          >
            {beneficiary.commodities.map((commodity, index) => (
              <View key={index}>
                {index > 0 && <Divider style={styles.commodityDivider} />}
                <View style={styles.commodityItem}>
                  <View style={styles.commodityHeader}>
                    <Icon source="leaf" size={20} color={theme.colors.primary} />
                    <View style={styles.commodityTitleArea}>
                      <Text variant="titleSmall" style={{ color: theme.colors.onSurface, fontWeight: '600' }}>
                        {commodity.name}
                      </Text>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                        {commodity.category}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.commodityMeta}>
                    {commodity.parcelArea > 0 && (
                      <Chip 
                        icon="map" 
                        style={styles.metaChip} 
                        textStyle={styles.metaChipText}
                        compact
                      >
                        {Number(commodity.parcelArea).toFixed(2)} ha
                      </Chip>
                    )}
                    {commodity.numberOfHeads > 0 && (
                      <Chip 
                        icon="cow" 
                        style={styles.metaChip} 
                        textStyle={styles.metaChipText}
                        compact
                      >
                        {commodity.numberOfHeads} heads
                      </Chip>
                    )}
                  </View>
                </View>
              </View>
            ))}
          </SectionCard>
        )}

        {/* Section: Record Information */}
        {(beneficiary.createdAt || beneficiary.updatedAt) && (
          <SectionCard title="Record Information" icon="clock-outline" theme={theme}>
            {beneficiary.createdAt && (
              <InfoRow 
                icon="calendar-plus" 
                label="Created At" 
                value={formatDate(beneficiary.createdAt)} 
                theme={theme} 
              />
            )}
            {beneficiary.updatedAt && (
              <>
                <Divider style={styles.infoRowDivider} />
                <InfoRow 
                  icon="calendar-edit" 
                  label="Last Updated" 
                  value={formatDate(beneficiary.updatedAt)} 
                  theme={theme} 
                />
              </>
            )}
          </SectionCard>
        )}
      </ScrollView>
    </View>
  );
};

// Stat Card Component
const StatCard = ({ icon, label, value, color, bgColor }) => (
  <Surface style={[styles.statCard, { backgroundColor: bgColor }]} elevation={1}>
    <Icon source={icon} size={24} color={color} />
    <Text variant="labelSmall" style={[styles.statLabel, { color }]}>
      {label}
    </Text>
    <Text variant="titleMedium" style={[styles.statValue, { color }]}>
      {value}
    </Text>
  </Surface>
);

// Section Card Component
const SectionCard = ({ title, icon, children, theme }) => (
  <Card style={styles.sectionCard} mode="contained">
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <Icon source={icon} size={20} color={theme.colors.primary} />
        <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
          {title}
        </Text>
      </View>
    </View>
    <Card.Content style={styles.sectionContent}>
      {children}
    </Card.Content>
  </Card>
);

// Info Row Component
const InfoRow = ({ icon, label, value, theme, valueColor, valueWeight }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoLeft}>
      <Icon source={icon} size={18} color={theme.colors.onSurfaceVariant} />
      <Text 
        variant="bodyMedium" 
        style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </View>
    <Text 
      variant="bodyMedium" 
      style={[
        styles.infoValue, 
        { 
          color: valueColor || theme.colors.onSurface,
          fontWeight: valueWeight || '500'
        }
      ]}
      numberOfLines={3}
    >
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 16,
    textAlign: 'center',
  },

  // Profile Card
  profileCard: {
    margin: 16,
    marginTop: 12,
    padding: 20,
    borderRadius: 16,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  profileName: {
    fontWeight: 'bold',
    marginBottom: 6,
    lineHeight: 28,
  },
  profileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Badges Row
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  statusBadge: {
    height: 30,
    paddingHorizontal: 4,
  },
  badge: {
    height: 30,
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 12,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 90,
  },
  statLabel: {
    marginTop: 8,
    fontSize: 11,
    textAlign: 'center',
  },
  statValue: {
    marginTop: 4,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  // Section Cards
  sectionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontWeight: '600',
  },
  sectionContent: {
    paddingTop: 0,
    paddingBottom: 16,
  },

  // Info Rows
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
    gap: 16,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    minWidth: 0,
  },
  infoLabel: {
    marginLeft: 8,
    flex: 1,
  },
  infoValue: {
    textAlign: 'right',
    flex: 1,
    minWidth: 0,
  },
  infoRowDivider: {
    marginVertical: 0,
  },

  // Farm Types
  farmTypesContainer: {
    paddingTop: 12,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  farmTypeChip: {
    height: 28,
  },
  farmTypeText: {
    fontSize: 12,
  },

  // Commodities
  commodityDivider: {
    marginVertical: 16,
  },
  commodityItem: {
    paddingVertical: 8,
  },
  commodityHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  commodityTitleArea: {
    flex: 1,
  },
  commodityMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    height: 28,
  },
  metaChipText: {
    fontSize: 11,
  },
});

export default BeneficiaryDetailsScreen;