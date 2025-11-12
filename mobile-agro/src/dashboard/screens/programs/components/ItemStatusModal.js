// src/dashboard/screens/programs/components/ItemStatusModal.js - NEW
import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Image } from 'react-native';
import {
  Modal,
  Portal,
  Text,
  Button,
  TextInput,
  useTheme,
  IconButton,
  Chip,
  ActivityIndicator,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

/**
 * Unified modal for updating item status
 * Handles: unclaimed, damaged, failed, rescheduled, cancelled
 */
const ItemStatusModal = ({
  visible,
  onDismiss,
  item,
  statusType, // 'unclaimed', 'damaged', 'failed', 'reschedule', 'cancel'
  onSubmit,
  submitting = false,
}) => {
  const theme = useTheme();
  const [remarks, setRemarks] = useState('');
  const [photo, setPhoto] = useState(null);

  const getModalConfig = () => {
    switch (statusType) {
      case 'unclaimed':
        return {
          title: 'Mark as Unclaimed',
          icon: 'close-circle',
          iconColor: '#ef4444',
          placeholder: 'Reason why item was not claimed (required)',
          requiresPhoto: false,
          examples: [
            'Beneficiary not at home',
            'Incorrect address',
            'Refused to accept',
            'Weather conditions',
          ],
        };
      case 'damaged':
        return {
          title: 'Report Damage',
          icon: 'package-variant-closed-remove',
          iconColor: '#b91c1c',
          placeholder: 'Describe the damage in detail (required)',
          requiresPhoto: true,
          examples: [
            'Package was wet/water damaged',
            'Items broken during transport',
            'Packaging torn/opened',
            'Expired items',
          ],
        };
      case 'failed':
        return {
          title: 'Failed Delivery',
          icon: 'alert-circle',
          iconColor: '#dc2626',
          placeholder: 'Reason for delivery failure (required)',
          requiresPhoto: false,
          examples: [
            'Unable to locate address',
            'Access restricted',
            'Beneficiary requested reschedule',
            'Vehicle breakdown',
          ],
        };
      case 'reschedule':
        return {
          title: 'Reschedule Distribution',
          icon: 'calendar-clock',
          iconColor: '#8b5cf6',
          placeholder: 'Reason for rescheduling (optional)',
          requiresPhoto: false,
          examples: [
            'Beneficiary requested different time',
            'Logistics issue',
            'Weather conditions',
            'Staff unavailable',
          ],
        };
      case 'cancel':
        return {
          title: 'Cancel Distribution',
          icon: 'cancel',
          iconColor: '#6b7280',
          placeholder: 'Reason for cancellation (required)',
          requiresPhoto: false,
          examples: [
            'Duplicate entry',
            'Beneficiary disqualified',
            'Item no longer available',
            'Program terminated',
          ],
        };
      default:
        return {
          title: 'Update Status',
          icon: 'information',
          iconColor: theme.colors.primary,
          placeholder: 'Add remarks',
          requiresPhoto: false,
          examples: [],
        };
    }
  };

  const config = getModalConfig();

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted') {
      alert('Camera permission is required to take photos');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setPhoto({
        uri: result.assets[0].uri,
        base64: `data:image/jpeg;base64,${result.assets[0].base64}`,
      });
    }
  };

  const handleSubmit = () => {
    const trimmedRemarks = remarks.trim();

    // Validation
    if (!trimmedRemarks && statusType !== 'reschedule') {
      alert('Please provide a reason');
      return;
    }

    if (config.requiresPhoto && !photo) {
      alert('Please take a photo of the damage');
      return;
    }

    onSubmit({
      remarks: trimmedRemarks,
      photo: photo?.base64 || null,
    });
  };

  const handleClose = () => {
    setRemarks('');
    setPhoto(null);
    onDismiss();
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={handleClose}
        contentContainerStyle={[
          styles.modalContainer,
          { backgroundColor: theme.colors.surface },
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={[styles.iconCircle, { backgroundColor: `${config.iconColor}20` }]}>
              <MaterialCommunityIcons
                name={config.icon}
                size={32}
                color={config.iconColor}
              />
            </View>
            <Text variant="headlineSmall" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
              {config.title}
            </Text>
            <IconButton
              icon="close"
              size={24}
              onPress={handleClose}
              style={styles.closeButton}
            />
          </View>

          {/* Item Info */}
          <View style={[styles.itemInfoCard, { backgroundColor: theme.colors.surfaceVariant }]}>
            <View style={styles.itemInfoRow}>
              <MaterialCommunityIcons
                name="package-variant"
                size={20}
                color={theme.colors.onSurfaceVariant}
              />
              <Text variant="titleMedium" style={[styles.itemName, { color: theme.colors.onSurfaceVariant }]}>
                {item?.item_name || 'Item'}
              </Text>
            </View>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
              Qty: {item?.quantity || 0} {item?.unit || ''}
            </Text>
          </View>

          {/* Remarks Input */}
          <View style={styles.inputSection}>
            <Text variant="labelLarge" style={[styles.inputLabel, { color: theme.colors.onSurface }]}>
              {config.requiresPhoto ? 'Damage Description *' : 'Remarks'}
              {statusType !== 'reschedule' && ' *'}
            </Text>
            <TextInput
              mode="outlined"
              placeholder={config.placeholder}
              value={remarks}
              onChangeText={setRemarks}
              multiline
              numberOfLines={4}
              style={styles.textInput}
              disabled={submitting}
            />

            {/* Quick Examples */}
            {config.examples.length > 0 && (
              <View style={styles.examplesContainer}>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
                  Common reasons:
                </Text>
                <View style={styles.examplesChips}>
                  {config.examples.map((example, index) => (
                    <Chip
                      key={index}
                      mode="outlined"
                      onPress={() => setRemarks(example)}
                      style={styles.exampleChip}
                      compact
                    >
                      {example}
                    </Chip>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Photo Section (for damage) */}
          {config.requiresPhoto && (
            <View style={styles.photoSection}>
              <Text variant="labelLarge" style={[styles.inputLabel, { color: theme.colors.onSurface }]}>
                Photo Evidence *
              </Text>
              
              {photo ? (
                <View style={styles.photoPreviewContainer}>
                  <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
                  <IconButton
                    icon="close-circle"
                    size={24}
                    iconColor={theme.colors.error}
                    style={styles.removePhotoButton}
                    onPress={() => setPhoto(null)}
                  />
                </View>
              ) : (
                <Button
                  mode="outlined"
                  icon="camera"
                  onPress={handleTakePhoto}
                  style={styles.takePhotoButton}
                  disabled={submitting}
                >
                  Take Photo of Damage
                </Button>
              )}
            </View>
          )}

          {/* Warning Message */}
          <View style={[styles.warningBox, { backgroundColor: `${config.iconColor}10`, borderColor: config.iconColor }]}>
            <MaterialCommunityIcons name="alert" size={20} color={config.iconColor} />
            <Text variant="bodySmall" style={[styles.warningText, { color: config.iconColor }]}>
              {statusType === 'unclaimed' && 'Stock will be returned to inventory'}
              {statusType === 'damaged' && 'This will mark the item as damaged and may require replacement'}
              {statusType === 'failed' && 'The delivery attempt count will be incremented'}
              {statusType === 'reschedule' && 'Item will be moved back to pending status'}
              {statusType === 'cancel' && 'This action may affect program statistics'}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <Button
              mode="outlined"
              onPress={handleClose}
              style={styles.cancelButton}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={handleSubmit}
              style={[styles.submitButton, { backgroundColor: config.iconColor }]}
              loading={submitting}
              disabled={submitting}
            >
              Confirm
            </Button>
          </View>

          {submitting && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={{ marginTop: 12, color: theme.colors.onSurface }}>
                Processing...
              </Text>
            </View>
          )}
        </ScrollView>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    margin: 20,
    padding: 20,
    borderRadius: 16,
    maxHeight: '90%',
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: -8,
    top: -8,
  },
  itemInfoCard: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  itemInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemName: {
    fontWeight: '600',
    flex: 1,
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    marginBottom: 8,
    fontWeight: '600',
  },
  textInput: {
    backgroundColor: 'transparent',
  },
  examplesContainer: {
    marginTop: 12,
  },
  examplesChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exampleChip: {
    marginBottom: 4,
  },
  photoSection: {
    marginBottom: 20,
  },
  photoPreviewContainer: {
    position: 'relative',
    marginTop: 8,
  },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  removePhotoButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  takePhotoButton: {
    marginTop: 8,
    borderRadius: 12,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    marginBottom: 20,
  },
  warningText: {
    flex: 1,
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    borderRadius: 12,
  },
  submitButton: {
    flex: 1,
    borderRadius: 12,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  },
});

export default ItemStatusModal;