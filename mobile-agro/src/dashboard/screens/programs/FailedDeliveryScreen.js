// src/dashboard/screens/programs/FailedDeliveryScreen.js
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
  ActivityIndicator
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import useDistribution from './hooks/useDistribution';

const FailedDeliveryScreen = ({ 
  item,
  beneficiary,
  programId,
  onNavigate,
  onNavigateBack 
}) => {
  const theme = useTheme();
  const cameraRef = useRef(null);
  const { markAsFailed, submitting } = useDistribution();
  
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [additionalDetails, setAdditionalDetails] = useState('');

  const failureReasons = [
    {
      title: 'Inaccessible Location',
      icon: 'map-marker-off',
      color: '#ef4444',
      description: 'Unable to reach delivery location due to road conditions or distance',
      examples: ['Flooded road', 'Bridge closed', 'Too far/remote']
    },
    {
      title: 'Bad Weather Conditions',
      icon: 'weather-pouring',
      color: '#3b82f6',
      description: 'Severe weather preventing safe delivery',
      examples: ['Heavy rain', 'Typhoon', 'Landslide risk']
    },
    {
      title: 'Vehicle Breakdown',
      icon: 'car-brake-alert',
      color: '#f59e0b',
      description: 'Transportation issues preventing delivery',
      examples: ['Engine problem', 'Flat tire', 'Out of fuel']
    },
    {
      title: 'Beneficiary Unavailable',
      icon: 'account-off',
      color: '#8b5cf6',
      description: 'Beneficiary not present or cannot be contacted',
      examples: ['Not home', 'No answer', 'Phone off']
    },
    {
      title: 'Security Concerns',
      icon: 'shield-alert',
      color: '#dc2626',
      description: 'Safety issues in the delivery area',
      examples: ['Conflict area', 'Unsafe conditions', 'Restricted access']
    },
    {
      title: 'Time Constraints',
      icon: 'clock-alert',
      color: '#f97316',
      description: 'Insufficient time to complete delivery',
      examples: ['Too late', 'Schedule overrun', 'Curfew']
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
      Alert.alert('Required', 'Please select a reason for the failed delivery');
      return;
    }

    const finalReason = additionalDetails.trim() 
      ? `${selectedReason}: ${additionalDetails.trim()}`
      : selectedReason;

    Alert.alert(
      'Report Failed Delivery',
      `This will mark the delivery as failed and require rescheduling.\n\nReason: ${selectedReason}\n\nContinue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            const result = await markAsFailed(item.id, finalReason);
            
            if (result.success) {
              Alert.alert(
                'Failed Delivery Reported',
                'The item will need to be rescheduled for delivery.',
                [{ text: 'OK', onPress: () => onNavigateBack() }]
              );
            } else {
              Alert.alert('Error', result.error || 'Failed to update status');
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
          <MaterialCommunityIcons name="alert-circle" size={24} color="#dc2626" />
          <Text style={styles.headerTitle}>Failed Delivery</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Alert Banner */}
        <Card style={[styles.alertCard, { backgroundColor: '#fef2f2' }]}>
          <Card.Content>
            <View style={styles.alertContent}>
              <MaterialCommunityIcons name="information" size={20} color="#dc2626" />
              <Text style={[styles.alertText, { color: '#991b1b' }]}>
                Report why the delivery could not be completed. The item will need to be rescheduled.
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Item Info */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
              DELIVERY ITEM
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

        {/* Failure Reasons */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Why did the delivery fail? *
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
              Select the primary reason for the failed delivery
            </Text>

            <View style={styles.reasonsList}>
              {failureReasons.map((reason, index) => {
                const isSelected = selectedReason === reason.title;
                return (
                  <View key={index}>
                    <View 
                      style={[
                        styles.reasonCard,
                        { 
                          backgroundColor: isSelected ? `${reason.color}10` : theme.colors.surfaceVariant,
                          borderColor: isSelected ? reason.color : 'transparent',
                          borderWidth: isSelected ? 2 : 0
                        }
                      ]}
                      onTouchEnd={() => setSelectedReason(reason.title)}
                    >
                      <View style={styles.reasonHeader}>
                        <View style={[styles.iconCircle, { backgroundColor: `${reason.color}20` }]}>
                          <MaterialCommunityIcons 
                            name={reason.icon} 
                            size={28} 
                            color={reason.color} 
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text 
                            variant="titleSmall" 
                            style={{ 
                              fontWeight: '700',
                              color: isSelected ? reason.color : theme.colors.onSurface,
                              marginBottom: 4
                            }}
                          >
                            {reason.title}
                          </Text>
                          <Text 
                            variant="bodySmall" 
                            style={{ 
                              color: theme.colors.onSurfaceVariant,
                              lineHeight: 18
                            }}
                          >
                            {reason.description}
                          </Text>
                          {isSelected && (
                            <View style={styles.examplesContainer}>
                              <Text variant="labelSmall" style={{ color: reason.color, marginTop: 8, marginBottom: 4 }}>
                                Examples:
                              </Text>
                              {reason.examples.map((example, idx) => (
                                <Text 
                                  key={idx} 
                                  variant="bodySmall" 
                                  style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8 }}
                                >
                                  • {example}
                                </Text>
                              ))}
                            </View>
                          )}
                        </View>
                        <View style={[styles.radioCircle, { borderColor: isSelected ? reason.color : '#d1d5db' }]}>
                          {isSelected && <View style={[styles.radioInner, { backgroundColor: reason.color }]} />}
                        </View>
                      </View>
                    </View>
                    {index < failureReasons.length - 1 && <View style={{ height: 12 }} />}
                  </View>
                );
              })}
            </View>
          </Card.Content>
        </Card>

        {/* Additional Details */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Additional Details
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Provide more information about what happened (optional)
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Enter additional details about the failed delivery..."
              value={additionalDetails}
              onChangeText={setAdditionalDetails}
              multiline
              numberOfLines={4}
              style={{ backgroundColor: 'transparent' }}
            />
          </Card.Content>
        </Card>

        {/* Optional Photo */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Photo Evidence (Optional)
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Add a photo if relevant (e.g., flooded road, blocked access)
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

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <Button
            mode="contained"
            icon="check-circle"
            onPress={handleSubmit}
            disabled={submitting}
            loading={submitting}
            style={[styles.submitButton, { backgroundColor: '#dc2626' }]}
            contentStyle={{ paddingVertical: 12 }}
          >
            {submitting ? 'Processing...' : 'Report Failed Delivery'}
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
    gap: 12,
  },
  alertText: {
    flex: 1,
    lineHeight: 20,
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
  reasonsList: {
    gap: 12,
  },
  reasonCard: {
    borderRadius: 12,
    padding: 16,
  },
  reasonHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  examplesContainer: {
    marginTop: 4,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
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

export default FailedDeliveryScreen;