// src/dashboard/screens/programs/ItemStatusUpdateScreen.js
// Universal status update screen for items: unclaimed, damaged, failed, reschedule, cancel
import React, { useState, useRef } from 'react';
import { 
  View, 
  ScrollView, 
  StyleSheet, 
  Alert, 
  Image,
  KeyboardAvoidingView,
  Platform 
} from 'react-native';
import { 
  Text, 
  Card, 
  Button, 
  useTheme, 
  IconButton, 
  TextInput,
  Chip,
  RadioButton,
  ActivityIndicator,
  Divider
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import useDistribution from './hooks/useDistribution';

/**
 * Universal Status Update Screen
 * Handles: unclaimed, damaged, failed, reschedule, cancel
 */
const ItemStatusUpdateScreen = ({ 
  item,
  beneficiary,
  statusType, // 'unclaimed' | 'damaged' | 'failed' | 'reschedule' | 'cancel'
  onNavigate,
  onNavigateBack 
}) => {
  const theme = useTheme();
  const cameraRef = useRef(null);
  
  const { 
    unclaimItem, 
    markAsDamaged, 
    markAsFailed, 
    rescheduleDistribution,
    cancelDistribution,
    submitting 
  } = useDistribution();

  // State
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [selectedReason, setSelectedReason] = useState('');

  // Validation
  if (!item || !statusType) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Error</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            Missing required data
          </Text>
          <Button mode="contained" onPress={onNavigateBack} style={{ marginTop: 24 }}>
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  // Configuration for each status type
  const statusConfig = {
    unclaimed: {
      title: 'Mark as Unclaimed',
      icon: 'close-circle',
      color: '#ef4444',
      description: 'Record why this item was not claimed by the beneficiary',
      requiresPhoto: false,
      reasons: [
        'Beneficiary not available',
        'Beneficiary refused item',
        'Wrong beneficiary information',
        'Beneficiary moved/relocated',
        'Cannot locate beneficiary',
        'Other reason'
      ]
    },
    damaged: {
      title: 'Report Damaged Item',
      icon: 'package-variant-closed-remove',
      color: '#b91c1c',
      description: 'Document the damage to this item',
      requiresPhoto: true,
      reasons: [
        'Damaged during transport',
        'Damaged during storage',
        'Manufacturing defect',
        'Water damage',
        'Physical damage',
        'Other damage'
      ]
    },
    failed: {
      title: 'Failed Delivery',
      icon: 'alert-circle',
      color: '#dc2626',
      description: 'Record why the delivery attempt failed',
      requiresPhoto: false,
      reasons: [
        'Inaccessible location',
        'Bad weather conditions',
        'Vehicle breakdown',
        'Beneficiary unavailable',
        'Security concerns',
        'Other reason'
      ]
    },
    reschedule: {
      title: 'Reschedule Distribution',
      icon: 'calendar-clock',
      color: '#8b5cf6',
      description: 'Reschedule this distribution for a later date',
      requiresPhoto: false,
      reasons: [
        'Beneficiary requested reschedule',
        'Weather-related delay',
        'Logistical issues',
        'Coordinator unavailable',
        'Other reason'
      ]
    },
    cancel: {
      title: 'Cancel Distribution',
      icon: 'cancel',
      color: '#6b7280',
      description: 'Cancel this distribution permanently',
      requiresPhoto: false,
      reasons: [
        'Duplicate entry',
        'Beneficiary ineligible',
        'Item no longer available',
        'Administrative error',
        'Beneficiary deceased',
        'Other reason'
      ]
    }
  };

  const config = statusConfig[statusType];

  // Camera handlers
  const handleTakePhoto = async () => {
    if (!cameraRef.current) {
      Alert.alert('Error', 'Camera not ready');
      return;
    }

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: true,
      });
      setCapturedPhoto(photo);
      setShowCamera(false);
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  const handleRetakePhoto = () => {
    setCapturedPhoto(null);
    setShowCamera(true);
  };

  const handleRemovePhoto = () => {
    setCapturedPhoto(null);
    setShowCamera(false);
  };

  // Validation
  const isValid = () => {
    if (!remarks.trim() && !selectedReason) {
      Alert.alert('Required Field', 'Please provide a reason or select from the list');
      return false;
    }

    if (config.requiresPhoto && !capturedPhoto) {
      Alert.alert('Photo Required', 'Please capture a photo for documentation');
      return false;
    }

    return true;
  };

  // Submit handler
  const handleSubmit = async () => {
    if (!isValid()) return;

    const finalRemarks = selectedReason && remarks.trim() 
      ? `${selectedReason}: ${remarks.trim()}`
      : selectedReason || remarks.trim();

    Alert.alert(
      'Confirm Action',
      `Are you sure you want to mark this item as ${statusType}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            let result;

            const data = {
              remarks: finalRemarks,
              photo: capturedPhoto ? `data:image/jpeg;base64,${capturedPhoto.base64}` : null
            };

            switch (statusType) {
              case 'unclaimed':
                result = await unclaimItem(item.id, finalRemarks);
                break;
              case 'damaged':
                result = await markAsDamaged(item.id, data);
                break;
              case 'failed':
                result = await markAsFailed(item.id, finalRemarks);
                break;
              case 'reschedule':
                result = await rescheduleDistribution(item.id, finalRemarks);
                break;
              case 'cancel':
                result = await cancelDistribution(item.id, finalRemarks);
                break;
              default:
                result = { success: false, error: 'Invalid status type' };
            }

            if (result.success) {
              Alert.alert(
                'Success',
                result.message || 'Status updated successfully',
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      onNavigateBack();
                    }
                  }
                ]
              );
            } else {
              Alert.alert('Error', result.error || 'Failed to update status');
            }
          }
        }
      ]
    );
  };

  // Camera permission flow
  if (showCamera) {
    if (!permission) {
      return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <IconButton icon="arrow-left" size={24} onPress={() => setShowCamera(false)} />
            <Text style={styles.headerTitle}>Camera</Text>
          </View>
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <IconButton icon="arrow-left" size={24} onPress={() => setShowCamera(false)} />
            <Text style={styles.headerTitle}>Camera Permission</Text>
          </View>
          <View style={styles.centerContainer}>
            <MaterialCommunityIcons name="camera-off" size={64} color={theme.colors.error} />
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              Camera access required
            </Text>
            <Button 
              mode="contained" 
              onPress={requestPermission} 
              style={{ marginTop: 24 }}
            >
              Grant Permission
            </Button>
            <Button 
              mode="text" 
              onPress={() => setShowCamera(false)} 
              style={{ marginTop: 12 }}
            >
              Cancel
            </Button>
          </View>
        </View>
      );
    }

    // Camera view
    return (
      <View style={[styles.container, { backgroundColor: '#000' }]}>
        <View style={[styles.header, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
          <IconButton 
            icon="close" 
            size={24} 
            iconColor="#fff"
            onPress={() => setShowCamera(false)} 
          />
          <Text style={[styles.headerTitle, { color: '#fff' }]}>
            Capture Photo
          </Text>
        </View>

        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
        />

        <View style={styles.cameraControls}>
          <Button
            mode="contained"
            icon="camera"
            onPress={handleTakePhoto}
            style={styles.captureButton}
            contentStyle={{ paddingVertical: 8 }}
          >
            Take Photo
          </Button>
        </View>
      </View>
    );
  }

  // Main form view
  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={styles.headerContent}>
          <MaterialCommunityIcons 
            name={config.icon} 
            size={24} 
            color={config.color} 
            style={{ marginRight: 8 }}
          />
          <Text style={styles.headerTitle}>{config.title}</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Info Card */}
        <Card style={[styles.infoCard, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Card.Content>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons 
                name="package-variant" 
                size={20} 
                color={theme.colors.onSurfaceVariant} 
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, opacity: 0.7 }}>
                  ITEM
                </Text>
                <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant, fontWeight: 'bold' }}>
                  {item.item_name || 'Unknown Item'}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                  Quantity: {item.quantity || 0} {item.unit || 'units'}
                </Text>
              </View>
            </View>

            {beneficiary && (
              <>
                <Divider style={{ marginVertical: 12 }} />
                <View style={styles.infoRow}>
                  <MaterialCommunityIcons 
                    name="account" 
                    size={20} 
                    color={theme.colors.onSurfaceVariant} 
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, opacity: 0.7 }}>
                      BENEFICIARY
                    </Text>
                    <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant, fontWeight: 'bold' }}>
                      {beneficiary.full_name || 'Unknown'}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </Card.Content>
        </Card>

        {/* Description */}
        <Card style={[styles.card, { backgroundColor: `${config.color}10` }]}>
          <Card.Content>
            <Text variant="bodyMedium" style={{ color: config.color, lineHeight: 20 }}>
              {config.description}
            </Text>
          </Card.Content>
        </Card>

        {/* Predefined Reasons */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Select Reason
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Choose the most appropriate reason
            </Text>

            <RadioButton.Group 
              onValueChange={value => setSelectedReason(value)} 
              value={selectedReason}
            >
              {config.reasons.map((reason, index) => (
                <View key={index} style={styles.radioItem}>
                  <RadioButton.Item
                    label={reason}
                    value={reason}
                    position="leading"
                    labelStyle={{ textAlign: 'left' }}
                    style={{ paddingHorizontal: 0 }}
                  />
                </View>
              ))}
            </RadioButton.Group>
          </Card.Content>
        </Card>

        {/* Additional Details */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Additional Details
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Provide more information about this status update
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Enter additional details..."
              value={remarks}
              onChangeText={setRemarks}
              multiline
              numberOfLines={4}
              style={styles.textInput}
            />
          </Card.Content>
        </Card>

        {/* Photo Section */}
        {config.requiresPhoto && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <View style={styles.photoHeader}>
                <View>
                  <Text variant="titleMedium" style={styles.sectionTitle}>
                    Photo Evidence *
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    Required for documentation
                  </Text>
                </View>
                <Chip 
                  icon="asterisk" 
                  compact 
                  style={{ backgroundColor: theme.colors.errorContainer }}
                  textStyle={{ color: theme.colors.onErrorContainer, fontSize: 11 }}
                >
                  Required
                </Chip>
              </View>

              {capturedPhoto ? (
                <View style={styles.photoPreviewContainer}>
                  <Image 
                    source={{ uri: capturedPhoto.uri }} 
                    style={styles.photoPreview}
                    resizeMode="cover"
                  />
                  <View style={styles.photoActions}>
                    <Button
                      mode="outlined"
                      icon="camera-retake"
                      onPress={handleRetakePhoto}
                      style={{ flex: 1 }}
                    >
                      Retake
                    </Button>
                    <Button
                      mode="text"
                      icon="delete"
                      onPress={handleRemovePhoto}
                      textColor={theme.colors.error}
                    >
                      Remove
                    </Button>
                  </View>
                </View>
              ) : (
                <Button
                  mode="contained-tonal"
                  icon="camera"
                  onPress={() => setShowCamera(true)}
                  style={styles.cameraButton}
                  contentStyle={{ paddingVertical: 12 }}
                >
                  Take Photo
                </Button>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Optional Photo for non-required */}
        {!config.requiresPhoto && (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Photo (Optional)
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
                Add a photo for additional documentation
              </Text>

              {capturedPhoto ? (
                <View style={styles.photoPreviewContainer}>
                  <Image 
                    source={{ uri: capturedPhoto.uri }} 
                    style={styles.photoPreview}
                    resizeMode="cover"
                  />
                  <View style={styles.photoActions}>
                    <Button
                      mode="outlined"
                      icon="camera-retake"
                      onPress={handleRetakePhoto}
                      style={{ flex: 1 }}
                    >
                      Retake
                    </Button>
                    <Button
                      mode="text"
                      icon="delete"
                      onPress={handleRemovePhoto}
                      textColor={theme.colors.error}
                    >
                      Remove
                    </Button>
                  </View>
                </View>
              ) : (
                <Button
                  mode="outlined"
                  icon="camera"
                  onPress={() => setShowCamera(true)}
                  style={styles.cameraButton}
                  contentStyle={{ paddingVertical: 8 }}
                >
                  Add Photo
                </Button>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Submit Button */}
        <View style={styles.submitContainer}>
          <Button
            mode="contained"
            icon="check-circle"
            onPress={handleSubmit}
            disabled={submitting}
            loading={submitting}
            style={[styles.submitButton, { backgroundColor: config.color }]}
            contentStyle={{ paddingVertical: 12 }}
          >
            {submitting ? 'Updating...' : `Confirm ${config.title}`}
          </Button>
          
          <Button
            mode="text"
            onPress={onNavigateBack}
            disabled={submitting}
            style={{ marginTop: 8 }}
          >
            Cancel
          </Button>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </KeyboardAvoidingView>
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
    paddingVertical: 12,
    elevation: 2,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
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
    marginBottom: 12,
    borderRadius: 12,
    elevation: 0,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  radioItem: {
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: 'transparent',
  },
  photoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  photoPreviewContainer: {
    marginTop: 12,
  },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  cameraButton: {
    borderRadius: 12,
    marginTop: 8,
  },
  submitContainer: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  submitButton: {
    borderRadius: 12,
  },
  camera: {
    flex: 1,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  captureButton: {
    borderRadius: 12,
  },
});

export default ItemStatusUpdateScreen;