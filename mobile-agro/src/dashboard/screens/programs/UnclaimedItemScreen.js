// src/dashboard/screens/programs/UnclaimedItemScreen.js - MODERN MINIMALIST DESIGN
import React, { useState, useRef } from 'react';
import { 
  View, 
  ScrollView, 
  StyleSheet, 
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Animated,
  TouchableOpacity
} from 'react-native';
import { 
  Text, 
  Card, 
  Button, 
  useTheme, 
  IconButton, 
  TextInput,
  Divider,
  ActivityIndicator,
  Portal,
  Modal
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import useDistribution from './hooks/useDistribution';

const UnclaimedItemScreen = ({ 
  item,
  beneficiary,
  programId,
  onNavigate,
  onNavigateBack 
}) => {
  const theme = useTheme();
  const cameraRef = useRef(null);
  const { unclaimItem, submitting } = useDistribution();
  
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [step, setStep] = useState(1);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [step]);

  React.useEffect(() => {
    if (item.status !== 'out_for_delivery') {
      Alert.alert(
        'Invalid Status',
        `Cannot mark as unclaimed. Item status is "${item.status}".`,
        [{ text: 'Go Back', onPress: onNavigateBack }]
      );
    }
  }, [item.status]);

  if (item.status !== 'out_for_delivery') {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Mark as Unclaimed</Text>
        </View>
        <View style={styles.centerContainer}>
          <View style={styles.errorIcon}>
            <MaterialCommunityIcons name="alert-circle-outline" size={64} color="#ef4444" />
          </View>
          <Text variant="headlineSmall" style={styles.errorTitle}>
            Cannot Mark as Unclaimed
          </Text>
          <Text style={styles.errorSubtitle}>
            Only items out for delivery can be marked as unclaimed.
          </Text>
          <Button 
            mode="contained" 
            onPress={onNavigateBack} 
            style={styles.errorButton}
            buttonColor="#18181b"
          >
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  const reasons = [
    {
      value: 'Beneficiary not Around',
      icon: 'home-off-outline',
      description: 'Nobody available at residence'
    },
    {
      value: 'Property inaccessible',
      icon: 'lock-outline',
      description: 'Gate locked or blocked entrance'
    },
    {
      value: 'Reschedule requested',
      icon: 'calendar-clock-outline',
      description: 'Beneficiary asked to reschedule'
    },
    {
      value: 'Custom',
      icon: 'pencil-outline',
      description: 'Provide specific reason'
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
      setStep(3);
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (selectedReason === 'Custom' && !customReason.trim()) {
        Alert.alert('Required', 'Please provide a reason');
        return;
      }
      if (!selectedReason) {
        Alert.alert('Required', 'Please select a reason');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!capturedPhoto) {
        Alert.alert('Photo Required', 'Please capture a photo as proof');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = () => {
    setShowConfirmDialog(true);
  };

  const confirmSubmit = async () => {
    setShowConfirmDialog(false);
    const finalReason = selectedReason === 'Custom' ? customReason.trim() : selectedReason;

    const result = await unclaimItem(item.id, finalReason, {
      photo: `data:image/jpeg;base64,${capturedPhoto.base64}`
    });
    
    if (result.success) {
      Alert.alert(
        'Success',
        'Item marked as unclaimed.',
        [{ text: 'OK', onPress: () => onNavigateBack() }]
      );
    } else {
      Alert.alert('Error', result.error || 'Failed to update status');
    }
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
            <ActivityIndicator size="large" />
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
            <View style={styles.permissionIcon}>
              <MaterialCommunityIcons name="camera-off-outline" size={64} color="#64748b" />
            </View>
            <Text variant="headlineSmall" style={styles.permissionTitle}>
              Camera Access Required
            </Text>
            <Text style={styles.permissionSubtitle}>
              We need permission to capture proof photos
            </Text>
            <Button 
              mode="contained" 
              onPress={requestPermission} 
              style={styles.permissionButton}
              buttonColor="#18181b"
            >
              Grant Permission
            </Button>
            <Button mode="text" onPress={() => setShowCamera(false)}>
              Cancel
            </Button>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.container, { backgroundColor: '#000' }]}>
        <View style={styles.cameraHeader}>
          <IconButton icon="close" size={24} iconColor="#fff" onPress={() => setShowCamera(false)} />
          <Text style={styles.cameraHeaderTitle}>Capture Photo</Text>
        </View>
        <CameraView ref={cameraRef} style={styles.camera} facing="back">
          <View style={styles.cameraOverlay}>
            <View style={styles.cameraFrame} />
          </View>
        </CameraView>
        <View style={styles.cameraControls}>
          <TouchableOpacity onPress={handleTakePhoto} style={styles.captureButton}>
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
          <Text style={styles.cameraHint}>Position proof clearly in frame</Text>
        </View>
      </View>
    );
  }

  const progress = step / 3;

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: '#fafafa' }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.modernHeader}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={{ flex: 1 }}>
          <Text style={styles.modernHeaderTitle}>Mark as Unclaimed</Text>
          <Text style={styles.modernHeaderSubtitle}>Step {step} of 3</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Item Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <MaterialCommunityIcons name="package-variant-closed" size={20} color="#18181b" />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="labelSmall" style={styles.infoLabel}>ITEM</Text>
              <Text variant="titleMedium" style={styles.infoValue}>
                {item.item_name}
              </Text>
              <Text variant="bodySmall" style={styles.infoSecondary}>
                {item.quantity} {item.unit}
              </Text>
            </View>
          </View>

          {beneficiary && (
            <>
              <Divider style={{ marginVertical: 16 }} />
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <MaterialCommunityIcons name="account-outline" size={20} color="#18181b" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="labelSmall" style={styles.infoLabel}>BENEFICIARY</Text>
                  <Text variant="titleMedium" style={styles.infoValue}>
                    {beneficiary.full_name}
                  </Text>
                  <Text variant="bodySmall" style={styles.infoSecondary}>
                    {beneficiary.rsbsa_number || 'No RSBSA'}
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>

        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Step 1: Select Reason */}
          {step === 1 && (
            <View style={styles.stepContainer}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>1</Text>
                </View>
                <View>
                  <Text variant="titleLarge" style={styles.stepTitle}>
                    Select Reason
                  </Text>
                  <Text variant="bodyMedium" style={styles.stepSubtitle}>
                    Why is delivery postponed?
                  </Text>
                </View>
              </View>

              <View style={styles.noticeBox}>
                <MaterialCommunityIcons name="information-outline" size={20} color="#64748b" />
                <Text style={styles.noticeText}>
                  Stock will remain allocated for redelivery
                </Text>
              </View>

              <View style={styles.reasonsList}>
                {reasons.map((reason, index) => {
                  const isSelected = selectedReason === reason.value;
                  return (
                    <TouchableOpacity
                      key={index}
                      activeOpacity={0.7}
                      onPress={() => setSelectedReason(reason.value)}
                      style={[
                        styles.reasonCard,
                        isSelected && styles.reasonCardSelected
                      ]}
                    >
                      <View style={styles.reasonIcon}>
                        <MaterialCommunityIcons 
                          name={reason.icon} 
                          size={24} 
                          color={isSelected ? '#18181b' : '#64748b'} 
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text 
                          variant="bodyLarge" 
                          style={[
                            styles.reasonTitle,
                            isSelected && styles.reasonTitleSelected
                          ]}
                        >
                          {reason.value}
                        </Text>
                        <Text 
                          variant="bodySmall" 
                          style={styles.reasonDescription}
                        >
                          {reason.description}
                        </Text>
                      </View>
                      <View style={[
                        styles.radioButton,
                        isSelected && styles.radioButtonSelected
                      ]}>
                        {isSelected && <View style={styles.radioButtonInner} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedReason === 'Custom' && (
                <View style={styles.customInputContainer}>
                  <TextInput
                    mode="outlined"
                    label="Describe the situation"
                    placeholder="Enter custom reason..."
                    value={customReason}
                    onChangeText={setCustomReason}
                    multiline
                    numberOfLines={4}
                    style={styles.customInput}
                    outlineColor="#e5e7eb"
                    activeOutlineColor="#18181b"
                    outlineStyle={{ borderRadius: 12 }}
                  />
                </View>
              )}
            </View>
          )}

          {/* Step 2: Capture Photo */}
          {step === 2 && (
            <View style={styles.stepContainer}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>2</Text>
                </View>
                <View>
                  <Text variant="titleLarge" style={styles.stepTitle}>
                    Capture Photo
                  </Text>
                  <Text variant="bodyMedium" style={styles.stepSubtitle}>
                    Document the situation
                  </Text>
                </View>
              </View>

              {capturedPhoto ? (
                <View style={styles.photoContainer}>
                  <Image source={{ uri: capturedPhoto.uri }} style={styles.photoPreview} />
                  <View style={styles.photoActions}>
                    <Button
                      mode="outlined"
                      icon="camera-retake-outline"
                      onPress={() => setShowCamera(true)}
                      style={{ flex: 1 }}
                      textColor="#18181b"
                      contentStyle={{ paddingVertical: 8 }}
                    >
                      Retake
                    </Button>
                    <Button
                      mode="text"
                      icon="delete-outline"
                      onPress={() => setCapturedPhoto(null)}
                      textColor="#ef4444"
                    >
                      Remove
                    </Button>
                  </View>
                </View>
              ) : (
                <TouchableOpacity 
                  style={styles.photoTrigger}
                  activeOpacity={0.7}
                  onPress={() => setShowCamera(true)}
                >
                  <MaterialCommunityIcons name="camera-outline" size={48} color="#64748b" />
                  <Text variant="titleMedium" style={styles.photoTriggerText}>
                    Tap to Capture Photo
                  </Text>
                  <Text variant="bodySmall" style={styles.photoTriggerHint}>
                    Clear photo as proof of situation
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <View style={styles.stepContainer}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>3</Text>
                </View>
                <View>
                  <Text variant="titleLarge" style={styles.stepTitle}>
                    Review & Confirm
                  </Text>
                  <Text variant="bodyMedium" style={styles.stepSubtitle}>
                    Verify all information
                  </Text>
                </View>
              </View>

              <View style={styles.reviewCard}>
                <View style={styles.reviewItem}>
                  <MaterialCommunityIcons name="text-box-check-outline" size={20} color="#18181b" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="labelSmall" style={styles.reviewLabel}>
                      REASON
                    </Text>
                    <Text variant="bodyLarge" style={styles.reviewValue}>
                      {selectedReason === 'Custom' ? customReason : selectedReason}
                    </Text>
                  </View>
                </View>

                <Divider style={{ marginVertical: 16 }} />

                <View style={styles.reviewItem}>
                  <MaterialCommunityIcons name="camera-outline" size={20} color="#18181b" />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="labelSmall" style={styles.reviewLabel}>
                      PROOF PHOTO
                    </Text>
                    <Text variant="bodyLarge" style={styles.reviewValue}>
                      Photo captured
                    </Text>
                  </View>
                </View>

                {capturedPhoto && (
                  <Image source={{ uri: capturedPhoto.uri }} style={styles.reviewPhoto} />
                )}
              </View>

              <View style={styles.finalNotice}>
                <MaterialCommunityIcons name="information-outline" size={18} color="#64748b" />
                <Text style={styles.finalNoticeText}>
                  Stock remains allocated. Reattempt delivery or cancel if needed.
                </Text>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomBar}>
        {step > 1 && (
          <Button
            mode="outlined"
            onPress={() => setStep(step - 1)}
            disabled={submitting}
            style={{ flex: 1, marginRight: 8 }}
            textColor="#18181b"
            contentStyle={{ paddingVertical: 8 }}
          >
            Back
          </Button>
        )}
        
        {step < 3 ? (
          <Button
            mode="contained"
            onPress={handleNextStep}
            style={{ flex: 1 }}
            buttonColor="#18181b"
            contentStyle={{ paddingVertical: 8 }}
          >
            Continue
          </Button>
        ) : (
          <Button
            mode="contained"
            onPress={handleSubmit}
            disabled={submitting}
            loading={submitting}
            style={{ flex: 1 }}
            buttonColor="#18181b"
            contentStyle={{ paddingVertical: 8 }}
          >
            {submitting ? 'Processing...' : 'Confirm'}
          </Button>
        )}
      </View>

      {/* Confirmation Modal */}
      <Portal>
        <Modal
          visible={showConfirmDialog}
          onDismiss={() => setShowConfirmDialog(false)}
          contentContainerStyle={styles.modal}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalIcon}>
              <MaterialCommunityIcons name="pause-circle-outline" size={40} color="#18181b" />
            </View>
            
            <Text variant="headlineSmall" style={styles.modalTitle}>
              Mark as Unclaimed?
            </Text>
            
            <Text variant="bodyMedium" style={styles.modalSubtitle}>
              Please confirm this action
            </Text>

            <View style={styles.modalDivider} />

            <View style={styles.modalDetails}>
              <View style={styles.modalRow}>
                <Text variant="labelSmall" style={styles.modalLabel}>ITEM</Text>
                <Text variant="bodyLarge" style={styles.modalValue}>
                  {item.item_name}
                </Text>
              </View>

              <View style={[styles.modalRow, { marginTop: 12 }]}>
                <Text variant="labelSmall" style={styles.modalLabel}>REASON</Text>
                <Text variant="bodyLarge" style={styles.modalValue}>
                  {selectedReason === 'Custom' ? customReason : selectedReason}
                </Text>
              </View>
            </View>

            <View style={styles.modalNotice}>
              <MaterialCommunityIcons name="information-outline" size={18} color="#64748b" />
              <Text style={styles.modalNoticeText}>
                Stock will remain allocated for redelivery
              </Text>
            </View>

            <View style={styles.modalActions}>
              <Button
                mode="outlined"
                onPress={() => setShowConfirmDialog(false)}
                style={{ flex: 1, marginRight: 8 }}
                textColor="#64748b"
                contentStyle={{ paddingVertical: 8 }}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={confirmSubmit}
                style={{ flex: 1 }}
                buttonColor="#18181b"
                contentStyle={{ paddingVertical: 8 }}
              >
                Confirm
              </Button>
            </View>
          </View>
        </Modal>
      </Portal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modernHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    paddingBottom: 8,
    paddingHorizontal: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modernHeaderTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#18181b',
  },
  modernHeaderSubtitle: {
    fontSize: 13,
    color: '#71717a',
    marginTop: 2,
  },
  progressContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  progressBar: {
    height: 3,
    backgroundColor: '#f3f4f6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#18181b',
    borderRadius: 3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  infoCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoLabel: {
    color: '#71717a',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  infoValue: {
    fontWeight: '600',
    color: '#18181b',
  },
  infoSecondary: {
    color: '#a1a1aa',
    marginTop: 2,
  },
  stepContainer: {
    paddingHorizontal: 16,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  stepBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#18181b',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  stepBadgeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  stepTitle: {
    fontWeight: '600',
    color: '#18181b',
  },
  stepSubtitle: {
    color: '#71717a',
    marginTop: 2,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  noticeText: {
    flex: 1,
    color: '#52525b',
    fontSize: 13,
    lineHeight: 18,
  },
  reasonsList: {
    gap: 12,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  reasonCardSelected: {
    borderColor: '#18181b',
    backgroundColor: '#fafafa',
  },
  reasonIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reasonTitle: {
    fontWeight: '500',
    color: '#52525b',
  },
  reasonTitleSelected: {
    color: '#18181b',
    fontWeight: '600',
  },
  reasonDescription: {
    color: '#a1a1aa',
    marginTop: 2,
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d4d4d8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: '#18181b',
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#18181b',
  },
  customInputContainer: {
    marginTop: 20,
  },
  customInput: {
    backgroundColor: '#fff',
  },
  photoTrigger: {
    borderRadius: 12,
    padding: 48,
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#d4d4d8',
    backgroundColor: '#fff',
    marginTop: 8,
  },
  photoTriggerText: {
    color: '#18181b',
    marginTop: 12,
    fontWeight: '500',
  },
  photoTriggerHint: {
    color: '#a1a1aa',
    marginTop: 4,
  },
  photoContainer: {
    marginTop: 8,
  },
  photoPreview: {
    width: '100%',
    height: 240,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  reviewCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    marginTop: 8,
  },
  reviewItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  reviewLabel: {
    color: '#71717a',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  reviewValue: {
    fontWeight: '500',
    color: '#18181b',
  },
  reviewPhoto: {
    width: '100%',
    height: 160,
    borderRadius: 8,
    marginTop: 16,
    backgroundColor: '#f3f4f6',
  },
  finalNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
    gap: 10,
  },
  finalNoticeText: {
    flex: 1,
    color: '#52525b',
    fontSize: 13,
    lineHeight: 18,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    flexDirection: 'row',
    gap: 8,
  },
  // Camera Styles
  cameraHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    paddingHorizontal: 8,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.9)',
  },
  cameraHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraFrame: {
    width: 280,
    height: 280,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 12,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 40,
    backgroundColor: 'rgba(0,0,0,0.9)',
    alignItems: 'center',
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#18181b',
  },
  cameraHint: {
    color: '#fff',
    marginTop: 16,
    fontSize: 14,
  },
  // Error State
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    color: '#18181b',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fef2f2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  errorTitle: {
    fontWeight: '600',
    color: '#18181b',
    marginTop: 8,
  },
  errorSubtitle: {
    textAlign: 'center',
    color: '#71717a',
    marginTop: 8,
    lineHeight: 20,
  },
  errorButton: {
    marginTop: 24,
    paddingHorizontal: 24,
  },
  permissionIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  permissionTitle: {
    fontWeight: '600',
    color: '#18181b',
    marginTop: 8,
  },
  permissionSubtitle: {
    textAlign: 'center',
    color: '#71717a',
    marginTop: 8,
    lineHeight: 20,
  },
  permissionButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  // Modal Styles
  modal: {
    marginHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
  },
  modalIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontWeight: '600',
    textAlign: 'center',
    color: '#18181b',
  },
  modalSubtitle: {
    textAlign: 'center',
    color: '#71717a',
    marginTop: 4,
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 20,
  },
  modalDetails: {
    marginBottom: 16,
  },
  modalRow: {
    gap: 4,
  },
  modalLabel: {
    color: '#71717a',
    letterSpacing: 0.5,
  },
  modalValue: {
    fontWeight: '500',
    color: '#18181b',
  },
  modalNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    gap: 10,
  },
  modalNoticeText: {
    flex: 1,
    color: '#52525b',
    fontSize: 13,
    lineHeight: 18,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
  },
});

export default UnclaimedItemScreen;