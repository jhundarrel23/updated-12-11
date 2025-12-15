// src/dashboard/screens/programs/ReturnToWarehouseScreen.js - FIXED NAVIGATION
import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Card, Button, useTheme, IconButton, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useDistribution from './hooks/useDistribution';

const ReturnToWarehouseScreen = ({ 
  item, 
  beneficiary, 
  programId,
  onNavigateBack,
  onSuccess 
}) => {
  const theme = useTheme();
  const { returnUnclaimedToWarehouse, submitting } = useDistribution();

  if (!item) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Error</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={{ color: theme.colors.error, marginTop: 16, fontSize: 16 }}>
            Invalid item data
          </Text>
          <Button mode="contained" onPress={onNavigateBack} style={{ marginTop: 24 }}>
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  // ✅ FIXED: Navigation flow with refresh delay
  const handleReturnToWarehouse = async () => {
    try {
      console.log('🏢 Starting return to warehouse for item:', item.id, 'Current status:', item.status);
      const result = await returnUnclaimedToWarehouse(item.id);

      if (result.success) {
        console.log('✅ Return successful, result:', result);
        console.log('📊 Updated item status:', result.data?.item?.status);
        
        // ✅ Show success alert first
        Alert.alert(
          'Return Recorded',
          `Physical return of "${item.item_name}" to warehouse has been recorded.\n\n` +
          `The tracking shows:\n` +
          `• Item physically returned to warehouse\n` +
          `• Stock remains allocated (not yet verified by MAO)\n` +
          `• Waiting for warehouse verification\n\n` +
          `Deliver the physical items to MAO for final verification.`,
          [{ 
            text: 'OK',
            onPress: () => {
              // ✅ Small delay to ensure backend has processed, then navigate back
              // The previous screen will refresh when it becomes visible
              console.log('🔄 Navigating back after return...');
              setTimeout(() => {
                if (onSuccess) {
                  onSuccess(result);
                }
              }, 800); // Increased delay to ensure backend processing
            }
          }]
        );
      } else {
        console.error('❌ Return failed:', result.error);
        Alert.alert('Return Failed', result.error || 'Could not record warehouse return');
      }
    } catch (error) {
      console.error('❌ Return error:', error);
      Alert.alert('Error', 'An unexpected error occurred while recording the return');
    }
  };

  const handleConfirmReturn = () => {
    Alert.alert(
      'Record Warehouse Return',
      `Confirm physical return of "${item.item_name}" to warehouse?\n\n` +
      `This will record that you are physically returning:\n` +
      `• ${item.quantity} ${item.unit} of ${item.item_name}\n` +
      `• To the warehouse location\n\n` +
      `Note: Stock verification will be done by MAO staff upon receiving the physical items.`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Yes, Record Return',
          onPress: handleReturnToWarehouse
        }
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton 
          icon="arrow-left" 
          size={24} 
          onPress={onNavigateBack}
          disabled={submitting}
        />
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Return to Warehouse</Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            Restore Stock to Inventory
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Info Banner */}
        <View style={[styles.infoBanner, { backgroundColor: '#dbeafe' }]}>
          <MaterialCommunityIcons name="information" size={24} color="#1e40af" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="labelLarge" style={{ color: '#1e3a8a', fontWeight: '600' }}>
              Physical Return Tracking
            </Text>
            <Text variant="bodySmall" style={{ color: '#1e40af', marginTop: 4 }}>
              Record that you are physically returning this unclaimed item to the warehouse. This tracks the item's physical location only.
            </Text>
          </View>
        </View>

        {/* Item Details Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#fee2e2' }]}>
                <MaterialCommunityIcons name="package-variant-closed-remove" size={32} color="#dc2626" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  UNCLAIMED ITEM
                </Text>
                <Text variant="titleLarge" style={{ fontWeight: 'bold', marginTop: 4 }}>
                  {item.item_name}
                </Text>
              </View>
            </View>

            <Divider style={{ marginVertical: 16 }} />

            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="package" size={20} color="#3b82f6" />
              <Text variant="bodyMedium" style={{ marginLeft: 12, color: theme.colors.onSurface }}>
                <Text style={{ fontWeight: '600' }}>Quantity: </Text>
                {item.quantity} {item.unit}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="alert-circle" size={20} color="#ef4444" />
              <Text variant="bodyMedium" style={{ marginLeft: 12, flex: 1, color: theme.colors.onSurface }}>
                <Text style={{ fontWeight: '600' }}>Status: </Text>
                {item.status.toUpperCase()}
              </Text>
            </View>

            {item.attempt_count > 0 && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="counter" size={20} color="#f59e0b" />
                <Text variant="bodyMedium" style={{ marginLeft: 12, color: theme.colors.onSurface }}>
                  <Text style={{ fontWeight: '600' }}>Delivery Attempts: </Text>
                  {item.attempt_count}
                </Text>
              </View>
            )}

            {item.last_attempt_at && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="clock-outline" size={20} color="#64748b" />
                <Text variant="bodyMedium" style={{ marginLeft: 12, flex: 1, color: theme.colors.onSurfaceVariant }}>
                  <Text style={{ fontWeight: '600' }}>Last Attempt: </Text>
                  {new Date(item.last_attempt_at).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Text>
              </View>
            )}

            {item.remarks && (
              <View style={[styles.remarksBox, { backgroundColor: '#f8fafc' }]}>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, fontWeight: '600' }}>
                  UNCLAIMED REASON:
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurface, marginTop: 4 }}>
                  {item.remarks}
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Beneficiary Info Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={{ fontWeight: 'bold', marginBottom: 12 }}>
              Beneficiary Information
            </Text>

            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="account" size={20} color="#10b981" />
              <Text variant="bodyMedium" style={{ marginLeft: 12, flex: 1 }}>
                {beneficiary?.full_name || 'Unknown'}
              </Text>
            </View>

            {beneficiary?.rsbsa_number && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="card-account-details" size={20} color="#3b82f6" />
                <Text variant="bodyMedium" style={{ marginLeft: 12, flex: 1 }}>
                  {beneficiary.rsbsa_number}
                </Text>
              </View>
            )}

            {beneficiary?.barangay && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="map-marker" size={20} color="#f59e0b" />
                <Text variant="bodyMedium" style={{ marginLeft: 12, flex: 1 }}>
                  Barangay {beneficiary.barangay}
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* What Happens Next Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <MaterialCommunityIcons name="clipboard-list-outline" size={24} color="#6366f1" />
              <Text variant="titleMedium" style={{ fontWeight: 'bold', marginLeft: 8 }}>
                What Happens Next
              </Text>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <View style={styles.stepContent}>
                <Text variant="bodyMedium" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                  Record Physical Return
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                  System tracks that item is being returned to warehouse location
                </Text>
              </View>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <View style={styles.stepContent}>
                <Text variant="bodyMedium" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                  Deliver to MAO Warehouse
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                  Physically bring the item to Municipal Agriculture Office warehouse
                </Text>
              </View>
            </View>

            <View style={styles.stepContainer}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <View style={styles.stepContent}>
                <Text variant="bodyMedium" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                  MAO Verification
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                  Warehouse staff will verify received items and update inventory
                </Text>
              </View>
            </View>

            <Divider style={{ marginVertical: 16 }} />

            <View style={[styles.noteBox, { backgroundColor: '#f0fdf4' }]}>
              <MaterialCommunityIcons name="check-circle" size={18} color="#16a34a" />
              <Text variant="bodySmall" style={{ color: '#15803d', flex: 1, marginLeft: 8 }}>
                <Text style={{ fontWeight: '600' }}>Note: </Text>
                Item allocation remains until MAO verifies the physical return. This ensures proper tracking.
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Action Button */}
        <View style={styles.actionSection}>
          <Button
            mode="contained"
            icon="warehouse"
            onPress={handleConfirmReturn}
            disabled={submitting}
            loading={submitting}
            style={styles.returnButton}
            contentStyle={{ paddingVertical: 12 }}
            labelStyle={{ fontSize: 16, fontWeight: '600' }}
          >
            {submitting ? 'Recording Return...' : 'Record Warehouse Return'}
          </Button>

          <Button
            mode="text"
            onPress={onNavigateBack}
            disabled={submitting}
            style={{ marginTop: 12 }}
          >
            Cancel
          </Button>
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
  scrollView: { flex: 1 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#93c5fd'
  },
  card: {
    margin: 16,
    marginTop: 8,
    borderRadius: 16,
    elevation: 2
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center'
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12
  },
  remarksBox: {
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 16
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  stepNumberText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14
  },
  stepContent: {
    flex: 1
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbf7d0'
  },
  actionSection: {
    padding: 16
  },
  returnButton: {
    borderRadius: 12,
    elevation: 2
  }
});

export default ReturnToWarehouseScreen;