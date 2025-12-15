// src/dashboard/screens/programs/BeneficiaryDistributionScreen.js - FIXED DUPLICATE RETURNS
import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert, RefreshControl } from 'react-native';
import { Text, Card, Chip, Button, useTheme, IconButton, ActivityIndicator, ProgressBar, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useProgramDetails from './hooks/useProgramDetails';
import useDistribution from './hooks/useDistribution';

const BeneficiaryDistributionScreen = ({ 
  programId, 
  beneficiary, 
  program,
  onNavigate, 
  onNavigateBack 
}) => {
  const theme = useTheme();
  
  const [localBeneficiary, setLocalBeneficiary] = useState(beneficiary);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [lastRefreshKey, setLastRefreshKey] = useState(0);
  
  const validProgramId = programId || program?.id || beneficiary?.program_id;
  
  const { program: fullProgram, loading, refreshing, handleRefresh, getItemTimeline } = useProgramDetails(validProgramId);
  const { returnToPending, startDeliveryByItem, submitting } = useDistribution();

  useEffect(() => {
    if (!validProgramId) {
      console.error('No valid programId found');
      setIsInitialLoad(false);
      return;
    }

    const autoRefresh = async () => {
      console.log('Auto-refreshing beneficiary data...', { programId: validProgramId });
      await handleRefresh();
      setIsInitialLoad(false);
    };

    autoRefresh();
  }, [validProgramId]);

  // ✅ Force refresh when program data changes (e.g., after returning item)
  useEffect(() => {
    if (fullProgram && !isInitialLoad && !refreshing && !loading) {
      // Check if we need to refresh based on item statuses
      const items = fullProgram.beneficiaries?.find(b => b.id === beneficiary?.id)?.items || [];
      const hasUnclaimedItems = items.some(item => item.status === 'unclaimed');
      const hasReturnedItems = items.some(item => item.status === 'returned');
      
      // If we have items but they don't match expected state, refresh
      if (items.length > 0) {
        console.log('📊 Current items status:', items.map(i => ({ id: i.id, status: i.status })));
      }
    }
  }, [fullProgram, beneficiary?.id, isInitialLoad, refreshing, loading]);

  useEffect(() => {
    if (fullProgram && beneficiary?.id) {
      const updatedBeneficiary = fullProgram.beneficiaries?.find(b => b.id === beneficiary.id);
      if (updatedBeneficiary) {
        setLocalBeneficiary(updatedBeneficiary);
        console.log('Beneficiary data updated:', updatedBeneficiary);
        
        // ✅ Check if any items were returned and refresh if needed
        const hasReturnedItems = updatedBeneficiary.items?.some(item => item.status === 'returned');
        if (hasReturnedItems && !refreshing && !loading) {
          console.log('🔄 Detected returned items, ensuring data is fresh...');
          // Data is already fresh from the hook, but this ensures UI updates
        }
      }
    }
  }, [fullProgram, beneficiary?.id, refreshing, loading]);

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
    console.log('Distributing item:', item);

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
      console.log('📜 Fetching timeline for item:', item.id);
      const result = await getItemTimeline(item.id);
      
      console.log('✅ Timeline result:', result);
      
      if (result.success) {
        const completeItem = {
          ...item,
          photo_proof_url: result.data?.item?.photo_proof_url || item.photo_proof_url,
          signature_url: result.data?.item?.signature_url || item.signature_url,
          photo_proof: result.data?.item?.photo_proof || item.photo_proof,
          signature: result.data?.item?.signature || item.signature,
          attempt_count: result.data?.item?.attempt_count || item.attempt_count,
          last_attempt_at: result.data?.item?.last_attempt_at || item.last_attempt_at,
          remarks: result.data?.item?.remarks || item.remarks,
        };

        console.log('📦 Complete item for timeline:', completeItem);
        console.log('📋 Timeline events:', result.data?.timeline?.length || 0);

        onNavigate('item-timeline', {
          programId: validProgramId,
          beneficiary: beneficiaryDetails,
          item: completeItem,
          timeline: result.data?.timeline || []
        });
      } else {
        Alert.alert('Error', result.error || 'Failed to load timeline');
      }
    } catch (error) {
      console.error('❌ Error loading timeline:', error);
      Alert.alert('Error', 'Failed to load distribution trail');
    }
  };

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

  // ✅ UPDATED: Return to Warehouse Handler with status check
  const handleReturnToWarehouse = (item) => {
    console.log('🏢 Return to Warehouse clicked for item:', item.id);
    console.log('📊 Current item status:', item.status);

    if (!item || !item.id) {
      Alert.alert('Error', 'Invalid item data');
      return;
    }

    // ✅ Prevent if already returned
    if (item.status === 'returned') {
      Alert.alert(
        'Already Returned',
        'This item has already been returned to the warehouse.',
        [{ text: 'OK' }]
      );
      return;
    }

    // ✅ Prevent if currently submitting
    if (submitting) {
      console.log('⚠️ Submission already in progress, ignoring click');
      return;
    }

    // ✅ Only allow from unclaimed status
    if (item.status !== 'unclaimed') {
      Alert.alert(
        'Invalid Status',
        `Only unclaimed items can be returned to warehouse.\n\nCurrent status: ${item.status.replace(/_/g, ' ').toUpperCase()}`,
        [{ text: 'OK' }]
      );
      return;
    }

    console.log('✅ All checks passed, navigating to return screen');
    onNavigate('return-to-warehouse', {
      item: item,
      beneficiary: beneficiaryDetails,
      programId: validProgramId
    });
  };

  const handleReattemptDelivery = async (item) => {
    if (!item || !item.id) {
      Alert.alert('Error', 'Invalid item data');
      return;
    }

    // ✅ Prevent if submitting
    if (submitting) {
      console.log('⚠️ Already submitting, preventing reattempt');
      return;
    }

    // ✅ Note: Reattempt is allowed even for returned items (can reattempt after returning to warehouse)

    Alert.alert(
      'Reattempt Delivery',
      `Ready to try delivering "${item.item_name}" again?\n\n` +
      `This will:\n` +
      `• Change status from "Unclaimed" to "Pending"\n` +
      `• Keep inventory stock allocated\n` +
      `• Allow you to attempt delivery again\n\n` +
      `Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reattempt',
          onPress: async () => {
            console.log('Reattempting delivery for item:', item.id);
            
            const pendingResult = await returnToPending(
              item.id, 
              `Coordinator initiated redelivery attempt after previous unclaimed status`
            );

            if (pendingResult.success) {
              await handleRefresh();
              
              const updatedBeneficiary = fullProgram?.beneficiaries?.find(b => b.id === beneficiaryDetails.id);
              const updatedItem = updatedBeneficiary?.items?.find(i => i.id === item.id);
              
              Alert.alert(
                'Ready for Redelivery',
                `"${item.item_name}" has been reset to pending status.\n\n` +
                `Stock remains allocated. Choose your next action:`,
                [
                  {
                    text: 'Deliver Now',
                    onPress: async () => {
                      console.log('Starting delivery for item:', updatedItem?.id || item.id);
                      
                      const deliveryResult = await startDeliveryByItem(updatedItem?.id || item.id);
                      
                      if (deliveryResult.success) {
                        await handleRefresh();
                        
                        Alert.alert(
                          'Out for Delivery',
                          `Item is now marked as "Out for Delivery".\n\nProceed to capture delivery proof?`,
                          [
                            {
                              text: 'Yes, Capture Now',
                              onPress: () => handleDistributeItem(updatedItem || item)
                            },
                            {
                              text: 'Later',
                              style: 'cancel'
                            }
                          ]
                        );
                      } else {
                        Alert.alert(
                          'Failed to Start Delivery',
                          deliveryResult.error || 'Could not mark item as out for delivery. Please try again.'
                        );
                      }
                    }
                  },
                  {
                    text: 'Later',
                    style: 'cancel'
                  }
                ]
              );
            } else {
              Alert.alert(
                'Reattempt Failed',
                pendingResult.error || 'Could not reset item for redelivery. Please try again.'
              );
            }
          }
        }
      ]
    );
  };

  const handlePermanentCancel = (item) => {
    if (!item || !item.id) {
      Alert.alert('Error', 'Invalid item data');
      return;
    }

    // ✅ Prevent if submitting
    if (submitting) {
      return;
    }

    // ✅ Note: Cancel is allowed even for returned items (can cancel after returning to warehouse)

    onNavigate('cancel-item', {
      item: item,
      beneficiary: beneficiaryDetails,
      programId: validProgramId
    });
  };

  const distributedCount = items.filter(i => i.status === 'distributed').length;
  const pendingCount = items.filter(i => i.status === 'pending').length;
  const unclaimedCount = items.filter(i => i.status === 'unclaimed').length;
  const progressPercentage = items.length > 0 ? Math.round((distributedCount / items.length) * 100) : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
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
          disabled={refreshing || submitting}
        />
      </View>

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
                
                <View style={styles.infoRow}>
                  <MaterialCommunityIcons name="card-account-details" size={16} color="#3b82f6" />
                  <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8 }}>
                    {beneficiaryDetails.rsbsa_number || 'No RSBSA'}
                  </Text>
                </View>
                
                {beneficiaryDetails.contact_number && (
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="phone" size={16} color="#10b981" />
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8 }}>
                      {beneficiaryDetails.contact_number}
                    </Text>
                  </View>
                )}
                
                {(fullProgram?.barangay || program?.barangay) && (
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="map-marker" size={16} color="#f59e0b" />
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8, flex: 1 }}>
                      Barangay {fullProgram?.barangay || program?.barangay}
                    </Text>
                  </View>
                )}
              </View>
            </View>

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
                {unclaimedCount > 0 && (
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#ef4444' }]}>{unclaimedCount}</Text>
                    <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Unclaimed</Text>
                  </View>
                )}
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.colors.primary }]}>{items.length}</Text>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Total</Text>
                </View>
              </View>
            </View>
          </Card.Content>
        </Card>

        <View style={styles.itemsSection}>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Items to Distribute
          </Text>

          {items.length > 0 ? (
            items.map((item) => {
              const itemStatus = item.status?.toLowerCase() || '';
              const isPending = itemStatus === 'pending' || itemStatus === 'out_for_delivery';
              const isDistributed = itemStatus === 'distributed';
              const isUnclaimed = itemStatus === 'unclaimed';
              const isReturned = itemStatus === 'returned';
              const statusColor = getStatusColor(item.status);
              
              // ✅ Debug logging for status checks
              console.log(`📦 Item ${item.id}: status="${item.status}" (normalized: "${itemStatus}")`, {
                isUnclaimed,
                isReturned,
                shouldShowReturnButton: isUnclaimed && !isReturned && itemStatus !== 'returned'
              });

              return (
                <Card 
                  key={item.id} 
                  style={[styles.itemCard, { backgroundColor: theme.colors.surface }]}
                >
                  <Card.Content>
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

                    {isPending && (
                      <View style={styles.actionsContainer}>
                        <Button
                          mode="contained"
                          icon="camera"
                          onPress={() => handleDistributeItem(item)}
                          disabled={submitting}
                          style={styles.primaryButton}
                          contentStyle={{ paddingVertical: 10 }}
                          labelStyle={{ fontSize: 15, fontWeight: '600' }}
                        >
                          Distribute Item
                        </Button>
                        
                        <View style={styles.secondaryGrid}>
                          <Button
                            mode="outlined"
                            icon="close-circle"
                            onPress={() => handleMarkUnclaimed(item)}
                            disabled={submitting}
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
                            disabled={submitting}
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
                            disabled={submitting}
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
                            disabled={submitting}
                            style={styles.gridButton}
                            contentStyle={{ paddingVertical: 8 }}
                            labelStyle={{ fontSize: 12 }}
                          >
                            Reschedule
                          </Button> */}
                        </View>

                        <Button
                          mode="text"
                          icon="history"
                          onPress={() => handleViewTimeline(item)}
                          compact
                          style={styles.timelineButton}
                          labelStyle={{ fontSize: 13 }}
                        >
                          View Item History
                        </Button>
                      </View>
                    )}

                    {/* ✅ Show unclaimed section for unclaimed items OR returned items (returned items can still be reattempted/cancelled) */}
                    {(() => {
                      const itemStatus = item.status?.toLowerCase() || '';
                      // Show for unclaimed items, or for returned items (they can still be reattempted/cancelled)
                      const shouldShowUnclaimed = itemStatus === 'unclaimed' || itemStatus === 'returned';
                      
                      if (!shouldShowUnclaimed) {
                        console.log(`🚫 Hiding unclaimed section for item ${item.id}: status="${item.status}"`);
                        return null;
                      }
                      
                      return (
                      <View style={styles.unclaimedContainer}>
                        {/* Show different banner for returned vs unclaimed */}
                        {isReturned ? (
                          <View style={[styles.unclaimedBanner, { backgroundColor: '#fff7ed', borderColor: '#fed7aa' }]}>
                            <MaterialCommunityIcons name="warehouse" size={20} color="#ea580c" />
                            <View style={{ flex: 1, marginLeft: 12 }}>
                              <Text variant="labelSmall" style={{ color: '#9a3412', fontWeight: '600' }}>
                                RETURNED TO WAREHOUSE
                              </Text>
                              <Text variant="bodySmall" style={{ color: '#ea580c', marginTop: 2 }}>
                                {item.remarks || 'Item has been physically returned to MAO warehouse'}
                              </Text>
                            </View>
                          </View>
                        ) : (
                          <View style={[styles.unclaimedBanner, { backgroundColor: '#fef2f2' }]}>
                            <MaterialCommunityIcons name="information" size={20} color="#dc2626" />
                            <View style={{ flex: 1, marginLeft: 12 }}>
                              <Text variant="labelSmall" style={{ color: '#991b1b', fontWeight: '600' }}>
                                DELIVERY UNSUCCESSFUL
                              </Text>
                              <Text variant="bodySmall" style={{ color: '#dc2626', marginTop: 2 }}>
                                {item.remarks || 'Beneficiary was unavailable during delivery attempt'}
                              </Text>
                              {item.attempt_count > 0 && (
                                <Text variant="bodySmall" style={{ color: '#dc2626', marginTop: 4 }}>
                                  Attempt #{item.attempt_count} • {new Date(item.last_attempt_at).toLocaleDateString()}
                                </Text>
                              )}
                            </View>
                          </View>
                        )}

                        <Divider style={{ marginVertical: 12 }} />

                        <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12, fontWeight: '600' }}>
                          CHOOSE NEXT STEP:
                        </Text>

                        <View style={styles.unclaimedActionsGrid}>
                          {/* ✅ Reattempt button - available even for returned items (can reattempt after return) */}
                          <Button
                            mode="contained"
                            icon="refresh"
                            onPress={() => handleReattemptDelivery(item)}
                            disabled={submitting}
                            loading={submitting}
                            style={[styles.unclaimedGridButton, { backgroundColor: submitting ? '#9ca3af' : '#f59e0b' }]}
                            contentStyle={{ paddingVertical: 10 }}
                            labelStyle={{ fontSize: 13, fontWeight: '600' }}
                          >
                            Reattempt
                          </Button>

                          {/* ✅ Only show Return button if item is NOT already returned */}
                          {(() => {
                            const itemStatus = item.status?.toLowerCase() || '';
                            const canShowReturn = itemStatus === 'unclaimed' && itemStatus !== 'returned' && !isReturned;
                            
                            if (!canShowReturn) {
                              console.log(`🚫 Hiding Return button for item ${item.id}: status="${item.status}"`);
                              return null;
                            }
                            
                            console.log(`✅ Showing Return button for item ${item.id}: status="${item.status}"`);
                            return (
                              <Button
                                mode="contained"
                                icon="warehouse"
                                onPress={() => handleReturnToWarehouse(item)}
                                disabled={submitting || isReturned || itemStatus === 'returned'}
                                loading={submitting}
                                style={[styles.unclaimedGridButton, { backgroundColor: submitting ? '#9ca3af' : '#0891b2' }]}
                                contentStyle={{ paddingVertical: 10 }}
                                labelStyle={{ fontSize: 13, fontWeight: '600' }}
                              >
                                Return
                              </Button>
                            );
                          })()}

                          {/* ✅ Cancel button - available even for returned items (can cancel after return) */}
                          <Button
                            mode="outlined"
                            icon="cancel"
                            onPress={() => handlePermanentCancel(item)}
                            disabled={submitting}
                            style={[styles.unclaimedGridButton, { borderColor: '#ef4444' }]}
                            textColor="#ef4444"
                            contentStyle={{ paddingVertical: 10 }}
                            labelStyle={{ fontSize: 13, fontWeight: '600' }}
                          >
                            Cancel
                          </Button>
                        </View>

                        <Button
                          mode="text"
                          icon="history"
                          onPress={() => handleViewTimeline(item)}
                          compact
                          style={{ marginTop: 8 }}
                          labelStyle={{ fontSize: 13 }}
                        >
                          View Full History
                        </Button>

                        <View style={[styles.helperBox, { backgroundColor: '#f0fdfa' }]}>
                          <MaterialCommunityIcons name="lightbulb-on" size={16} color="#0f766e" />
                          <Text variant="bodySmall" style={{ color: '#0f766e', flex: 1, marginLeft: 8 }}>
                            <Text style={{ fontWeight: '600' }}>Quick Guide: </Text>
                            "Reattempt" for immediate redelivery. "Return" to physically return to MAO warehouse. 
                            "Cancel" to cancel allocation and restore inventory.
                          </Text>
                        </View>
                      </View>
                      );
                    })()}

                    {/* ✅ Removed separate returned section - returned items now show in unclaimed section with Reattempt/Cancel options */}
                      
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

                    {!isPending && !isDistributed && !isUnclaimed && !isReturned && (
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
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 8, 
    paddingVertical: 8, 
    elevation: 2 
  },
  headerContent: { flex: 1, marginLeft: 8 },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  centerContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 24 
  },
  errorText: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  scrollView: { flex: 1 },
  infoCard: { margin: 16, borderRadius: 16, elevation: 3 },
  beneficiaryHeader: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    gap: 16, 
    marginBottom: 20 
  },
  avatarCircle: { 
    width: 60, 
    height: 60, 
    borderRadius: 30, 
    backgroundColor: '#3b82f615', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  beneficiaryInfo: { flex: 1 },
  beneficiaryName: { fontWeight: 'bold', marginBottom: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  progressSection: { marginTop: 8 },
  progressHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginBottom: 8 
  },
  progressBar: { height: 10, borderRadius: 5, marginBottom: 16 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold' },
  statLabel: { fontSize: 12, marginTop: 4 },
  itemsSection: { padding: 16 },
  sectionTitle: { fontWeight: 'bold', marginBottom: 16 },
  itemCard: { marginBottom: 16, borderRadius: 16, elevation: 3 },
  itemHeader: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    marginBottom: 16 
  },
  itemIconContainer: { 
    width: 56, 
    height: 56, 
    borderRadius: 28, 
    backgroundColor: '#3b82f610', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 16 
  },
  itemMainInfo: { flex: 1 },
  itemName: { fontWeight: '700', fontSize: 16 },
  actionsContainer: { gap: 12 },
  primaryButton: { borderRadius: 12, elevation: 0 },
  secondaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridButton: { 
    flex: 1, 
    minWidth: '47%', 
    borderRadius: 10, 
    borderColor: '#e5e7eb' 
  },
  timelineButton: { marginTop: 4 },
  unclaimedContainer: { marginTop: 8 },
  unclaimedBanner: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    padding: 12, 
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fee2e2'
  },
  unclaimedActionsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4
  },
  unclaimedGridButton: {
    flex: 1,
    borderRadius: 10
  },
  returnedContainer: { marginTop: 8 },
  returnedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fed7aa'
  },
  helperBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#ccfbf1'
  },
  distributedContainer: { marginTop: 8 },
  distributedInfo: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    padding: 12, 
    backgroundColor: '#f0fdf4', 
    borderRadius: 12 
  },
  statusInfoContainer: { marginTop: 8 },
  statusInfo: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 12, 
    backgroundColor: '#f8fafc', 
    borderRadius: 12 
  },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyText: { marginTop: 16, fontSize: 16 },
});

export default BeneficiaryDistributionScreen;