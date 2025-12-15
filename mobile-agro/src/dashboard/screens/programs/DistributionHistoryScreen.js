// =====================================================
// FILE: src/dashboard/screens/programs/DistributionHistoryScreen.js
// ✅ REFACTORED: Clean navigation flow
// Beneficiary List → Beneficiary Detail → Item History Detail
// ✅ FIXED: Added proper margins between header and cards
// =====================================================

import React, { useState } from 'react';
import { Alert } from 'react-native';
import { 
  View, 
  ScrollView, 
  StyleSheet, 
  RefreshControl, 
  TouchableOpacity,
  Modal,
  Dimensions,
  Image
} from 'react-native';
import { 
  Text, 
  Card, 
  useTheme, 
  IconButton, 
  ActivityIndicator, 
  Chip,
  ProgressBar,
  Searchbar,
  Divider
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useProgramHistory from './hooks/useProgramHistory';
import ItemHistoryDetailScreen from './ItemHistoryDetailScreen';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DistributionHistoryScreen = ({ 
  programId, 
  programName,
  onNavigateBack,
  onNavigate // Add navigation prop
}) => {
  const theme = useTheme();
  const { data, loading, error, refetch } = useProgramHistory({ programId });
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };
  
  // Navigation state: List → Beneficiary → Item
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);

  // ===== Helper Functions =====
  const getStatusColor = (status) => {
    const colors = {
      distributed: '#10b981',
      delivered: '#10b981',
      out_for_delivery: '#f59e0b',
      pending: '#64748b',
      unclaimed: '#ef4444',
      returned: '#9c27b0',
      cancelled: '#64748b',
      allocated: '#2196f3',
    };
    return colors[status?.toLowerCase()] || '#64748b';
  };

  const getStatusIcon = (status) => {
    const icons = {
      distributed: 'check-circle',
      delivered: 'check-circle',
      out_for_delivery: 'truck-delivery',
      pending: 'clock-outline',
      unclaimed: 'alert-circle',
      returned: 'arrow-u-left-top',
      cancelled: 'cancel',
      allocated: 'package-variant',
    };
    return icons[status?.toLowerCase()] || 'circle';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[date.getMonth()];
      const day = date.getDate();
      const year = date.getFullYear();
      let hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      
      return `${month} ${day}, ${year} ${hours}:${minutes} ${ampm}`;
    } catch {
      return dateString;
    }
  };

  const openImageModal = (imageUrl) => {
    setSelectedImage(imageUrl);
    setImageModalVisible(true);
  };

  const handleBackNavigation = () => {
    if (selectedItem) {
      // Viewing item history → go back to beneficiary detail
      setSelectedItem(null);
    } else if (selectedBeneficiary) {
      // Viewing beneficiary detail → go back to list
      setSelectedBeneficiary(null);
    } else {
      // In list view → go back to previous screen
      onNavigateBack();
    }
  };

  // ===== Loading State =====
  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Distribution History</Text>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading distribution history...
          </Text>
        </View>
      </View>
    );
  }

  // ===== Error State =====
  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Distribution History</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            Failed to load distribution history
          </Text>
          <Text style={[styles.errorSubtext, { color: theme.colors.onSurfaceVariant }]}>
            {error}
          </Text>
          <TouchableOpacity 
            style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleRefresh}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const { program, statistics, beneficiaries } = data || {};

  // ===== ITEM HISTORY DETAIL VIEW =====
  if (selectedItem && selectedBeneficiary) {
    return (
      <ItemHistoryDetailScreen
        item={selectedItem}
        beneficiaryName={selectedBeneficiary.full_name}
        programTitle={program?.title || programName}
        onNavigateBack={handleBackNavigation}
        onNavigate={onNavigate} // Pass navigation to allow distribution
        programId={programId}
        beneficiary={selectedBeneficiary}
      />
    );
  }

  // Filter beneficiaries based on search (only in list view)
  const filteredBeneficiaries = beneficiaries?.filter(b => 
    searchQuery.length === 0 ||
    b.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.rsbsa_number?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // ===== Render Components =====
  const renderProgramInfo = () => (
    <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Card.Content>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="information" size={24} color={theme.colors.primary} />
          <Text variant="titleMedium" style={styles.cardTitle}>
            Program Overview
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Title:</Text>
          <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
            {program?.title || programName}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status:</Text>
          <Chip 
            icon={getStatusIcon(program?.status)}
            style={{ backgroundColor: `${getStatusColor(program?.status)}20` }}
            textStyle={{ color: getStatusColor(program?.status), fontSize: 11 }}
            compact
          >
            {program?.status?.toUpperCase()}
          </Chip>
        </View>

        {program?.barangay && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Location:</Text>
            <Text style={styles.infoValue}>{program.barangay}</Text>
          </View>
        )}

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Duration:</Text>
          <Text style={styles.infoValue}>
            {program?.start_date} to {program?.end_date}
          </Text>
        </View>

        {program?.created_by && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Created by:</Text>
            <Text style={styles.infoValue}>{program.created_by}</Text>
          </View>
        )}
      </Card.Content>
    </Card>
  );

  const renderStatistics = () => {
    if (!statistics) return null;

    return (
      <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="chart-bar" size={24} color={theme.colors.primary} />
            <Text variant="titleMedium" style={styles.cardTitle}>
              Distribution Statistics
            </Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {statistics.total_beneficiaries}
              </Text>
              <Text style={styles.statLabel}>Beneficiaries</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {statistics.total_items}
              </Text>
              <Text style={styles.statLabel}>Total Items</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {statistics.distributed_items}
              </Text>
              <Text style={styles.statLabel}>Distributed</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#64748b' }]}>
                {statistics.pending_items}
              </Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
          </View>

          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text variant="bodyMedium">Overall Progress</Text>
              <Text variant="bodyMedium" style={{ fontWeight: 'bold', color: theme.colors.primary }}>
                {statistics.progress_percentage}%
              </Text>
            </View>
            <ProgressBar 
              progress={statistics.progress_percentage / 100} 
              color={theme.colors.primary}
              style={styles.progressBar}
            />
          </View>

          {statistics.unclaimed_items > 0 && (
            <View style={[styles.alertBanner, { backgroundColor: '#fef3c7' }]}>
              <MaterialCommunityIcons name="alert" size={20} color="#f59e0b" />
              <Text style={[styles.alertText, { color: '#92400e' }]}>
                {statistics.unclaimed_items} item(s) marked as unclaimed
              </Text>
            </View>
          )}

          {statistics.cancelled_items > 0 && (
            <View style={[styles.alertBanner, { backgroundColor: '#fee2e2', marginTop: 8 }]}>
              <MaterialCommunityIcons name="close-circle" size={20} color="#dc2626" />
              <Text style={[styles.alertText, { color: '#991b1b' }]}>
                {statistics.cancelled_items} item(s) cancelled
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>
    );
  };

  // ===== BENEFICIARY LIST ITEM (Main List View) =====
  const renderBeneficiaryListItem = (beneficiary) => {
    const progressColor = beneficiary.stats.progress_percentage === 100 ? '#10b981' : '#f59e0b';

    return (
      <TouchableOpacity 
        key={beneficiary.id}
        onPress={() => setSelectedBeneficiary(beneficiary)}
        activeOpacity={0.7}
      >
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.beneficiaryHeader}>
              <View style={styles.avatarCircle}>
                <MaterialCommunityIcons name="account" size={28} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="titleMedium" style={{ fontWeight: '700' }}>
                  {beneficiary.full_name}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  RSBSA: {beneficiary.rsbsa_number}
                </Text>
                {beneficiary.barangay && (
                  <View style={styles.locationRow}>
                    <MaterialCommunityIcons name="map-marker" size={14} color="#64748b" />
                    <Text variant="bodySmall" style={styles.locationText}>
                      {beneficiary.barangay}, {beneficiary.municipality}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.beneficiaryStats}>
                <Text style={styles.miniStatValue}>
                  {beneficiary.stats.distributed_items}/{beneficiary.stats.total_items}
                </Text>
                <Text style={styles.miniStatLabel}>Items</Text>
                <Text style={[styles.miniStatValue, { fontSize: 14, color: progressColor }]}>
                  {beneficiary.stats.progress_percentage}%
                </Text>
              </View>

              <MaterialCommunityIcons name="chevron-right" size={24} color="#94a3b8" />
            </View>

            {/* Quick summary of items */}
            <View style={styles.quickSummary}>
              {beneficiary.items.slice(0, 2).map((item) => (
                <View key={item.id} style={styles.quickItem}>
                  <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
                  <Text variant="bodySmall" style={{ flex: 1 }}>
                    {item.item_name}
                  </Text>
                  <Chip 
                    style={{ backgroundColor: `${getStatusColor(item.status)}20`, height: 36 }}
                    textStyle={{ color: getStatusColor(item.status), fontSize: 13 }}
                    compact
                  >
                    {item.status}
                  </Chip>
                </View>
              ))}
              {beneficiary.items.length > 2 && (
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                  + {beneficiary.items.length - 2} more items
                </Text>
              )}
            </View>
          </Card.Content>
        </Card>
      </TouchableOpacity>
    );
  };

  // ===== BENEFICIARY DETAIL VIEW (Shows items list only, NO timeline) =====
  const renderBeneficiaryDetail = () => {
    if (!selectedBeneficiary) return null;

    const progressColor = selectedBeneficiary.stats.progress_percentage === 100 ? '#10b981' : '#f59e0b';

    return (
      <View>
        {/* Beneficiary Info Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.beneficiaryHeader}>
              <View style={styles.avatarCircle}>
                <MaterialCommunityIcons name="account" size={28} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="titleLarge" style={{ fontWeight: '700' }}>
                  {selectedBeneficiary.full_name}
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  RSBSA: {selectedBeneficiary.rsbsa_number}
                </Text>
                {selectedBeneficiary.barangay && (
                  <View style={styles.locationRow}>
                    <MaterialCommunityIcons name="map-marker" size={16} color="#64748b" />
                    <Text variant="bodySmall" style={styles.locationText}>
                      {selectedBeneficiary.barangay}, {selectedBeneficiary.municipality}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <Divider style={{ marginVertical: 12 }} />

            {/* Progress Stats */}
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { fontSize: 20, color: theme.colors.primary }]}>
                  {selectedBeneficiary.stats.total_items}
                </Text>
                <Text style={styles.statLabel}>Total Items</Text>
              </View>

              <View style={styles.statItem}>
                <Text style={[styles.statValue, { fontSize: 20, color: '#10b981' }]}>
                  {selectedBeneficiary.stats.distributed_items}
                </Text>
                <Text style={styles.statLabel}>Distributed</Text>
              </View>

              <View style={styles.statItem}>
                <Text style={[styles.statValue, { fontSize: 20, color: progressColor }]}>
                  {selectedBeneficiary.stats.progress_percentage}%
                </Text>
                <Text style={styles.statLabel}>Progress</Text>
              </View>
            </View>

            <ProgressBar 
              progress={selectedBeneficiary.stats.progress_percentage / 100} 
              color={progressColor}
              style={[styles.progressBar, { marginTop: 12 }]}
            />
          </Card.Content>
        </Card>

        {/* Items List (Clickable to view individual history) */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="package-variant" size={24} color={theme.colors.primary} />
              <Text variant="titleMedium" style={styles.cardTitle}>
                Items ({selectedBeneficiary.items.length})
              </Text>
            </View>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Tap on an item to view its distribution history
            </Text>

            {selectedBeneficiary.items.map((item, idx) => {
              const canDistribute = item.status && 
                ['pending', 'unclaimed', 'out_for_delivery'].includes(item.status.toLowerCase()) &&
                item.status.toLowerCase() !== 'distributed';
              
              return (
                <View key={item.id}>
                  <TouchableOpacity
                    onPress={() => setSelectedItem(item)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.itemCard}>
                      <MaterialCommunityIcons 
                        name="package-variant" 
                        size={20} 
                        color={getStatusColor(item.status)} 
                      />
                      <View style={{ flex: 1, marginLeft: 8 }}>
                        <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                          {item.item_name}
                        </Text>
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          {item.quantity} {item.unit}
                        </Text>
                        {item.distributed_at && (
                          <Text variant="bodySmall" style={{ color: '#10b981', marginTop: 2 }}>
                             {formatDate(item.distributed_at)}
                          </Text>
                        )}
                      </View>
                      <Chip 
                        mode="flat"
                        style={{ backgroundColor: `${getStatusColor(item.status)}20` }}
                        textStyle={{ color: getStatusColor(item.status), fontSize: 11 }}
                        compact
                      >
                        {item.status}
                      </Chip>
                      <MaterialCommunityIcons name="chevron-right" size={20} color="#94a3b8" />
                    </View>
                  </TouchableOpacity>

                  {/* Quick Distribute Button for undistributed items */}
                  {canDistribute && (
                    <View style={styles.quickActionContainer}>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginRight: 8 }}>
                        Not distributed yet
                      </Text>
                      <TouchableOpacity
                        style={[styles.quickDistributeButton, { backgroundColor: theme.colors.primary }]}
                        onPress={() => {
                          if (onNavigate) {
                            // Navigate directly to distribution camera
                            onNavigate('distribution-camera', {
                              programId: programId,
                              beneficiary: selectedBeneficiary,
                              item: item,
                              program: { title: program?.title || programName }
                            });
                          } else {
                            // Fallback: navigate to item detail where they can distribute
                            setSelectedItem(item);
                          }
                        }}
                      >
                        <MaterialCommunityIcons name="camera" size={16} color="#fff" />
                        <Text style={{ color: '#fff', marginLeft: 4, fontSize: 12, fontWeight: '600' }}>
                          Distribute
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {idx < selectedBeneficiary.items.length - 1 && <Divider style={{ marginVertical: 12 }} />}
                </View>
              );
            })}
          </Card.Content>
        </Card>
      </View>
    );
  };

  // ===== Main Render =====
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="arrow-left" size={24} onPress={handleBackNavigation} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            {selectedBeneficiary ? 'Beneficiary Details' : 'Distribution History'}
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {selectedBeneficiary ? selectedBeneficiary.full_name : (program?.title || programName)}
          </Text>
        </View>
        <IconButton icon="refresh" size={24} onPress={handleRefresh} disabled={refreshing} />
      </View>

      {/* Search Bar (only show in list view) */}
      {!selectedBeneficiary && (
        <View style={styles.searchContainer}>
          <Searchbar
            placeholder="Search beneficiaries..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
            icon="magnify"
          />
        </View>
      )}

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
          />
        }
      >
        {!selectedBeneficiary && renderProgramInfo()}
        {!selectedBeneficiary && renderStatistics()}

        {selectedBeneficiary ? (
          // Detail view: Show selected beneficiary's items (clickable to see history)
          renderBeneficiaryDetail()
        ) : (
          // List view: Show all beneficiaries
          <>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Beneficiaries ({filteredBeneficiaries.length})
            </Text>
            {filteredBeneficiaries.length > 0 ? (
              filteredBeneficiaries.map((beneficiary) => renderBeneficiaryListItem(beneficiary))
            ) : (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name="account-search" size={64} color="#cbd5e1" />
                <Text style={styles.emptyText}>
                  {searchQuery ? 'No matching beneficiaries' : 'No beneficiaries found'}
                </Text>
              </View>
            )}
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Image Modal */}
      <Modal
        visible={imageModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setImageModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Distribution Photo</Text>
            <IconButton
              icon="close-circle"
              size={32}
              iconColor="#fff"
              onPress={() => setImageModalVisible(false)}
            />
          </View>

          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setImageModalVisible(false)}
          >
            {selectedImage && (
              <Image
                source={{ uri: selectedImage }}
                style={styles.fullImage}
                resizeMode="contain"
              />
            )}
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 8, 
    paddingVertical: 8,
    elevation: 2 
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  
  searchContainer: { paddingHorizontal: 16, paddingVertical: 12 },
  searchBar: { elevation: 0 },
  
  scrollView: { flex: 1 },
  
  card: { marginHorizontal: 16, marginBottom: 12, marginTop: 12, borderRadius: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  cardTitle: { fontWeight: '700', flex: 1 },
  
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  infoLabel: { fontWeight: '600', width: 100, fontSize: 13 },
  infoValue: { flex: 1, fontSize: 13 },
  
  statsGrid: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '700' },
  statLabel: { fontSize: 12, marginTop: 4, color: '#64748b' },
  
  progressSection: { marginTop: 8 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressBar: { height: 8, borderRadius: 4 },
  
  alertBanner: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 12, 
    borderRadius: 8, 
    marginTop: 12,
    gap: 8 
  },
  alertText: { flex: 1, fontWeight: '600', fontSize: 13 },
  
  beneficiaryHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  avatarCircle: { 
    width: 48, 
    height: 48, 
    borderRadius: 24, 
    backgroundColor: '#e0e7ff',
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  beneficiaryStats: { alignItems: 'center', marginRight: 8 },
  miniStatValue: { fontSize: 18, fontWeight: '700' },
  miniStatLabel: { fontSize: 11, color: '#64748b' },
  
  quickSummary: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  quickItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  
  itemCard: { 
    flexDirection: 'row', 
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginBottom: 8
  },
  
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  locationText: { color: '#64748b', flex: 1, fontSize: 12 },
  
  sectionTitle: { 
    fontWeight: '700', 
    marginHorizontal: 16, 
    marginTop: 16,
    marginBottom: 12 
  },
  
  emptyState: { alignItems: 'center', padding: 48 },
  emptyText: { marginTop: 16, fontSize: 16, color: '#94a3b8' },
  
  quickActionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginTop: 8
  },
  quickDistributeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6
  },
  
  loadingText: { marginTop: 16, fontSize: 14 },
  errorText: { fontSize: 18, fontWeight: '700', marginTop: 16, textAlign: 'center' },
  errorSubtext: { marginTop: 8, textAlign: 'center', paddingHorizontal: 24 },
  retryButton: { 
    marginTop: 24, 
    paddingHorizontal: 24, 
    paddingVertical: 12, 
    borderRadius: 8 
  },
  retryButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  
  modalContainer: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.95)' 
  },
  modalHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    paddingHorizontal: 16, 
    paddingTop: 50, 
    paddingBottom: 16 
  },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  modalBackdrop: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  fullImage: { 
    width: SCREEN_WIDTH, 
    height: SCREEN_WIDTH 
  },
});

export default DistributionHistoryScreen;