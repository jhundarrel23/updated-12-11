// src/dashboard/screens/programs/BeneficiaryDistributionScreen.js - FIXED
// Auto-refreshing with proper data persistence and programId fix
import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert, RefreshControl } from 'react-native';
import { Text, Card, Chip, Button, useTheme, IconButton, ActivityIndicator, ProgressBar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useProgramDetails from './hooks/useProgramDetails';

const BeneficiaryDistributionScreen = ({ 
  programId, 
  beneficiary, 
  program,
  onNavigate, 
  onNavigateBack 
}) => {
  const theme = useTheme();
  
  // Local state to persist beneficiary data
  const [localBeneficiary, setLocalBeneficiary] = useState(beneficiary);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  // Ensure we have a valid programId
  const validProgramId = programId || program?.id || beneficiary?.program_id;
  
  const { program: fullProgram, loading, refreshing, handleRefresh, getItemTimeline } = useProgramDetails(validProgramId);

  // Auto-refresh on mount and when coming back
  useEffect(() => {
    if (!validProgramId) {
      console.error('❌ No valid programId found');
      setIsInitialLoad(false);
      return;
    }

    const autoRefresh = async () => {
      console.log('🔄 Auto-refreshing beneficiary data...', { programId: validProgramId });
      await handleRefresh();
      setIsInitialLoad(false);
    };

    autoRefresh();
  }, [validProgramId]); // Refresh when programId changes or component mounts

  // Update local beneficiary when fullProgram loads
  useEffect(() => {
    if (fullProgram && beneficiary?.id) {
      const updatedBeneficiary = fullProgram.beneficiaries?.find(b => b.id === beneficiary.id);
      if (updatedBeneficiary) {
        setLocalBeneficiary(updatedBeneficiary);
        console.log('✅ Beneficiary data updated:', updatedBeneficiary);
      }
    }
  }, [fullProgram, beneficiary?.id]);

  // Validate required data
  if (!validProgramId) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Error</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            Missing program ID
          </Text>
          <Text style={{ color: theme.colors.onSurfaceVariant, marginTop: 8, textAlign: 'center' }}>
            Unable to load program details
          </Text>
          <Button mode="contained" onPress={onNavigateBack} style={{ marginTop: 24 }}>
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  if (!localBeneficiary || !localBeneficiary.id) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Error</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            Invalid beneficiary data
          </Text>
          <Button mode="contained" onPress={onNavigateBack} style={{ marginTop: 24 }}>
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  const beneficiaryDetails = fullProgram?.beneficiaries?.find(b => b.id === localBeneficiary.id) || localBeneficiary;
  const items = beneficiaryDetails?.items || [];

  // Show loading only on initial load, not on refresh
  if (loading && isInitialLoad) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Loading...</Text>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ marginTop: 16, color: theme.colors.onSurfaceVariant }}>
            Loading distribution items...
          </Text>
        </View>
      </View>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'distributed': return '#10b981';
      case 'out_for_delivery': return '#f59e0b';
      case 'pending': return '#64748b';
      case 'unclaimed': return '#ef4444';
      case 'failed': return '#dc2626';
      case 'damaged': return '#b91c1c';
      case 'returned': return '#f97316';
      case 'rescheduled': return '#8b5cf6';
      case 'cancelled': return '#6b7280';
      default: return theme.colors.onSurfaceVariant;
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'distributed': return 'check-circle';
      case 'out_for_delivery': return 'truck-delivery';
      case 'pending': return 'clock-outline';
      case 'unclaimed': return 'close-circle';
      case 'failed': return 'alert-circle';
      case 'damaged': return 'package-variant-closed-remove';
      case 'returned': return 'undo-variant';
      case 'rescheduled': return 'calendar-clock';
      case 'cancelled': return 'cancel';
      default: return 'help-circle';
    }
  };

  const handleDistributeItem = (item) => {
    console.log('📦 Distributing item:', item);

    if (!item || !item.id) {
      Alert.alert('Error', 'Invalid item data');
      return;
    }

    onNavigate('distribution-camera', {
      programId: validProgramId,
      beneficiary: beneficiaryDetails,
      item: item,
      program: program || fullProgram
    });
  };

  const handleViewTimeline = async (item) => {
    if (!item || !item.id) {
      Alert.alert('Error', 'Invalid item data');
      return;
    }

    try {
      const result = await getItemTimeline(item.id);
      
      if (result.success) {
        // ✅ FIX: Pass programId and beneficiary for proper back navigation
        onNavigate('item-timeline', {
          item: item,
          timeline: result.data?.item?.timeline || [],
          programId: validProgramId, // ✅ Critical: Pass programId
          beneficiary: beneficiaryDetails // ✅ Pass beneficiary for context
        });
      } else {
        Alert.alert('Error', result.error || 'Failed to load timeline');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load distribution trail');
    }
  };

  // Navigate to specialized screens
  const handleMarkUnclaimed = (item) => {
    onNavigate('unclaimed-item', {
      item: item,
      beneficiary: beneficiaryDetails,
      programId: validProgramId
    });
  };

  const handleReportDamage = (item) => {
    onNavigate('damaged-item', {
      item: item,
      beneficiary: beneficiaryDetails,
      programId: validProgramId
    });
  };

  const handleFailedDelivery = (item) => {
    onNavigate('failed-delivery', {
      item: item,
      beneficiary: beneficiaryDetails,
      programId: validProgramId
    });
  };

  const handleReschedule = (item) => {
    onNavigate('reschedule-distribution', {
      item: item,
      beneficiary: beneficiaryDetails,
      programId: validProgramId
    });
  };

  const distributedCount = items.filter(i => i.status === 'distributed').length;
  const pendingCount = items.filter(i => i.status === 'pending').length;
  const progressPercentage = items.length > 0 ? Math.round((distributedCount / items.length) * 100) : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Distribution Items
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {beneficiaryDetails.full_name || 'Beneficiary'}
          </Text>
        </View>
        <IconButton 
          icon="refresh" 
          size={24} 
          onPress={handleRefresh}
          disabled={refreshing}
        />
      </View>

      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={handleRefresh} 
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
            title="Pull to refresh"
            titleColor={theme.colors.onSurfaceVariant}
            progressBackgroundColor={theme.colors.surface}
          />
        }
      >
        {/* Beneficiary Info Card */}
        <Card style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.beneficiaryHeader}>
              <View style={styles.avatarCircle}>
                <MaterialCommunityIcons name="account" size={32} color={theme.colors.primary} />
              </View>
              <View style={styles.beneficiaryInfo}>
                <Text variant="titleLarge" style={[styles.beneficiaryName, { color: theme.colors.onSurface }]}>
                  {beneficiaryDetails.full_name || 'Unknown'}
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {beneficiaryDetails.rsbsa_number || 'No RSBSA'}
                </Text>
              </View>
            </View>

            {/* Progress */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  Distribution Progress
                </Text>
                <Text variant="labelLarge" style={{ color: theme.colors.primary, fontWeight: 'bold' }}>
                  {progressPercentage}%
                </Text>
              </View>
              <ProgressBar 
                progress={progressPercentage / 100} 
                color={theme.colors.primary}
                style={styles.progressBar}
              />
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: '#10b981' }]}>{distributedCount}</Text>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Distributed</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: '#f59e0b' }]}>{pendingCount}</Text>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Pending</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.colors.primary }]}>{items.length}</Text>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Total</Text>
                </View>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Items List */}
        <View style={styles.itemsSection}>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Items to Distribute
          </Text>

          {items.length > 0 ? (
            items.map((item) => {
              const isPending = item.status === 'pending';
              const isDistributed = item.status === 'distributed';
              const statusColor = getStatusColor(item.status);

              return (
                <Card 
                  key={item.id} 
                  style={[styles.itemCard, { backgroundColor: theme.colors.surface }]}
                >
                  <Card.Content>
                    {/* Item Header */}
                    <View style={styles.itemHeader}>
                      <View style={styles.itemIconContainer}>
                        <MaterialCommunityIcons 
                          name="package-variant" 
                          size={28} 
                          color={theme.colors.primary} 
                        />
                      </View>
                      <View style={styles.itemMainInfo}>
                        <Text variant="titleMedium" style={[styles.itemName, { color: theme.colors.onSurface }]}>
                          {item.item_name}
                        </Text>
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                          Quantity: {item.quantity} {item.unit}
                        </Text>
                        <Chip
                          icon={getStatusIcon(item.status)}
                          style={{ 
                            backgroundColor: `${statusColor}15`,
                            marginTop: 8,
                            alignSelf: 'flex-start'
                          }}
                          textStyle={{ color: statusColor, fontSize: 11, fontWeight: '600' }}
                          compact
                        >
                          {item.status.replace(/_/g, ' ').toUpperCase()}
                        </Chip>
                      </View>
                    </View>

                    {/* Action Buttons for Pending Items */}
                    {isPending && (
                      <View style={styles.actionsContainer}>
                        {/* Primary Action */}
                        <Button
                          mode="contained"
                          icon="camera"
                          onPress={() => handleDistributeItem(item)}
                          style={styles.primaryButton}
                          contentStyle={{ paddingVertical: 10 }}
                          labelStyle={{ fontSize: 15, fontWeight: '600' }}
                        >
                          Distribute Item
                        </Button>
                        
                        {/* Secondary Actions Grid */}
                        <View style={styles.secondaryGrid}>
                          <Button
                            mode="outlined"
                            icon="close-circle"
                            onPress={() => handleMarkUnclaimed(item)}
                            style={styles.gridButton}
                            contentStyle={{ paddingVertical: 8 }}
                            labelStyle={{ fontSize: 12 }}
                          >
                            Unclaimed
                          </Button>
                          
                          <Button
                            mode="outlined"
                            icon="package-variant-closed-remove"
                            onPress={() => handleReportDamage(item)}
                            style={styles.gridButton}
                            contentStyle={{ paddingVertical: 8 }}
                            labelStyle={{ fontSize: 12 }}
                          >
                            Damaged
                          </Button>
                          
                          {/* Temporarily hidden - Failed button */}
                          {/* <Button
                            mode="outlined"
                            icon="alert-circle"
                            onPress={() => handleFailedDelivery(item)}
                            style={styles.gridButton}
                            contentStyle={{ paddingVertical: 8 }}
                            labelStyle={{ fontSize: 12 }}
                          >
                            Failed
                          </Button> */}
                          
                          {/* Temporarily hidden - Reschedule button */}
                          {/* <Button
                            mode="outlined"
                            icon="calendar-clock"
                            onPress={() => handleReschedule(item)}
                            style={styles.gridButton}
                            contentStyle={{ paddingVertical: 8 }}
                            labelStyle={{ fontSize: 12 }}
                          >
                            Reschedule
                          </Button> */}
                        </View>
                      </View>
                    )}
                      
                    {/* Distributed Items Info */}
                    {isDistributed && item.distributed_at && (
                      <View style={styles.distributedContainer}>
                        <View style={styles.distributedInfo}>
                          <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text variant="bodyMedium" style={{ color: '#10b981', fontWeight: '600' }}>
                              Distributed Successfully
                            </Text>
                            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                              {new Date(item.distributed_at).toLocaleDateString('en-US', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                              })}
                            </Text>
                            {item.distributed_by && (
                              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                                By: {item.distributed_by}
                              </Text>
                            )}
                          </View>
                        </View>
                        <Button
                          mode="outlined"
                          icon="history"
                          onPress={() => handleViewTimeline(item)}
                          compact
                          style={{ marginTop: 12, borderColor: theme.colors.primary }}
                          contentStyle={{ paddingVertical: 4 }}
                        >
                          View Distribution Trail
                        </Button>
                      </View>
                    )}

                    {/* Other Status Info */}
                    {!isPending && !isDistributed && (
                      <View style={styles.statusInfoContainer}>
                        <View style={styles.statusInfo}>
                          <MaterialCommunityIcons 
                            name={getStatusIcon(item.status)} 
                            size={20} 
                            color={statusColor} 
                          />
                          <Text 
                            variant="bodyMedium" 
                            style={{ color: statusColor, marginLeft: 12, flex: 1, fontWeight: '600' }}
                          >
                            Status: {item.status.replace(/_/g, ' ').toUpperCase()}
                          </Text>
                        </View>
                        <Button
                          mode="text"
                          icon="history"
                          onPress={() => handleViewTimeline(item)}
                          compact
                          style={{ marginTop: 8 }}
                        >
                          View Timeline
                        </Button>
                      </View>
                    )}
                  </Card.Content>
                </Card>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="package-variant-closed" size={64} color="#cbd5e1" />
              <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
                No items found
              </Text>
              <Button 
                mode="text" 
                icon="refresh" 
                onPress={handleRefresh}
                style={{ marginTop: 16 }}
              >
                Refresh
              </Button>
            </View>
          )}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    elevation: 2,
  },
  headerContent: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  scrollView: {
    flex: 1,
  },
  infoCard: {
    margin: 16,
    borderRadius: 16,
    elevation: 3,
  },
  beneficiaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 20,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3b82f615',
    justifyContent: 'center',
    alignItems: 'center',
  },
  beneficiaryInfo: {
    flex: 1,
  },
  beneficiaryName: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  progressSection: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  itemsSection: {
    padding: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
  },
  itemCard: {
    marginBottom: 16,
    borderRadius: 16,
    elevation: 3,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  itemIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3b82f610',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  itemMainInfo: {
    flex: 1,
  },
  itemName: {
    fontWeight: '700',
    fontSize: 16,
  },
  actionsContainer: {
    gap: 12,
  },
  primaryButton: {
    borderRadius: 12,
    elevation: 0,
  },
  secondaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridButton: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 10,
    borderColor: '#e5e7eb',
  },
  distributedContainer: {
    marginTop: 8,
  },
  distributedInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
  },
  statusInfoContainer: {
    marginTop: 8,
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
});

export default BeneficiaryDistributionScreen;