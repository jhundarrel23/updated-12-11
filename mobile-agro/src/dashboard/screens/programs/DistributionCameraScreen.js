// src/dashboard/screens/programs/DistributionCameraScreen.js - CLEAN & ORGANIZED
import React, { useState, useRef } from 'react';
import { View, StyleSheet, Alert, Image, ScrollView } from 'react-native';
import { 
  Text, 
  Button, 
  Card, 
  useTheme, 
  IconButton, 
  Chip,
  TextInput,
  ActivityIndicator,
  Divider
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import SimpleSignaturePad from './components/SimpleSignaturePad';
import useDistribution from './hooks/useDistribution';

const DistributionCameraScreen = ({ 
  programId, 
  beneficiary, 
  item,
  program,
  onNavigate, 
  onNavigateBack 
}) => {
  const theme = useTheme();
  const cameraRef = useRef(null);
  const { submitting, distributeItem } = useDistribution();

  // State
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [signature, setSignature] = useState(null);
  const [remarks, setRemarks] = useState('');

  // Validate required data
  if (!item || !beneficiary) {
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

  // Handle take photo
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
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  // Handle retake photo
  const handleRetakePhoto = () => {
    setCapturedPhoto(null);
    setSignature(null);
    setRemarks('');
  };

  // Handle signature
  const handleSignature = (sig) => {
    setSignature(sig);
    Alert.alert('Success', 'Signature saved successfully');
  };

  const handleClearSignature = () => {
    setSignature(null);
  };

  // Handle confirm distribution
  const handleConfirmDistribution = async () => {
    if (!capturedPhoto) {
      Alert.alert('Error', 'Please capture a photo first');
      return;
    }

    if (!signature) {
      Alert.alert('Error', 'Please capture beneficiary signature');
      return;
    }

    Alert.alert(
      'Confirm Distribution',
      `Confirm distribution of ${item.item_name || 'this item'} to ${beneficiary.full_name || 'beneficiary'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            const result = await distributeItem(item.id, {
              photo: `data:image/jpeg;base64,${capturedPhoto.base64}`,
              signature: signature,
              remarks: remarks || 'Item successfully distributed',
            });

            if (result.success) {
              Alert.alert(
                'Success',
                'Distribution confirmed successfully',
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      onNavigateBack();
                      onNavigateBack();
                    }
                  }
                ]
              );
            } else {
              Alert.alert('Error', result.error || 'Failed to confirm distribution');
            }
          }
        }
      ]
    );
  };

  // Permission not determined yet
  if (!permission) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Confirm Distribution</Text>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ marginTop: 16 }}>Loading camera...</Text>
        </View>
      </View>
    );
  }

  // Permission denied
  if (!permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Confirm Distribution</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="camera-off" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            Camera permission required
          </Text>
          <Text style={{ marginTop: 8, textAlign: 'center', color: theme.colors.onSurfaceVariant }}>
            Please grant camera access to capture proof of delivery
          </Text>
          <Button 
            mode="contained" 
            onPress={requestPermission} 
            style={{ marginTop: 24 }}
          >
            Grant Permission
          </Button>
          <Button 
            mode="outlined" 
            onPress={onNavigateBack} 
            style={{ marginTop: 12 }}
          >
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  // Calculate current step
  const currentStep = !capturedPhoto ? 1 : !signature ? 2 : 3;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.outline }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Distribution Confirmation</Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            Step {currentStep} of 3
          </Text>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        scrollEnabled={currentStep !== 2}
      >
        {/* Beneficiary & Item Info Card - Compact */}
        {currentStep !== 2 && (
          <Card style={[styles.infoCard, { backgroundColor: theme.colors.primaryContainer }]}>
            <Card.Content>
              <View style={styles.infoSection}>
                <MaterialCommunityIcons 
                  name="account-circle" 
                  size={24} 
                  color={theme.colors.onPrimaryContainer} 
                />
                <View style={styles.infoText}>
                  <Text variant="labelSmall" style={{ color: theme.colors.onPrimaryContainer, opacity: 0.7 }}>
                    BENEFICIARY
                  </Text>
                  <Text variant="titleMedium" style={{ color: theme.colors.onPrimaryContainer, fontWeight: 'bold' }}>
                    {beneficiary.full_name || 'Unknown'}
                  </Text>
                </View>
              </View>
              
              <Divider style={{ marginVertical: 12, backgroundColor: theme.colors.onPrimaryContainer, opacity: 0.2 }} />
              
              <View style={styles.infoSection}>
                <MaterialCommunityIcons 
                  name="package-variant" 
                  size={24} 
                  color={theme.colors.onPrimaryContainer} 
                />
                <View style={styles.infoText}>
                  <Text variant="labelSmall" style={{ color: theme.colors.onPrimaryContainer, opacity: 0.7 }}>
                    ITEM TO DISTRIBUTE
                  </Text>
                  <Text variant="titleMedium" style={{ color: theme.colors.onPrimaryContainer, fontWeight: 'bold' }}>
                    {item.item_name || 'Unknown Item'}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onPrimaryContainer, marginTop: 2 }}>
                    Quantity: {item.quantity || 0} {item.unit || 'units'}
                  </Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Minimal info for signature step */}
        {currentStep === 2 && (
          <View style={[styles.minimalInfo, { backgroundColor: theme.colors.surfaceVariant }]}>
            <MaterialCommunityIcons name="account" size={16} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginLeft: 8 }}>
              {beneficiary.full_name} • {item.item_name}
            </Text>
          </View>
        )}

        {/* Progress Tracker - Compact for signature step */}
        {currentStep !== 2 ? (
          <View style={styles.progressContainer}>
            <View style={styles.progressItem}>
              <View style={[
                styles.progressCircle, 
                { 
                  backgroundColor: capturedPhoto ? theme.colors.primary : theme.colors.surfaceVariant,
                  borderColor: capturedPhoto ? theme.colors.primary : theme.colors.outline
                }
              ]}>
                <MaterialCommunityIcons 
                  name={capturedPhoto ? "check" : "camera"} 
                  size={20} 
                  color={capturedPhoto ? '#fff' : theme.colors.onSurfaceVariant} 
                />
              </View>
              <Text variant="bodySmall" style={[styles.progressLabel, { color: currentStep === 1 ? theme.colors.primary : theme.colors.onSurfaceVariant }]}>
                Photo
              </Text>
            </View>

            <View style={[styles.progressLine, { backgroundColor: capturedPhoto ? theme.colors.primary : theme.colors.outline }]} />

            <View style={styles.progressItem}>
              <View style={[
                styles.progressCircle, 
                { 
                  backgroundColor: signature ? theme.colors.primary : theme.colors.surfaceVariant,
                  borderColor: signature ? theme.colors.primary : theme.colors.outline
                }
              ]}>
                <MaterialCommunityIcons 
                  name={signature ? "check" : "draw"} 
                  size={20} 
                  color={signature ? '#fff' : theme.colors.onSurfaceVariant} 
                />
              </View>
              <Text variant="bodySmall" style={[styles.progressLabel, { color: currentStep === 2 ? theme.colors.primary : theme.colors.onSurfaceVariant }]}>
                Signature
              </Text>
            </View>

            <View style={[styles.progressLine, { backgroundColor: signature ? theme.colors.primary : theme.colors.outline }]} />

            <View style={styles.progressItem}>
              <View style={[
                styles.progressCircle, 
                { 
                  backgroundColor: (capturedPhoto && signature) ? theme.colors.primary : theme.colors.surfaceVariant,
                  borderColor: (capturedPhoto && signature) ? theme.colors.primary : theme.colors.outline
                }
              ]}>
                <MaterialCommunityIcons 
                  name="check-circle" 
                  size={20} 
                  color={(capturedPhoto && signature) ? '#fff' : theme.colors.onSurfaceVariant} 
                />
              </View>
              <Text variant="bodySmall" style={[styles.progressLabel, { color: currentStep === 3 ? theme.colors.primary : theme.colors.onSurfaceVariant }]}>
                Confirm
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.compactProgress}>
            <Chip icon="check-circle" compact style={{ backgroundColor: theme.colors.primary }}>
              <Text style={{ color: '#fff', fontSize: 11 }}>Photo Captured</Text>
            </Chip>
            <MaterialCommunityIcons name="arrow-right" size={16} color={theme.colors.onSurfaceVariant} />
            <Chip icon="draw" compact style={{ backgroundColor: theme.colors.primaryContainer }}>
              <Text style={{ fontSize: 11 }}>Sign Below</Text>
            </Chip>
          </View>
        )}

        {/* STEP 1: Photo Capture */}
        {!capturedPhoto && (
          <Card style={[styles.stepCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>STEP 1</Text>
                </View>
                <Text variant="titleLarge" style={styles.stepTitle}>
                  Capture Photo
                </Text>
              </View>
              
              <Text variant="bodyMedium" style={[styles.stepDescription, { color: theme.colors.onSurfaceVariant }]}>
                Take a clear photo of the beneficiary receiving the item
              </Text>

              <View style={styles.cameraContainer}>
                <CameraView
                  ref={cameraRef}
                  style={styles.camera}
                  facing="back"
                />
              </View>

              <Button
                mode="contained"
                icon="camera"
                onPress={handleTakePhoto}
                style={styles.primaryButton}
                contentStyle={styles.buttonContent}
              >
                Take Photo
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* STEP 2: Signature - FULL SCREEN FOCUS */}
        {capturedPhoto && !signature && (
          <View style={styles.signatureFocusContainer}>
            <Card style={[styles.signatureCard, { backgroundColor: theme.colors.surface }]}>
              <Card.Content>
                <View style={styles.signatureHeader}>
                  <View>
                    <View style={styles.stepBadge}>
                      <Text style={styles.stepBadgeText}>STEP 2 OF 3</Text>
                    </View>
                    <Text variant="headlineSmall" style={[styles.signatureTitle, { marginTop: 8 }]}>
                      Beneficiary Signature
                    </Text>
                    <Text variant="bodyMedium" style={[styles.signatureDescription, { color: theme.colors.onSurfaceVariant }]}>
                      Please sign in the box below
                    </Text>
                  </View>
                  <Button
                    mode="text"
                    icon="camera-retake"
                    onPress={handleRetakePhoto}
                    compact
                  >
                    Retake
                  </Button>
                </View>

                {/* Signature Pad - MAIN FOCUS */}
                <View style={styles.signaturePadWrapper}>
                  <SimpleSignaturePad
                    onSave={handleSignature}
                    onClear={handleClearSignature}
                  />
                </View>
              </Card.Content>
            </Card>
          </View>
        )}

        {/* STEP 3: Review & Confirm */}
        {capturedPhoto && signature && (
          <Card style={[styles.stepCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <View style={styles.stepHeader}>
                <View style={[styles.stepBadge, { backgroundColor: theme.colors.primary }]}>
                  <Text style={[styles.stepBadgeText, { color: '#fff' }]}>STEP 3</Text>
                </View>
                <Text variant="titleLarge" style={styles.stepTitle}>
                  Review & Confirm
                </Text>
              </View>

              <Text variant="bodyMedium" style={[styles.stepDescription, { color: theme.colors.onSurfaceVariant }]}>
                Review the details and confirm the distribution
              </Text>

              {/* Photo Review */}
              <View style={styles.reviewSection}>
                <Text variant="labelMedium" style={styles.reviewLabel}>
                  Photo Proof
                </Text>
                <Image source={{ uri: capturedPhoto.uri }} style={styles.reviewPhoto} />
              </View>

              {/* Signature Review */}
              <View style={styles.reviewSection}>
                <Text variant="labelMedium" style={styles.reviewLabel}>
                  Beneficiary Signature
                </Text>
                <Image source={{ uri: signature }} style={styles.reviewSignature} />
                <Button
                  mode="text"
                  icon="pencil"
                  onPress={handleClearSignature}
                  compact
                  style={{ alignSelf: 'flex-start', marginTop: 4 }}
                >
                  Edit Signature
                </Button>
              </View>

              {/* Remarks */}
              <View style={styles.reviewSection}>
                <Text variant="labelMedium" style={styles.reviewLabel}>
                  Additional Remarks
                </Text>
                <TextInput
                  mode="outlined"
                  placeholder="Add any notes or observations (optional)"
                  value={remarks}
                  onChangeText={setRemarks}
                  multiline
                  numberOfLines={3}
                  style={styles.remarksInput}
                />
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <Button
                  mode="outlined"
                  icon="arrow-left"
                  onPress={handleRetakePhoto}
                  style={styles.secondaryButton}
                  contentStyle={styles.buttonContent}
                >
                  Start Over
                </Button>
                <Button
                  mode="contained"
                  icon="check-circle"
                  onPress={handleConfirmDistribution}
                  disabled={submitting}
                  loading={submitting}
                  style={styles.primaryButton}
                  contentStyle={styles.buttonContent}
                >
                  Confirm
                </Button>
              </View>
            </Card.Content>
          </Card>
        )}

        <View style={{ height: 32 }} />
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
    paddingVertical: 12,
    elevation: 1,
  },
  headerContent: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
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
    marginBottom: 16,
    borderRadius: 16,
    elevation: 0,
  },
  infoSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoText: {
    flex: 1,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    marginBottom: 24,
  },
  progressItem: {
    alignItems: 'center',
    gap: 8,
  },
  progressCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  progressLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 8,
  },
  minimalInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  compactProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  signatureFocusContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  signatureCard: {
    borderRadius: 16,
    elevation: 2,
  },
  signatureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  signatureTitle: {
    fontWeight: 'bold',
  },
  signatureDescription: {
    marginTop: 4,
  },
  signaturePadWrapper: {
    marginTop: 8,
  },
  stepCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    elevation: 2,
  },
  stepHeader: {
    marginBottom: 12,
  },
  stepBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  stepTitle: {
    fontWeight: 'bold',
  },
  stepDescription: {
    marginBottom: 16,
    lineHeight: 20,
  },
  cameraContainer: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    marginBottom: 16,
  },
  camera: {
    flex: 1,
  },
  photoPreviewContainer: {
    marginBottom: 16,
  },
  photoPreview: {
    width: '100%',
    height: 160,
    borderRadius: 12,
  },
  reviewSection: {
    marginBottom: 20,
  },
  reviewLabel: {
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  reviewPhoto: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  reviewSignature: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  remarksInput: {
    backgroundColor: 'transparent',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    flex: 1,
    borderRadius: 12,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});

export default DistributionCameraScreen;