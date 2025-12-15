// =====================================================
// FILE: src/dashboard/screens/programs/ItemHistoryDetailScreen.js
// Shows detailed distribution history for a SINGLE item
// =====================================================

import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Image, Modal, Dimensions, TouchableOpacity, Alert } from 'react-native';
import { Text, Card, useTheme, IconButton, Chip, Divider, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import HistoryDistributionTimelineItem from './components/HistoryDistributionTimelineItem';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const ItemHistoryDetailScreen = ({ 
  item,  // Single item object with timeline
  beneficiaryName,
  programTitle,
  onNavigateBack,
  onNavigate, // Add navigation prop for distributing
  programId, // Add programId for distribution
  beneficiary // Add beneficiary for distribution
}) => {
  const theme = useTheme();
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);

  // Check if item can be distributed
  const canDistribute = item.status && 
    ['pending', 'unclaimed', 'out_for_delivery'].includes(item.status.toLowerCase()) &&
    item.status.toLowerCase() !== 'distributed';

  const handleDistribute = () => {
    if (!onNavigate || !programId || !beneficiary) {
      Alert.alert(
        'Cannot Distribute',
        'Navigation information is missing. Please go back and try again.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Navigate to distribution camera screen
    onNavigate('distribution-camera', {
      programId: programId,
      beneficiary: beneficiary,
      item: item,
      program: { title: programTitle }
    });
  };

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

  const statusColor = getStatusColor(item.status);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Item Distribution History</Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {item.item_name}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Item Summary Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.itemHeader}>
              <View style={[styles.iconCircle, { backgroundColor: `${statusColor}20` }]}>
                <MaterialCommunityIcons 
                  name={getStatusIcon(item.status)} 
                  size={32} 
                  color={statusColor} 
                />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text variant="headlineSmall" style={{ fontWeight: '700' }}>
                  {item.item_name}
                </Text>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                  {item.quantity} {item.unit}
                </Text>
              </View>
            </View>

            <Divider style={{ marginVertical: 16 }} />

            {/* Beneficiary Info */}
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="account" size={20} color="#64748b" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text variant="bodySmall" style={{ color: '#64748b' }}>Beneficiary</Text>
                <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                  {beneficiaryName}
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="file-document" size={20} color="#64748b" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text variant="bodySmall" style={{ color: '#64748b' }}>Program</Text>
                <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                  {programTitle}
                </Text>
              </View>
            </View>

            {/* Current Status */}
            <View style={styles.statusSection}>
              <Text variant="bodySmall" style={{ color: '#64748b', marginBottom: 8 }}>
                Current Status
              </Text>
              <Chip
                icon={getStatusIcon(item.status)}
                style={{ 
                  backgroundColor: `${statusColor}20`,
                  alignSelf: 'flex-start'
                }}
                textStyle={{ color: statusColor, fontSize: 13, fontWeight: '700' }}
              >
                {item.status?.replace(/_/g, ' ').toUpperCase()}
              </Chip>
            </View>

            {/* Distribute Button for undistributed items */}
            {canDistribute && (
              <>
                <Divider style={{ marginVertical: 16 }} />
                <Button
                  mode="contained"
                  icon="camera"
                  onPress={handleDistribute}
                  style={styles.distributeButton}
                  contentStyle={{ paddingVertical: 8 }}
                  labelStyle={{ fontSize: 15, fontWeight: '600' }}
                >
                  Distribute Item
                </Button>
                <Text variant="bodySmall" style={{ color: '#64748b', marginTop: 8, textAlign: 'center' }}>
                  This item is not yet distributed. Tap to distribute now.
                </Text>
              </>
            )}

            {/* Distribution Info (if distributed) */}
            {item.distributed_at && (
              <>
                <Divider style={{ marginVertical: 16 }} />
                <View style={styles.infoRow}>
                  <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text variant="bodySmall" style={{ color: '#64748b' }}>Distributed</Text>
                    <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                      {formatDate(item.distributed_at)}
                    </Text>
                    {item.distributed_by && (
                      <Text variant="bodySmall" style={{ color: '#64748b', marginTop: 2 }}>
                        By: {item.distributed_by}
                      </Text>
                    )}
                  </View>
                </View>
              </>
            )}

            {/* Batch Information */}
            {item.batches && item.batches.length > 0 && (
              <>
                <Divider style={{ marginVertical: 16 }} />
                <Text variant="bodySmall" style={{ color: '#64748b', marginBottom: 8 }}>
                  Source Batches
                </Text>
                {item.batches.map((batch, idx) => (
                  <View key={idx} style={styles.batchRow}>
                    <MaterialCommunityIcons name="package-variant" size={16} color="#64748b" />
                    <Text variant="bodySmall" style={{ marginLeft: 6, flex: 1 }}>
                      {batch.batch_number} ({batch.quantity} {item.unit})
                    </Text>
                    <Text variant="bodySmall" style={{ color: '#64748b' }}>
                      {batch.location}
                    </Text>
                  </View>
                ))}
              </>
            )}
          </Card.Content>
        </Card>

        {/* Timeline */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="timeline-clock" size={24} color={theme.colors.primary} />
              <Text variant="titleMedium" style={styles.cardTitle}>
                Distribution Timeline
              </Text>
            </View>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
              {item.timeline?.length || 0} events recorded for this item
            </Text>

            <View style={styles.timeline}>
              {item.timeline && item.timeline.length > 0 ? (
                item.timeline.map((event, index) => (
                  <HistoryDistributionTimelineItem
                    key={index}
                    event={event}
                    isLast={index === item.timeline.length - 1}
                    onImagePress={openImageModal}
                    formatDate={formatDate}
                  />
                ))
              ) : (
                <View style={styles.emptyState}>
                  <MaterialCommunityIcons name="timeline-clock" size={64} color="#cbd5e1" />
                  <Text style={styles.emptyText}>No timeline events yet</Text>
                  <Text style={styles.emptySubtext}>
                    Events will appear here as the item moves through distribution
                  </Text>
                </View>
              )}
            </View>
          </Card.Content>
        </Card>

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
  
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 8, 
    paddingVertical: 8,
    elevation: 2 
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  
  scrollView: { flex: 1 },
  
  card: { marginHorizontal: 16, marginTop: 16, borderRadius: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  cardTitle: { fontWeight: '700', flex: 1 },
  
  itemHeader: { flexDirection: 'row', alignItems: 'center' },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center'
  },
  
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  
  statusSection: { marginTop: 16 },
  
  batchRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 8,
    padding: 8,
    backgroundColor: '#f8fafc',
    borderRadius: 6
  },
  
  timeline: { paddingLeft: 8 },
  
  emptyState: { alignItems: 'center', padding: 48 },
  emptyText: { marginTop: 16, fontSize: 16, color: '#94a3b8', fontWeight: '600' },
  emptySubtext: { marginTop: 8, fontSize: 13, color: '#cbd5e1', textAlign: 'center', paddingHorizontal: 24 },
  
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
  distributeButton: {
    marginTop: 8,
    borderRadius: 8
  },
});

export default ItemHistoryDetailScreen;