// src/dashboard/screens/pending/EnrollmentDetailsScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Alert,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import {
  useTheme,
  Text,
  Card,
  Chip,
  ActivityIndicator,
  Button,
  Divider,
  Portal,
  Dialog,
  TextInput,
  Surface,
  Avatar,
  Badge,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axiosInstance from '../../../api/axiosInstance';

const { width } = Dimensions.get('window');

const EnrollmentDetailsScreen = ({ 
  route, 
  onNavigateBack, 
  user 
}) => {
  const theme = useTheme();
  const { enrollmentId } = route?.params || {};
  
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [activeTab, setActiveTab] = useState('personal');

  // Fetch enrollment details
  const fetchEnrollmentDetails = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const { data } = await axiosInstance.get(`/api/rsbsa/enrollments/${enrollmentId}/details`);
      setEnrollment(data?.data || data);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Unable to load enrollment details.';
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (enrollmentId) {
      fetchEnrollmentDetails();
    }
  }, [enrollmentId]);

  // Complete interview handler
  const handleCompleteInterview = async () => {
    Alert.alert(
      'Verify Interview',
      'Are you sure you want to verify this interview as complete?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify',
          style: 'default',
          onPress: async () => {
            setIsProcessing(true);
            try {
              const response = await axiosInstance.post(
                `/api/rsbsa/enrollments/${enrollmentId}/interview/complete`
              );

              Alert.alert(
                'Success',
                response.data?.message || 'Interview verified successfully!',
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      fetchEnrollmentDetails(true);
                    },
                  },
                ]
              );
            } catch (error) {
              const errorMessage =
                error.response?.data?.message ||
                error.response?.data?.error ||
                'Failed to complete interview. Please try again.';
              Alert.alert('Error', errorMessage);
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ]
    );
  };

  // Reject application handler
  const handleRejectApplication = async () => {
    if (!rejectionReason.trim()) {
      Alert.alert('Required', 'Please provide a reason for rejection.');
      return;
    }

    setIsProcessing(true);
    try {
      const response = await axiosInstance.post(
        `/api/rsbsa/enrollments/${enrollmentId}/reject`,
        { reason: rejectionReason }
      );

      setShowRejectDialog(false);
      setRejectionReason('');

      Alert.alert(
        'Success',
        response.data?.message || 'Application rejected successfully',
        [
          {
            text: 'OK',
            onPress: () => {
              fetchEnrollmentDetails(true);
            },
          },
        ]
      );
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Failed to reject application. Please try again.';
      Alert.alert('Error', errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  // Helper functions
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getFullName = () => {
    const user = enrollment?.user;
    if (!user) return 'N/A';
    return [user.fname, user.mname, user.lname, user.extension_name]
      .filter(Boolean)
      .join(' ');
  };

  const getInitials = () => {
    const user = enrollment?.user;
    return `${user?.fname?.[0] || ''}${user?.lname?.[0] || ''}`;
  };

  const getLivelihoodLabel = (categoryId) => {
    const types = {
      1: 'Farmer',
      2: 'Farm Worker',
      3: 'Fisherfolk',
      4: 'Agri-Youth',
    };
    return types[categoryId] || 'Unknown';
  };

  const canVerify = enrollment && !enrollment.interview_completed_at;
  const canReject = enrollment && enrollment.application_status === 'pending';

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Surface style={styles.compactHeader} elevation={1}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={onNavigateBack} style={styles.backButton}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#1f2937" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Loading...</Text>
          </View>
        </Surface>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading enrollment details...
          </Text>
        </View>
      </View>
    );
  }

  if (error || !enrollment) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Surface style={styles.compactHeader} elevation={1}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={onNavigateBack} style={styles.backButton}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#1f2937" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Error</Text>
          </View>
        </Surface>
        <View style={styles.loadingContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            {error || 'Enrollment not found'}
          </Text>
          <Button mode="contained" onPress={() => fetchEnrollmentDetails()} style={{ marginTop: 16 }}>
            Retry
          </Button>
        </View>
      </View>
    );
  }

  const userInfo = enrollment.user || {};
  const beneficiary = enrollment.beneficiary_detail || {};
  const farmProfile = enrollment.farm_profile || {};
  const farmParcels = farmProfile.farm_parcels || [];
  const totalArea = farmParcels.reduce((sum, p) => sum + parseFloat(p.total_farm_area || 0), 0);

  return (
    <View style={[styles.container, { backgroundColor: '#f8fafc' }]}>
      {/* Compact Modern Header */}
      <Surface style={styles.compactHeader} elevation={1}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={onNavigateBack} style={styles.backButton}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#1f2937" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Enrollment Details</Text>
              <Text style={styles.headerSubtitle}>Application Review</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              onPress={() => fetchEnrollmentDetails(true)} 
              style={styles.iconButton}
              disabled={refreshing}
            >
              <MaterialCommunityIcons name="refresh" size={20} color="#64748b" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}>
              <MaterialCommunityIcons name="dots-vertical" size={20} color="#64748b" />
            </TouchableOpacity>
          </View>
        </View>
      </Surface>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchEnrollmentDetails(true)}
            colors={[theme.colors.primary]}
          />
        }
      >
        {/* Compact Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <Avatar.Text 
              size={64} 
              label={getInitials()} 
              style={{ backgroundColor: theme.colors.primary }}
            />
            <View style={styles.heroInfo}>
              <Text style={styles.applicantName}>{getFullName()}</Text>
              <Text style={styles.refCode}>{enrollment.application_reference_code || 'N/A'}</Text>
              {beneficiary.system_generated_rsbsa_number && (
                <Chip 
                  icon="identifier" 
                  compact 
                  style={styles.rsbsaChip}
                  textStyle={styles.rsbsaChipText}
                >
                  {beneficiary.system_generated_rsbsa_number}
                </Chip>
              )}
            </View>
          </View>

          {/* Status Badges */}
          <View style={styles.statusRow}>
            <Chip 
              icon="briefcase" 
              compact
              style={styles.categoryChip}
              textStyle={{ fontSize: 12 }}
            >
              {getLivelihoodLabel(farmProfile.livelihood_category_id)}
            </Chip>
            <Chip 
              icon="file-document" 
              compact
              style={styles.typeChip}
              textStyle={{ fontSize: 12 }}
            >
              {enrollment.enrollment_type?.toUpperCase()}
            </Chip>
            {enrollment.interview_completed_at ? (
              <Chip
                icon="check-circle"
                compact
                style={styles.verifiedChip}
                textStyle={{ color: '#166534', fontSize: 12 }}
              >
                Verified
              </Chip>
            ) : (
              <Chip
                icon="clock-outline"
                compact
                style={styles.pendingChip}
                textStyle={{ color: '#92400e', fontSize: 12 }}
              >
                Pending
              </Chip>
            )}
          </View>
        </View>

        {/* Compact Stats */}
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <MaterialCommunityIcons name="calendar" size={24} color={theme.colors.primary} />
            <Text style={styles.statValue}>{enrollment.enrollment_year?.toString() || 'N/A'}</Text>
            <Text style={styles.statLabel}>Year</Text>
          </View>
          <View style={styles.statBox}>
            <MaterialCommunityIcons name="land-fields" size={24} color={theme.colors.primary} />
            <Text style={styles.statValue}>{totalArea.toFixed(1)} ha</Text>
            <Text style={styles.statLabel}>Total Area</Text>
          </View>
          <View style={styles.statBox}>
            <MaterialCommunityIcons name="map-marker" size={24} color={theme.colors.primary} />
            <Text style={styles.statValue}>{farmParcels.length}</Text>
            <Text style={styles.statLabel}>Parcels</Text>
          </View>
        </View>

        {/* Modern Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'personal' && styles.tabActive]}
            onPress={() => setActiveTab('personal')}
          >
            <MaterialCommunityIcons 
              name="account" 
              size={20} 
              color={activeTab === 'personal' ? theme.colors.primary : '#64748b'}
            />
            <Text style={[styles.tabText, activeTab === 'personal' && styles.tabTextActive]}>
              Personal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'contact' && styles.tabActive]}
            onPress={() => setActiveTab('contact')}
          >
            <MaterialCommunityIcons 
              name="phone" 
              size={20} 
              color={activeTab === 'contact' ? theme.colors.primary : '#64748b'}
            />
            <Text style={[styles.tabText, activeTab === 'contact' && styles.tabTextActive]}>
              Contact
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'farm' && styles.tabActive]}
            onPress={() => setActiveTab('farm')}
          >
            <MaterialCommunityIcons 
              name="leaf" 
              size={20} 
              color={activeTab === 'farm' ? theme.colors.primary : '#64748b'}
            />
            <Text style={[styles.tabText, activeTab === 'farm' && styles.tabTextActive]}>
              Farm
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.contentContainer}>
          {activeTab === 'personal' && (
            <>
              <InfoSection title="Personal Information" icon="account">
                <InfoGrid>
                  <InfoItem label="Date of Birth" value={formatDate(beneficiary.birth_date)} />
                  <InfoItem label="Place of Birth" value={beneficiary.place_of_birth} />
                  <InfoItem label="Sex" value={beneficiary.sex?.toUpperCase()} />
                  <InfoItem label="Civil Status" value={beneficiary.civil_status?.toUpperCase()} />
                  {beneficiary.civil_status === 'married' && (
                    <InfoItem label="Spouse" value={beneficiary.name_of_spouse} fullWidth />
                  )}
                  <InfoItem label="Education" value={beneficiary.highest_education} />
                  <InfoItem label="Religion" value={beneficiary.religion} />
                </InfoGrid>
              </InfoSection>

              <InfoSection title="Address" icon="map-marker">
                <InfoGrid>
                  <InfoItem label="Barangay" value={beneficiary.barangay} />
                  <InfoItem label="Municipality" value={beneficiary.municipality} />
                  <InfoItem label="Province" value={beneficiary.province} />
                  <InfoItem label="Region" value={beneficiary.region} />
                </InfoGrid>
              </InfoSection>

              <InfoSection title="Status & Memberships" icon="shield-account">
                <View style={styles.badgeGrid}>
                  <StatusBadge label="PWD" active={beneficiary.is_pwd} />
                  <StatusBadge label="Household Head" active={beneficiary.is_household_head} />
                  <StatusBadge label="Gov't ID" active={beneficiary.has_government_id === 'yes'} />
                  <StatusBadge label="Association" active={beneficiary.is_association_member === 'yes'} />
                </View>
                {beneficiary.has_government_id === 'yes' && (
                  <View style={styles.additionalInfo}>
                    <InfoItem label="ID Type" value={beneficiary.gov_id_type} />
                    <InfoItem label="ID Number" value={beneficiary.gov_id_number} />
                  </View>
                )}
                {beneficiary.is_association_member === 'yes' && beneficiary.association_name && (
                  <View style={styles.additionalInfo}>
                    <InfoItem label="Association" value={beneficiary.association_name} fullWidth />
                  </View>
                )}
              </InfoSection>
            </>
          )}

          {activeTab === 'contact' && (
            <>
              <InfoSection title="Contact Information" icon="phone">
                <InfoGrid>
                  <InfoItem label="Phone" value={userInfo.phone_number} />
                  <InfoItem label="Contact" value={beneficiary.contact_number} />
                  <InfoItem label="Emergency" value={beneficiary.emergency_contact_number} fullWidth />
                  <InfoItem label="Email" value={userInfo.email} fullWidth />
                </InfoGrid>
              </InfoSection>

              <InfoSection title="Enrollment Details" icon="clipboard-text">
                <InfoGrid>
                  <InfoItem label="Enrollment Year" value={enrollment.enrollment_year?.toString()} />
                  <InfoItem label="Application Date" value={formatDate(enrollment.created_at)} />
                  <InfoItem
                    label="Interview Verified"
                    value={formatDateTime(enrollment.interview_completed_at)}
                    fullWidth
                  />
                </InfoGrid>
              </InfoSection>
            </>
          )}

          {activeTab === 'farm' && (
            <InfoSection title="Farm Parcels" icon="land-plots">
              {farmParcels.length === 0 ? (
                <Text style={styles.emptyText}>No farm parcels available</Text>
              ) : (
                farmParcels.map((parcel, index) => (
                  <Card key={parcel.id || index} style={styles.parcelCard} mode="outlined">
                    <Card.Content>
                      <View style={styles.parcelHeader}>
                        <View style={styles.parcelTitle}>
                          <Badge size={24} style={{ backgroundColor: theme.colors.primary }}>
                            {parcel.parcel_number || index + 1}
                          </Badge>
                          <Text style={styles.parcelText}>
                            Parcel #{parcel.parcel_number || index + 1}
                          </Text>
                        </View>
                        <Chip compact>{parcel.total_farm_area || 0} ha</Chip>
                      </View>
                      
                      <Divider style={styles.parcelDivider} />
                      
                      <InfoGrid compact>
                        <InfoItem label="Location" value={parcel.barangay} small />
                        <InfoItem 
                          label="Tenure" 
                          value={parcel.tenure_type?.replace(/_/g, ' ')} 
                          small 
                        />
                        <InfoItem 
                          label="Document" 
                          value={parcel.ownership_document_type?.replace(/_/g, ' ')} 
                          small 
                          fullWidth 
                        />
                        {parcel.landowner_name && (
                          <InfoItem label="Landowner" value={parcel.landowner_name} small fullWidth />
                        )}
                      </InfoGrid>

                      {parcel.parcel_commodities && parcel.parcel_commodities.length > 0 && (
                        <View style={styles.commoditiesSection}>
                          <Text style={styles.commoditiesTitle}>Commodities</Text>
                          {parcel.parcel_commodities.map((commodity, idx) => (
                            <View key={commodity.id || idx} style={styles.commodityRow}>
                              <Text style={styles.commodityName}>
                                {commodity.commodity?.commodity_name || 'Unknown'}
                              </Text>
                              <View style={styles.commodityDetails}>
                                <Chip compact icon="ruler" style={styles.commodityChip}>
                                  {commodity.size_hectares || 0} ha
                                </Chip>
                                {commodity.number_of_heads && (
                                  <Chip compact icon="horse" style={styles.commodityChip}>
                                    {commodity.number_of_heads} heads
                                  </Chip>
                                )}
                                {commodity.is_organic_practitioner && (
                                  <Chip 
                                    compact 
                                    icon="leaf" 
                                    style={styles.organicChip}
                                    textStyle={{ color: '#166534' }}
                                  >
                                    Organic
                                  </Chip>
                                )}
                              </View>
                            </View>
                          ))}
                        </View>
                      )}
                    </Card.Content>
                  </Card>
                ))
              )}
            </InfoSection>
          )}
        </View>
      </ScrollView>

      {/* Floating Action Bar */}
      <Surface style={styles.floatingActions} elevation={4}>
        {canReject && (
          <Button
            mode="outlined"
            icon="close-circle-outline"
            onPress={() => setShowRejectDialog(true)}
            disabled={isProcessing}
            style={styles.rejectButton}
            textColor={theme.colors.error}
            contentStyle={styles.buttonContent}
          >
            Reject
          </Button>
        )}
        {canVerify && (
          <Button
            mode="contained"
            icon="check-circle"
            onPress={handleCompleteInterview}
            disabled={isProcessing}
            loading={isProcessing}
            style={styles.verifyButton}
            contentStyle={styles.buttonContent}
          >
            Verify Interview
          </Button>
        )}
        {enrollment.interview_completed_at && (
          <Button
            mode="contained"
            icon="shield-check"
            disabled
            style={[styles.fullWidthButton, { backgroundColor: '#10b981' }]}
            contentStyle={styles.buttonContent}
          >
            Interview Verified
          </Button>
        )}
      </Surface>

      {/* Reject Dialog */}
      <Portal>
        <Dialog 
          visible={showRejectDialog} 
          onDismiss={() => setShowRejectDialog(false)}
          style={styles.dialog}
        >
          <Dialog.Icon icon="alert-circle" size={48} />
          <Dialog.Title style={styles.dialogTitle}>Reject Application?</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>
              This action cannot be undone. Please provide a reason for rejection.
            </Text>
            <TextInput
              label="Rejection Reason"
              value={rejectionReason}
              onChangeText={setRejectionReason}
              mode="outlined"
              multiline
              numberOfLines={4}
              placeholder="Enter rejection reason..."
              style={styles.textInput}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowRejectDialog(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button
              onPress={handleRejectApplication}
              loading={isProcessing}
              disabled={isProcessing || !rejectionReason.trim()}
              textColor={theme.colors.error}
            >
              Reject
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

// Helper Components
const InfoSection = ({ title, icon, children }) => (
  <Card style={styles.infoCard} mode="elevated">
    <Card.Content>
      <View style={styles.sectionHeader}>
        <MaterialCommunityIcons name={icon} size={22} color="#6366f1" />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </Card.Content>
  </Card>
);

const InfoGrid = ({ children, compact }) => (
  <View style={[styles.infoGrid, compact && styles.infoGridCompact]}>
    {children}
  </View>
);

const InfoItem = ({ label, value, small, fullWidth }) => (
  <View style={[styles.infoItem, fullWidth && styles.infoItemFull]}>
    <Text style={[styles.infoLabel, small && styles.infoLabelSmall]}>
      {label}
    </Text>
    <Text style={[styles.infoValue, small && styles.infoValueSmall]}>
      {value || 'N/A'}
    </Text>
  </View>
);

const StatusBadge = ({ label, active }) => (
  <Chip
    icon={active ? "check-circle" : "close-circle"}
    style={[
      styles.statusBadge,
      { backgroundColor: active ? '#dcfce7' : '#f1f5f9' }
    ]}
    textStyle={{ 
      color: active ? '#166534' : '#64748b',
      fontSize: 12 
    }}
    compact
  >
    {label}
  </Chip>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  compactHeader: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 12,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 12,
  },
  heroCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  heroInfo: {
    flex: 1,
    marginLeft: 16,
  },
  applicantName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  refCode: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
  },
  rsbsaChip: {
    alignSelf: 'flex-start',
    height: 28,
    backgroundColor: '#ede9fe',
  },
  rsbsaChipText: {
    fontSize: 11,
    color: '#5b21b6',
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    height: 28,
    backgroundColor: '#dbeafe',
  },
  typeChip: {
    height: 28,
    backgroundColor: '#fef3c7',
  },
  verifiedChip: {
    height: 28,
    backgroundColor: '#dcfce7',
  },
  pendingChip: {
    height: 28,
    backgroundColor: '#fef3c7',
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#3b82f6',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  infoCard: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  infoGridCompact: {
    gap: 12,
  },
  infoItem: {
    width: '47%',
  },
  infoItemFull: {
    width: '100%',
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
    fontWeight: '500',
  },
  infoLabelSmall: {
    fontSize: 11,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  infoValueSmall: {
    fontSize: 13,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statusBadge: {
    height: 28,
  },
  additionalInfo: {
    marginTop: 12,
    gap: 12,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    paddingVertical: 20,
    fontSize: 14,
  },
  parcelCard: {
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  parcelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  parcelTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  parcelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  parcelDivider: {
    marginBottom: 12,
  },
  commoditiesSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  commoditiesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  commodityRow: {
    marginBottom: 12,
  },
  commodityName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  commodityDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  commodityChip: {
    height: 26,
  },
  organicChip: {
    height: 26,
    backgroundColor: '#dcfce7',
  },
  floatingActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    flexDirection: 'row',
    gap: 12,
  },
  rejectButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  verifyButton: {
    flex: 2,
    borderRadius: 12,
  },
  fullWidthButton: {
    flex: 1,
    borderRadius: 12,
  },
  buttonContent: {
    height: 48,
  },
  dialog: {
    borderRadius: 20,
  },
  dialogTitle: {
    textAlign: 'center',
    fontSize: 20,
  },
  dialogText: {
    marginBottom: 16,
    textAlign: 'center',
    color: '#64748b',
  },
  textInput: {
    marginTop: 8,
  },
});

export default EnrollmentDetailsScreen;