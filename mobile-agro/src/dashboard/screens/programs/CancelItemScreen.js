// src/dashboard/screens/programs/CancelItemScreen.js - PERMANENT CANCELLATION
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
  Divider,
  Chip,
  ActivityIndicator,
  RadioButton
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import useDistribution from './hooks/useDistribution';

const CancelItemScreen = ({ 
  item,
  beneficiary,
  programId,
  onNavigate,
  onNavigateBack 
}) => {
  const theme = useTheme();
  const cameraRef = useRef(null);
  const { cancelDistribution, submitting } = useDistribution();
  
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');

  // ✅ PERMANENT CANCELLATION REASONS
  const cancellationReasons = [
    {
      value: 'Beneficiary permanently refuses item',
      icon: 'account-cancel',
      color: '#dc2626'
    },
    {
      value: 'Beneficiary deceased',
      icon: 'account-alert',
      color: '#991b1b'
    },
    {
      value: 'Beneficiary relocated permanently',
      icon: 'map-marker-remove',
      color: '#b91c1c'
    },
    {
      value: 'Beneficiary ineligible',
      icon: 'account-off',
      color: '#e11d48'
    },
    {
      value: 'Duplicate entry/error',
      icon: 'file-remove',
      color: '#be123c'
    },
    {
      value: 'Maximum delivery attempts exceeded',
      icon: 'clock-alert',
      color: '#9f1239'
    },
    {
      value: 'Administrative decision',
      icon: 'shield-alert',
      color: '#881337'
    },
    {
      value: 'Other permanent reason',
      icon: 'pencil',
      color: '#64748b'
    }
  ];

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

  const handleSubmit = async () => {
    if (!selectedReason) {
      Alert.alert('Required', 'Please select a cancellation reason');
      return;
    }

    if (selectedReason === 'Other permanent reason' && !customReason.trim()) {
      Alert.alert('Required', 'Please provide a specific reason');
      return;
    }

    const finalReason = selectedReason === 'Other permanent reason' 
      ? customReason.trim() 
      : selectedReason;

    Alert.alert(
      '🚫 PERMANENT CANCELLATION',
      `⚠️ WARNING: This action CANNOT be undone!\n\n` +
      `📦 Item: ${item.item_name}\n` +
      `📝 Reason: ${finalReason}\n\n` +
      `This will:\n` +
      `• Mark item as permanently cancelled\n` +
      `• RETURN stock to warehouse inventory\n` +
      `• Remove allocation from beneficiary\n` +
      `• Make stock available for others\n\n` +
      `Are you absolutely sure?`,
      [
        { text: 'No, Go Back', style: 'cancel' },
        {
          text: 'Yes, Cancel Permanently',
          style: 'destructive',
          onPress: async () => {
            const photoData = capturedPhoto 
              ? { photo: `data:image/jpeg;base64,${capturedPhoto.base64}` }
              : {};

            const result = await cancelDistribution(
              item.id, 
              finalReason,
              photoData
            );
            
            if (result.success) {
              Alert.alert(
                '✅ Distribution Cancelled',
                'Item has been permanently cancelled.\n\n' +
                '📦 Stock has been returned to warehouse inventory.\n' +
                '✨ It is now available for other beneficiaries.',
                [{ 
                  text: 'OK', 
                  onPress: () => {
                    onNavigateBack(); // Go back to distribution screen
                  }
                }]
              );
            } else {
              Alert.alert('Error', result.error || 'Failed to cancel distribution');
            }
          }
        }
      ]
    );
  };

  // Camera view
  if (showCamera) {
    if (!permission) {
      return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
          <View style={styles.header}>
            <IconButton icon="close" size={24} onPress={() => setShowCamera(false)} />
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
            <IconButton icon="close" size={24} onPress={() => setShowCamera(false)} />
            <Text style={styles.headerTitle}>Camera Permission</Text>
          </View>
          <View style={styles.centerContainer}>
            <MaterialCommunityIcons name="camera-off" size={64} color={theme.colors.error} />
            <Text style={styles.errorText}>Camera access required</Text>
            <Button mode="contained" onPress={requestPermission} style={{ marginTop: 24 }}>
              Grant Permission
            </Button>
            <Button mode="text" onPress={() => setShowCamera(false)} style={{ marginTop: 12 }}>
              Cancel
            </Button>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.container, { backgroundColor: '#000' }]}>
        <View style={[styles.header, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
          <IconButton icon="close" size={24} iconColor="#fff" onPress={() => setShowCamera(false)} />
          <Text style={[styles.headerTitle, { color: '#fff' }]}>Capture Photo (Optional)</Text>
        </View>
        <CameraView ref={cameraRef} style={styles.camera} facing="back" />
        <View style={styles.cameraControls}>
          <Button
            mode="contained"
            icon="camera"
            onPress={handleTakePhoto}
            contentStyle={{ paddingVertical: 12 }}
          >
            Take Photo
          </Button>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={styles.headerContent}>
          <MaterialCommunityIcons name="cancel" size={24} color="#dc2626" />
          <Text style={styles.headerTitle}>Permanent Cancellation</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* ⚠️ WARNING BANNER */}
        <Card style={[styles.alertCard, { backgroundColor: '#fee2e2', borderColor: '#fecaca', borderWidth: 2 }]}>
          <Card.Content>
            <View style={styles.alertContent}>
              <MaterialCommunityIcons name="alert-octagon" size={28} color="#dc2626" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="titleMedium" style={{ color: '#991b1b', fontWeight: 'bold' }}>
                  ⚠️ PERMANENT ACTION
                </Text>
                <Text style={[styles.alertText, { color: '#991b1b' }]}>
                  This will permanently cancel the distribution and return stock to warehouse. 
                  This action CANNOT be undone!
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Item Info */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
              ITEM TO CANCEL
            </Text>
            <View style={styles.itemInfo}>
              <MaterialCommunityIcons name="package-variant" size={24} color={theme.colors.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
                  {item.item_name}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                  Quantity: {item.quantity} {item.unit}
                </Text>
                {item.status && (
                  <Chip
                    icon="information"
                    style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: '#fef3c7' }}
                    textStyle={{ color: '#78350f', fontSize: 11 }}
                    compact
                  >
                    Current: {item.status.replace(/_/g, ' ').toUpperCase()}
                  </Chip>
                )}
              </View>
            </View>

            {beneficiary && (
              <>
                <Divider style={{ marginVertical: 12 }} />
                <View style={styles.itemInfo}>
                  <MaterialCommunityIcons name="account" size={24} color={theme.colors.primary} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>
                      {beneficiary.full_name}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                      {beneficiary.rsbsa_number || 'No RSBSA'}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </Card.Content>
        </Card>

        {/* Cancellation Reasons */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Reason for Permanent Cancellation *
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
              Select why this distribution must be permanently cancelled
            </Text>

            <RadioButton.Group 
              onValueChange={value => setSelectedReason(value)} 
              value={selectedReason}
            >
              {cancellationReasons.map((reason, index) => (
                <View key={index} style={styles.radioItem}>
                  <View style={styles.radioRow}>
                    <MaterialCommunityIcons 
                      name={reason.icon} 
                      size={20} 
                      color={reason.color} 
                      style={{ marginRight: 8 }}
                    />
                    <RadioButton.Item
                      label={reason.value}
                      value={reason.value}
                      position="leading"
                      labelStyle={{ textAlign: 'left', flex: 1 }}
                      style={{ paddingHorizontal: 0, flex: 1 }}
                    />
                  </View>
                </View>
              ))}
            </RadioButton.Group>

            {selectedReason === 'Other permanent reason' && (
              <View style={{ marginTop: 16 }}>
                <TextInput
                  mode="outlined"
                  label="Specify Reason"
                  placeholder="Describe why this must be permanently cancelled..."
                  value={customReason}
                  onChangeText={setCustomReason}
                  multiline
                  numberOfLines={4}
                  style={{ backgroundColor: 'transparent' }}
                />
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Optional Photo */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Supporting Photo (Optional)
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Add documentation if relevant
            </Text>

            {capturedPhoto ? (
              <View style={styles.photoContainer}>
                <Image source={{ uri: capturedPhoto.uri }} style={styles.photoPreview} />
                <View style={styles.photoActions}>
                  <Button
                    mode="outlined"
                    icon="camera-retake"
                    onPress={() => setShowCamera(true)}
                    style={{ flex: 1 }}
                  >
                    Retake
                  </Button>
                  <Button
                    mode="text"
                    icon="delete"
                    onPress={() => setCapturedPhoto(null)}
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
                contentStyle={{ paddingVertical: 12 }}
              >
                Add Photo
              </Button>
            )}
          </Card.Content>
        </Card>

        {/* Impact Summary */}
        <Card style={[styles.card, { backgroundColor: '#fef3c7', borderWidth: 2, borderColor: '#fde68a' }]}>
          <Card.Content>
            <View style={styles.impactHeader}>
              <MaterialCommunityIcons name="information" size={24} color="#78350f" />
              <Text variant="titleMedium" style={{ color: '#78350f', fontWeight: 'bold', marginLeft: 8 }}>
                What Happens Next
              </Text>
            </View>
            
            <View style={styles.impactList}>
              <View style={styles.impactItem}>
                <MaterialCommunityIcons name="package-variant" size={20} color="#f59e0b" />
                <Text variant="bodyMedium" style={{ color: '#78350f', flex: 1, marginLeft: 12 }}>
                  Item marked as <Text style={{ fontWeight: 'bold' }}>CANCELLED</Text>
                </Text>
              </View>
              <View style={styles.impactItem}>
                <MaterialCommunityIcons name="warehouse" size={20} color="#f59e0b" />
                <Text variant="bodyMedium" style={{ color: '#78350f', flex: 1, marginLeft: 12 }}>
                  Stock <Text style={{ fontWeight: 'bold' }}>RETURNED to warehouse</Text>
                </Text>
              </View>
              <View style={styles.impactItem}>
                <MaterialCommunityIcons name="account-remove" size={20} color="#f59e0b" />
                <Text variant="bodyMedium" style={{ color: '#78350f', flex: 1, marginLeft: 12 }}>
                  Allocation <Text style={{ fontWeight: 'bold' }}>REMOVED from beneficiary</Text>
                </Text>
              </View>
              <View style={styles.impactItem}>
                <MaterialCommunityIcons name="check-circle" size={20} color="#f59e0b" />
                <Text variant="bodyMedium" style={{ color: '#78350f', flex: 1, marginLeft: 12 }}>
                  Stock becomes <Text style={{ fontWeight: 'bold' }}>AVAILABLE for redistribution</Text>
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <Button
            mode="contained"
            icon="cancel"
            onPress={handleSubmit}
            disabled={submitting}
            loading={submitting}
            style={[styles.submitButton, { backgroundColor: '#dc2626' }]}
            contentStyle={{ paddingVertical: 12 }}
          >
            {submitting ? 'Cancelling...' : '🚫 Permanently Cancel Distribution'}
          </Button>
          
          <Button
            mode="text"
            onPress={onNavigateBack}
            disabled={submitting}
            style={{ marginTop: 8 }}
          >
            Go Back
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
    gap: 8,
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
    fontSize: 16,
    marginTop: 16,
  },
  scrollView: {
    flex: 1,
  },
  alertCard: {
    margin: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 0,
  },
  alertContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  alertText: {
    lineHeight: 20,
    marginTop: 4,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  radioItem: {
    marginBottom: 4,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoContainer: {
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
  impactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  impactList: {
    gap: 12,
  },
  impactItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  actionContainer: {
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
});

export default CancelItemScreen;