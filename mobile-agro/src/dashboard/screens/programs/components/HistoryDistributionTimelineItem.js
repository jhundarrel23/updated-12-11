// =====================================================
// FILE: src/dashboard/screens/programs/components/DistributionTimelineItem.js
// Reusable Timeline Event Component for Distribution History
// =====================================================

import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, Card, Chip, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

/**
 * Reusable Distribution Timeline Item Component
 * Displays a single event in a distribution timeline with proper styling
 * 
 * @param {Object} event - Timeline event data
 * @param {boolean} isLast - Whether this is the last item in timeline
 * @param {function} onImagePress - Callback when photo is pressed
 * @param {function} formatDate - Date formatting function
 */
const HistoryDistributionTimelineItem = ({ 
  event, 
  isLast = false, 
  onImagePress,
  formatDate 
}) => {
  const theme = useTheme();
  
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

  const statusColor = getStatusColor(event.movement_status);

  return (
    <View style={styles.timelineItem}>
      {/* Timeline Connector Line */}
      {!isLast && (
        <View style={[styles.timelineLine, { backgroundColor: '#e2e8f0' }]} />
      )}

      {/* Timeline Node */}
      <View style={[styles.timelineNode, { backgroundColor: statusColor }]}>
        <MaterialCommunityIcons
          name={getStatusIcon(event.movement_status)}
          size={20}
          color="#fff"
        />
      </View>

      {/* Event Content */}
      <Card style={[styles.timelineCard, { backgroundColor: theme.colors.surface }]}>
        <Card.Content>
          <View style={styles.timelineHeader}>
            <View style={{ flex: 1 }}>
              {event.item_name && (
                <Text variant="titleSmall" style={{ fontWeight: '700' }}>
                  {event.item_name}
                </Text>
              )}
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                {formatDate(event.occurred_at)}
              </Text>
            </View>
            {event.photo_url && (
              <MaterialCommunityIcons name="camera" size={20} color={statusColor} />
            )}
          </View>

          <Chip
            icon={getStatusIcon(event.movement_status)}
            style={{ 
              backgroundColor: `${statusColor}20`,
              alignSelf: 'flex-start',
              marginTop: 8
            }}
            textStyle={{ color: statusColor, fontSize: 11 }}
            compact
          >
            {event.movement_status?.replace(/_/g, ' ').toUpperCase()}
          </Chip>

          {event.current_location && (
            <View style={styles.locationRow}>
              <MaterialCommunityIcons name="map-marker" size={16} color="#64748b" />
              <Text variant="bodySmall" style={styles.locationText}>
                {event.current_location}
              </Text>
            </View>
          )}

          {event.remarks && (
            <View style={styles.remarksRow}>
              <MaterialCommunityIcons name="comment-text-outline" size={16} color="#64748b" />
              <Text variant="bodySmall" style={styles.remarksText}>
                {event.remarks}
              </Text>
            </View>
          )}

          {event.transacted_by && (
            <View style={styles.userRow}>
              <MaterialCommunityIcons name="account" size={14} color="#64748b" />
              <Text variant="bodySmall" style={styles.userText}>
                By: {event.transacted_by}
              </Text>
            </View>
          )}

          {event.photo_url && (
            <TouchableOpacity 
              onPress={() => onImagePress?.(event.photo_url)}
              style={styles.photoThumbnail}
            >
              <Image 
                source={{ uri: event.photo_url }} 
                style={styles.thumbnailImage}
                resizeMode="cover"
              />
              <View style={styles.photoOverlay}>
                <MaterialCommunityIcons name="magnify-plus" size={16} color="#fff" />
              </View>
            </TouchableOpacity>
          )}
        </Card.Content>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  timelineItem: { 
    position: 'relative', 
    paddingLeft: 56, 
    marginBottom: 20 
  },
  timelineLine: { 
    position: 'absolute', 
    left: 18, 
    top: 36, 
    width: 2, 
    bottom: -20 
  },
  timelineNode: { 
    position: 'absolute', 
    left: 0, 
    top: 0, 
    width: 36, 
    height: 36, 
    borderRadius: 18,
    justifyContent: 'center', 
    alignItems: 'center', 
    elevation: 2 
  },
  timelineCard: { 
    borderRadius: 12, 
    elevation: 1 
  },
  timelineHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start' 
  },
  locationRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4, 
    marginTop: 6 
  },
  locationText: { 
    color: '#64748b', 
    flex: 1, 
    fontSize: 12 
  },
  remarksRow: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    gap: 6, 
    marginTop: 8 
  },
  remarksText: { 
    color: '#475569', 
    flex: 1, 
    fontSize: 13,
    lineHeight: 18
  },
  userRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4, 
    marginTop: 8 
  },
  userText: { 
    color: '#64748b', 
    fontSize: 12 
  },
  photoThumbnail: { 
    marginTop: 12, 
    borderRadius: 8, 
    overflow: 'hidden', 
    position: 'relative' 
  },
  thumbnailImage: { 
    width: '100%', 
    height: 160, 
    backgroundColor: '#f1f5f9' 
  },
  photoOverlay: { 
    position: 'absolute', 
    top: 8, 
    right: 8, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    borderRadius: 16,
    padding: 4 
  },
});

export default HistoryDistributionTimelineItem;