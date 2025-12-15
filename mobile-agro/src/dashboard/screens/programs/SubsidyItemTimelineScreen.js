// src/dashboard/screens/programs/SubsidyItemTimelineScreen.js - FIXED
import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, Modal, Dimensions } from 'react-native';
import { Text, Card, useTheme, IconButton, Chip, Badge, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const SubsidyItemTimelineScreen = ({ 
  item, 
  timeline, 
  programId,
  beneficiary,
  onNavigateBack 
}) => {
  const theme = useTheme();
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [imageTitle, setImageTitle] = useState('Photo Proof');

  // ✅ Debug logging
  useEffect(() => {
    console.log('📋 Timeline Screen - Full Props:', { 
      programId, 
      beneficiaryName: beneficiary?.full_name,
      itemId: item?.id,
      itemName: item?.item_name,
      hasPhotoProof: !!item?.photo_proof_url,
      hasSignature: !!item?.signature_url,
      photoProofUrl: item?.photo_proof_url,
      signatureUrl: item?.signature_url,
      timelineEventsCount: timeline?.length || 0
    });
    
    if (timeline && timeline.length > 0) {
      const photosInTimeline = timeline.filter(e => e.photo_url).length;
      console.log(`🖼️ Timeline has ${photosInTimeline} events with photos out of ${timeline.length} total events`);
      timeline.forEach((event, idx) => {
        console.log(`  Event ${idx}: ${event.movement_status} - Photo: ${event.photo_url ? '✅ YES' : '❌ NO'}`);
      });
    }
  }, [item, timeline, beneficiary, programId]);

  // Validate required data
  if (!item) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Error</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            No item data available
          </Text>
        </View>
      </View>
    );
  }

  const openImageModal = (imageUrl, title = 'Photo Proof') => {
    console.log('🖼️ Opening image modal:', { title, url: imageUrl });
    setSelectedImage(imageUrl);
    setImageTitle(title);
    setImageModalVisible(true);
  };

  const closeImageModal = () => {
    setImageModalVisible(false);
    setSelectedImage(null);
    setImageTitle('Photo Proof');
  };

  const getTimelineIcon = (status) => {
    switch (status) {
      case 'allocated': return 'package-variant';
      case 'packed': return 'package-variant-closed';
      case 'out_for_delivery': return 'truck-delivery';
      case 'delivered': return 'check-circle';
      case 'distributed': return 'check-circle';
      case 'returned': return 'undo-variant';
      case 'unclaimed': return 'close-circle';
      case 'cancelled': return 'cancel';
      case 'damaged': return 'alert-circle';
      case 'failed': return 'alert-octagon';
      default: return 'information';
    }
  };

  const getTimelineColor = (status) => {
    switch (status) {
      case 'allocated': return '#3b82f6';
      case 'packed': return '#6366f1';
      case 'out_for_delivery': return '#f59e0b';
      case 'delivered': return '#10b981';
      case 'distributed': return '#10b981';
      case 'returned': return '#ef4444';
      case 'unclaimed': return '#ef4444';
      case 'cancelled': return '#64748b';
      case 'damaged': return '#dc2626';
      case 'failed': return '#f97316';
      default: return '#64748b';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return 'Invalid date';
    }
  };

  // ✅ FIXED: Collect ALL images including timeline event photos
  const getAllImages = () => {
    const images = [];
    
    // 1. Main distribution photo (final delivery)
    if (item?.photo_proof_url) {
      images.push({
        uri: item.photo_proof_url,
        title: 'Distribution Photo',
        subtitle: item.distributed_at ? formatDate(item.distributed_at) : null,
        type: 'main'
      });
      console.log('✅ Added main photo:', item.photo_proof_url);
    }
    
    // 2. Beneficiary signature (final delivery)
    if (item?.signature_url) {
      images.push({
        uri: item.signature_url,
        title: 'Beneficiary Signature',
        subtitle: item.distributed_at ? formatDate(item.distributed_at) : null,
        type: 'signature'
      });
      console.log('✅ Added signature:', item.signature_url);
    }
    
    // 3. ✅ FIX: Timeline event photos (all movement photos from inventory_stocks)
    if (timeline && Array.isArray(timeline)) {
      timeline.forEach((event, index) => {
        if (event.photo_url) {
          const statusLabel = event.movement_status?.replace(/_/g, ' ').toUpperCase() || 'Event';
          images.push({
            uri: event.photo_url,
            title: `${statusLabel} Photo`,
            subtitle: formatDate(event.occurred_at),
            remarks: event.remarks,
            type: 'timeline',
            eventIndex: index,
            status: event.movement_status
          });
          console.log(`✅ Added timeline photo #${index + 1}:`, event.photo_url, `(${event.movement_status})`);
        }
      });
    }
    
    console.log(`📸 Total images collected: ${images.length}`, images.map(i => i.title));
    return images;
  };

  const allImages = getAllImages();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Item Timeline</Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {allImages.length} delivery {allImages.length === 1 ? 'proof' : 'proofs'} • {timeline?.length || 0} events
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Item Info Card */}
        <Card style={[styles.itemCard, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleLarge" style={[styles.itemName, { color: theme.colors.onSurface }]}>
              {item?.item_name || 'Item'}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
              Quantity: {item?.quantity || 0} {item?.unit || ''}
            </Text>
            
            {beneficiary && (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                Beneficiary: {beneficiary.full_name}
              </Text>
            )}
            
            {item?.status && (
              <Chip
                icon={getTimelineIcon(item.status)}
                style={[styles.statusChip, { backgroundColor: `${getTimelineColor(item.status)}20`, marginTop: 12 }]}
                textStyle={{ color: getTimelineColor(item.status) }}
              >
                Current: {item.status.replace(/_/g, ' ').toUpperCase()}
              </Chip>
            )}

            {item?.distributed_at && (
              <View style={styles.infoRow}>
                <MaterialCommunityIcons name="calendar-check" size={18} color="#64748b" />
                <Text variant="bodySmall" style={styles.infoText}>
                  Distributed: {formatDate(item.distributed_at)}
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* ✅ PROOF OF DELIVERY SECTION - Now includes ALL photos */}
        <Card style={[styles.galleryCard, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.galleryHeader}>
              <MaterialCommunityIcons name="shield-check" size={24} color={theme.colors.primary} />
              <Text variant="titleMedium" style={[styles.galleryTitle, { color: theme.colors.onSurface }]}>
                Proof of Delivery
              </Text>
              <Chip 
                icon="file-document-check" 
                compact 
                style={{ backgroundColor: allImages.length > 0 ? '#10b98120' : '#e5e7eb' }}
                textStyle={{ fontSize: 11, color: allImages.length > 0 ? '#10b981' : '#64748b' }}
              >
                {allImages.length} {allImages.length === 1 ? 'file' : 'files'}
              </Chip>
            </View>

            {allImages.length === 0 ? (
              // Empty state
              <View style={styles.emptyGallery}>
                <MaterialCommunityIcons name="file-document-alert-outline" size={56} color="#f59e0b" />
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12, textAlign: 'center', fontWeight: '600' }}>
                  No proof of delivery captured yet
                </Text>
                <Text variant="bodySmall" style={{ color: '#94a3b8', marginTop: 4, textAlign: 'center', lineHeight: 18 }}>
                  Photos and signatures will appear here once the item is delivered to the beneficiary
                </Text>
              </View>
            ) : (
              // ✅ Gallery with ALL images (main, signature, AND timeline photos)
              <>
                <Text variant="bodySmall" style={{ color: '#64748b', marginBottom: 12 }}>
                  Complete visual documentation of this delivery
                </Text>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.galleryScroll}
                >
                  {allImages.map((image, index) => (
                    <TouchableOpacity
                      key={`gallery-${index}`}
                      activeOpacity={0.8}
                      onPress={() => openImageModal(image.uri, image.title)}
                      style={styles.galleryItemWrapper}
                    >
                      <View style={styles.galleryItem}>
                        <Image 
                          source={{ uri: image.uri }}
                          style={[
                            styles.galleryImage,
                            image.type === 'signature' && styles.signatureGalleryImage
                          ]}
                          resizeMode={image.type === 'signature' ? 'contain' : 'cover'}
                        />
                        <View style={styles.galleryOverlay}>
                          <MaterialCommunityIcons name="magnify-plus" size={20} color="#fff" />
                        </View>
                        
                        {/* Badge indicators */}
                        {image.type === 'main' && (
                          <Badge 
                            style={styles.mainBadge}
                            size={18}
                          >
                            Main
                          </Badge>
                        )}
                        {image.type === 'signature' && (
                          <Badge 
                            style={[styles.mainBadge, { backgroundColor: '#3b82f6' }]}
                            size={18}
                          >
                            Sign
                          </Badge>
                        )}
                        {image.type === 'timeline' && (
                          <Badge 
                            style={[styles.mainBadge, { backgroundColor: '#f59e0b' }]}
                            size={18}
                          >
                            Event
                          </Badge>
                        )}
                      </View>
                      <Text 
                        variant="bodySmall" 
                        style={styles.galleryLabel}
                        numberOfLines={2}
                      >
                        {image.title}
                      </Text>
                      {image.subtitle && (
                        <Text 
                          variant="bodySmall" 
                          style={[styles.gallerySubtitle, { color: theme.colors.onSurfaceVariant }]}
                          numberOfLines={1}
                        >
                          {image.subtitle}
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}
          </Card.Content>
        </Card>

        <Divider style={{ marginVertical: 8 }} />

        {/* Timeline Events */}
        <View style={styles.timelineContainer}>
          <View style={styles.timelineHeaderSection}>
            <MaterialCommunityIcons name="timeline-clock" size={24} color={theme.colors.primary} />
            <Text variant="titleMedium" style={[styles.timelineTitle, { color: theme.colors.onSurface }]}>
              Movement History
            </Text>
          </View>

          {timeline && timeline.length > 0 ? (
            <View style={styles.timeline}>
              {timeline.map((event, index) => {
                const isLast = index === timeline.length - 1;
                const eventColor = getTimelineColor(event.movement_status);
                const hasPhoto = !!event.photo_url;

                return (
                  <View key={`timeline-${index}`} style={styles.timelineItem}>
                    {!isLast && (
                      <View style={[styles.timelineLine, { backgroundColor: '#e2e8f0' }]} />
                    )}

                    <View style={[styles.timelineNode, { backgroundColor: eventColor }]}>
                      <MaterialCommunityIcons
                        name={getTimelineIcon(event.movement_status)}
                        size={20}
                        color="#fff"
                      />
                    </View>

                    <View style={[styles.timelineContent, { backgroundColor: theme.colors.surface }]}>
                      <View style={styles.timelineHeader}>
                        <View style={{ flex: 1 }}>
                          <Text variant="titleSmall" style={[styles.eventTitle, { color: theme.colors.onSurface }]}>
                            {event.movement_status?.replace(/_/g, ' ').toUpperCase() || 'UNKNOWN STATUS'}
                          </Text>
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                            {formatDate(event.occurred_at)}
                          </Text>
                        </View>
                        {hasPhoto && (
                          <MaterialCommunityIcons name="camera" size={20} color={eventColor} />
                        )}
                      </View>

                      {event.current_location && (
                        <View style={styles.locationRow}>
                          <MaterialCommunityIcons name="map-marker" size={16} color="#64748b" />
                          <Text variant="bodySmall" style={styles.locationText}>
                            {event.current_location}
                          </Text>
                        </View>
                      )}

                      {event.remarks && (
                        <Text variant="bodySmall" style={[styles.remarksText, { color: theme.colors.onSurface }]}>
                          {event.remarks}
                        </Text>
                      )}

                      {/* ✅ Display event photo inline */}
                      {hasPhoto && (
                        <TouchableOpacity
                          style={styles.eventPhotoContainer}
                          onPress={() => openImageModal(
                            event.photo_url, 
                            `${event.movement_status?.replace(/_/g, ' ').toUpperCase()} Photo`
                          )}
                          activeOpacity={0.8}
                        >
                          <Image 
                            source={{ uri: event.photo_url }}
                            style={styles.eventPhoto}
                            resizeMode="cover"
                          />
                          <View style={styles.eventPhotoOverlay}>
                            <MaterialCommunityIcons name="magnify-plus" size={20} color="#fff" />
                          </View>
                        </TouchableOpacity>
                      )}

                      {event.transacted_by && (
                        <View style={styles.userRow}>
                          <MaterialCommunityIcons name="account" size={14} color="#64748b" />
                          <Text variant="bodySmall" style={styles.userText}>
                            {event.transacted_by}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="history" size={64} color="#cbd5e1" />
              <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
                No timeline data available
              </Text>
            </View>
          )}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* ✅ IMAGE MODAL */}
      <Modal
        visible={imageModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeImageModal}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>{imageTitle}</Text>
              <Text style={styles.modalSubtitle}>
                Tap outside to close
              </Text>
            </View>
            <IconButton
              icon="close-circle"
              size={32}
              iconColor="#fff"
              onPress={closeImageModal}
            />
          </View>
          
          <TouchableOpacity 
            style={styles.modalBackdrop} 
            activeOpacity={1}
            onPress={closeImageModal}
          >
            {selectedImage && (
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: selectedImage }}
                  style={styles.fullImage}
                  resizeMode="contain"
                />
              </View>
            )}
          </TouchableOpacity>
          
          <View style={styles.modalFooter}>
            <Text style={styles.modalHint}>
              Pinch to zoom • Swipe to dismiss
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8, elevation: 2 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', marginLeft: 8 },
  headerSubtitle: { fontSize: 12, marginLeft: 8, marginTop: 2 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorText: { fontSize: 18, fontWeight: '600', marginTop: 16, textAlign: 'center' },
  scrollView: { flex: 1 },
  itemCard: { margin: 16, marginBottom: 12, borderRadius: 12, elevation: 2 },
  itemName: { fontWeight: 'bold' },
  statusChip: { alignSelf: 'flex-start' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  infoText: { color: '#64748b' },
  
  galleryCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: 12, elevation: 2 },
  galleryHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  galleryTitle: { flex: 1, fontWeight: 'bold' },
  emptyGallery: { paddingVertical: 32, paddingHorizontal: 20, alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', borderStyle: 'dashed' },
  galleryScroll: { marginHorizontal: -8 },
  galleryItemWrapper: { marginHorizontal: 8, width: 140 },
  galleryItem: { position: 'relative', borderRadius: 12, overflow: 'hidden', backgroundColor: '#f1f5f9', elevation: 2 },
  galleryImage: { width: 140, height: 140 },
  signatureGalleryImage: { backgroundColor: '#fff' },
  galleryOverlay: { position: 'absolute', top: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.6)', borderBottomLeftRadius: 12, padding: 6 },
  mainBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: '#10b981' },
  galleryLabel: { marginTop: 8, fontWeight: '600', color: '#1e293b' },
  gallerySubtitle: { marginTop: 2, fontSize: 11 },
  
  timelineContainer: { padding: 16 },
  timelineHeaderSection: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  timelineTitle: { fontWeight: 'bold' },
  timeline: { paddingLeft: 8 },
  timelineItem: { position: 'relative', paddingLeft: 56, marginBottom: 24 },
  timelineLine: { position: 'absolute', left: 18, top: 36, width: 2, bottom: -24 },
  timelineNode: { position: 'absolute', left: 0, top: 0, width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', elevation: 2 },
  timelineContent: { padding: 12, borderRadius: 12, elevation: 1 },
  timelineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  eventTitle: { fontWeight: '600' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  locationText: { color: '#64748b', flex: 1 },
  remarksText: { marginVertical: 6, lineHeight: 18 },
  
  eventPhotoContainer: { marginTop: 12, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  eventPhoto: { width: '100%', height: 160, backgroundColor: '#f1f5f9' },
  eventPhotoOverlay: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20, padding: 6 },
  
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  userText: { color: '#64748b', fontSize: 12 },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyText: { marginTop: 16, fontSize: 16 },
  
  modalContainer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.95)' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 16 },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  modalSubtitle: { color: '#cbd5e1', fontSize: 13, marginTop: 4 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  imageWrapper: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7, justifyContent: 'center', alignItems: 'center' },
  fullImage: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7 },
  modalFooter: { paddingVertical: 16, alignItems: 'center' },
  modalHint: { color: '#94a3b8', fontSize: 13 },
});

export default SubsidyItemTimelineScreen;