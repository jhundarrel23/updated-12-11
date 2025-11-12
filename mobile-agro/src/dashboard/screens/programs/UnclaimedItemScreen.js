// src/dashboard/screens/programs/UnclaimedItemScreen.js - FIXED & ENHANCED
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
  Chip,
  ActivityIndicator,
  ProgressBar
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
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
  const [step, setStep] = useState(1); // 1: Reason, 2: Photo, 3: Review
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [step]);

  // ✅ NEW: Status validation
  React.useEffect(() => {
    if (item.status !== 'out_for_delivery') {
      Alert.alert(
        'Invalid Status',
        `Cannot mark as unclaimed. Item status is "${item.status}". Only items that are out for delivery can be marked as unclaimed.`,
        [{ text: 'Go Back', onPress: onNavigateBack }]
      );
    }
  }, [item.status]);

  // ✅ NEW: If item is not out for delivery, show error screen
  if (item.status !== 'out_for_delivery') {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Mark as Unclaimed</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={80} color={theme.colors.error} />
          <Text variant="headlineSmall" style={{ marginTop: 16, fontWeight: 'bold' }}>
            Cannot Mark as Unclaimed
          </Text>
          <Text style={{ marginTop: 8, textAlign: 'center', paddingHorizontal: 32, color: theme.colors.onSurfaceVariant }}>
            Item status is "{item.status}". Only items that are out for delivery can be marked as unclaimed.
          </Text>
          <Button 
            mode="contained" 
            onPress={onNavigateBack} 
            style={{ marginTop: 24 }}
            icon="arrow-left"
          >
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  const reasons = [
    {
      value: 'Beneficiary not home',
      icon: 'account-off',
      color: '#f59e0b',
      gradient: ['#fef3c7', '#fde68a'],
      description: 'Will attempt delivery later'
    },
    {
      value: 'Gate locked, nobody present',
      icon: 'lock',
      color: '#8b5cf6',
      gradient: ['#f3e8ff', '#e9d5ff'],
      description: 'House secured, try again'
    },
    {
      value: 'Beneficiary at work',
      icon: 'briefcase',
      color: '#06b6d4',
      gradient: ['#cffafe', '#a5f3fc'],
      description: 'Schedule for evening delivery'
    },
    {
      value: 'Reschedule requested',
      icon: 'calendar-clock',
      color: '#10b981',
      gradient: ['#d1fae5', '#a7f3d0'],
      description: 'Beneficiary asked to reschedule'
    },
    {
      value: 'Temporary absence',
      icon: 'map-marker-off',
      color: '#6366f1',
      gradient: ['#e0e7ff', '#c7d2fe'],
      description: 'Out of town, back soon'
    },
    {
      value: 'Custom',
      icon: 'pencil',
      color: '#64748b',
      gradient: ['#f1f5f9', '#e2e8f0'],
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

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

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
        '✅ Success',
        'Item marked as unclaimed. Stock remains allocated for redelivery.',
        [{ 
          text: 'OK', 
          onPress: () => onNavigateBack() 
        }]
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
            <MaterialCommunityIcons name="camera-off" size={80} color={theme.colors.error} />
            <Text style={[styles.errorText, { color: theme.colors.onBackground, marginTop: 16 }]}>
              Camera access required
            </Text>
            <Text style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: 8, paddingHorizontal: 32 }}>
              We need camera permission to capture proof photo
            </Text>
            <Button mode="contained" onPress={requestPermission} style={{ marginTop: 32, paddingHorizontal: 24 }}>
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
        <View style={[styles.cameraHeader]}>
          <IconButton icon="close" size={24} iconColor="#fff" onPress={() => setShowCamera(false)} />
          <Text style={[styles.headerTitle, { color: '#fff', flex: 1 }]}>Capture Proof Photo</Text>
        </View>
        <CameraView ref={cameraRef} style={styles.camera} facing="back">
          <View style={styles.cameraOverlay}>
            <View style={styles.cameraFrame} />
          </View>
        </CameraView>
        <View style={styles.cameraControls}>
          <View style={styles.cameraButtonContainer}>
            <TouchableOpacity onPress={handleTakePhoto} style={styles.captureButton}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
          </View>
          <Text style={styles.cameraHint}>Position proof clearly in frame</Text>
        </View>
      </View>
    );
  }

  const progress = step / 3;

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      {/* Header */}
      <LinearGradient
        colors={['#f59e0b', '#d97706']}
        style={styles.gradientHeader}
      >
        <View style={styles.headerRow}>
          <IconButton icon="arrow-left" size={24} iconColor="#fff" onPress={onNavigateBack} />
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitleWhite}>Mark as Unclaimed</Text>
            <Text style={styles.headerSubtitle}>Step {step} of 3</Text>
          </View>
          <MaterialCommunityIcons name="pause-circle-outline" size={28} color="#fff" />
        </View>
        <ProgressBar progress={progress} color="#fff" style={{ height: 4 }} />
      </LinearGradient>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Item Info Card */}
        <Card style={styles.itemCard} elevation={2}>
          <Card.Content>
            <View style={styles.itemHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#fef3c7' }]}>
                <MaterialCommunityIcons name="package-variant-closed" size={28} color="#f59e0b" />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text variant="titleLarge" style={styles.itemName}>
                  {item.item_name}
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                  Quantity: {item.quantity} {item.unit}
                </Text>
              </View>
            </View>

            {beneficiary && (
              <>
                <Divider style={{ marginVertical: 16 }} />
                <View style={styles.beneficiaryInfo}>
                  <View style={[styles.iconCircle, { backgroundColor: '#dbeafe' }]}>
                    <MaterialCommunityIcons name="account" size={24} color="#2563eb" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="titleMedium" style={{ fontWeight: '600' }}>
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

        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Step 1: Select Reason */}
          {step === 1 && (
            <Card style={styles.stepCard} elevation={1}>
              <Card.Content>
                <View style={styles.stepHeader}>
                  <View style={[styles.stepBadge, { backgroundColor: '#f59e0b' }]}>
                    <Text style={styles.stepBadgeText}>1</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="titleLarge" style={styles.stepTitle}>
                      Select Reason
                    </Text>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                      Why is delivery postponed?
                    </Text>
                  </View>
                </View>

                <View style={styles.infoBanner}>
                  <MaterialCommunityIcons name="information" size={20} color="#0369a1" />
                  <Text style={styles.infoBannerText}>
                    Stock will remain allocated for redelivery.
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
                      >
                        <LinearGradient
                          colors={isSelected ? ['#fef3c7', '#fde68a'] : ['#f8fafc', '#f8fafc']}
                          style={[
                            styles.reasonCard,
                            { 
                              borderColor: isSelected ? '#f59e0b' : 'transparent',
                              borderWidth: 2
                            }
                          ]}
                        >
                          <LinearGradient
                            colors={reason.gradient}
                            style={styles.reasonIcon}
                          >
                            <MaterialCommunityIcons 
                              name={reason.icon} 
                              size={26} 
                              color={reason.color} 
                            />
                          </LinearGradient>
                          <View style={{ flex: 1 }}>
                            <Text 
                              variant="bodyLarge" 
                              style={{ 
                                fontWeight: '600',
                                color: isSelected ? '#78350f' : theme.colors.onSurface
                              }}
                            >
                              {reason.value}
                            </Text>
                            <Text 
                              variant="bodySmall" 
                              style={{ 
                                color: isSelected ? '#92400e' : theme.colors.onSurfaceVariant,
                                marginTop: 4 
                              }}
                            >
                              {reason.description}
                            </Text>
                          </View>
                          <View style={[
                            styles.checkCircle,
                            { 
                              backgroundColor: isSelected ? '#f59e0b' : 'transparent',
                              borderColor: isSelected ? '#f59e0b' : theme.colors.outline
                            }
                          ]}>
                            {isSelected && (
                              <MaterialCommunityIcons name="check" size={18} color="#fff" />
                            )}
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {selectedReason === 'Custom' && (
                  <View style={{ marginTop: 20 }}>
                    <TextInput
                      mode="outlined"
                      label="Custom Reason"
                      placeholder="Describe the situation..."
                      value={customReason}
                      onChangeText={setCustomReason}
                      multiline
                      numberOfLines={4}
                      style={{ backgroundColor: theme.colors.surface }}
                      outlineColor={theme.colors.outline}
                      activeOutlineColor="#f59e0b"
                    />
                  </View>
                )}
              </Card.Content>
            </Card>
          )}

          {/* Step 2: Capture Photo */}
          {step === 2 && (
            <Card style={styles.stepCard} elevation={1}>
              <Card.Content>
                <View style={styles.stepHeader}>
                  <View style={[styles.stepBadge, { backgroundColor: '#f59e0b' }]}>
                    <Text style={styles.stepBadgeText}>2</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="titleLarge" style={styles.stepTitle}>
                      Capture Proof Photo
                    </Text>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                      Document the situation
                    </Text>
                  </View>
                </View>

                {capturedPhoto ? (
                  <View style={styles.photoPreviewContainer}>
                    <Image source={{ uri: capturedPhoto.uri }} style={styles.photoPreview} />
                    <View style={styles.photoOverlay}>
                      <Chip icon="check-circle" style={styles.successChip} textStyle={{ color: '#fff' }}>
                        Photo Captured
                      </Chip>
                    </View>
                    <View style={styles.photoActions}>
                      <Button
                        mode="outlined"
                        icon="camera-retake"
                        onPress={() => setShowCamera(true)}
                        style={{ flex: 1 }}
                        textColor="#f59e0b"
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
                  <TouchableOpacity 
                    style={[styles.cameraTrigger, { 
                      backgroundColor: '#fef3c7',
                      borderColor: '#fde68a'
                    }]}
                    activeOpacity={0.8}
                    onPress={() => setShowCamera(true)}
                  >
                    <MaterialCommunityIcons name="camera-plus" size={48} color="#f59e0b" />
                    <Text variant="titleMedium" style={{ color: '#f59e0b', marginTop: 12, fontWeight: '600' }}>
                      Tap to Capture Photo
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                      Take a clear photo as proof
                    </Text>
                  </TouchableOpacity>
                )}
              </Card.Content>
            </Card>
          )}

          {/* Step 3: Review & Confirm */}
          {step === 3 && (
            <Card style={styles.stepCard} elevation={1}>
              <Card.Content>
                <View style={styles.stepHeader}>
                  <View style={[styles.stepBadge, { backgroundColor: '#f59e0b' }]}>
                    <Text style={styles.stepBadgeText}>3</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="titleLarge" style={styles.stepTitle}>
                      Review & Confirm
                    </Text>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                      Verify all information
                    </Text>
                  </View>
                </View>

                <View style={styles.reviewSection}>
                  <View style={styles.reviewItem}>
                    <MaterialCommunityIcons name="text-box-check" size={24} color="#10b981" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        REASON
                      </Text>
                      <Text variant="bodyLarge" style={{ fontWeight: '600', marginTop: 4 }}>
                        {selectedReason === 'Custom' ? customReason : selectedReason}
                      </Text>
                    </View>
                  </View>

                  <Divider style={{ marginVertical: 16 }} />

                  <View style={styles.reviewItem}>
                    <MaterialCommunityIcons name="camera" size={24} color="#10b981" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        PROOF PHOTO
                      </Text>
                      <Text variant="bodyLarge" style={{ fontWeight: '600', marginTop: 4 }}>
                        Photo captured successfully
                      </Text>
                    </View>
                  </View>

                  {capturedPhoto && (
                    <Image source={{ uri: capturedPhoto.uri }} style={styles.reviewPhoto} />
                  )}
                </View>

                <View style={[styles.warningBox, { backgroundColor: '#e0f2fe' }]}>
                  <MaterialCommunityIcons name="information" size={20} color="#0369a1" />
                  <Text style={[styles.warningText, { color: '#075985' }]}>
                    Stock remains allocated for redelivery. You can reattempt later or cancel if needed.
                  </Text>
                </View>
              </Card.Content>
            </Card>
          )}
        </Animated.View>
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <View style={styles.actionRow}>
          {step > 1 && (
            <Button
              mode="outlined"
              onPress={() => setStep(step - 1)}
              disabled={submitting}
              style={{ flex: 1, marginRight: 8 }}
              icon="arrow-left"
              textColor="#f59e0b"
            >
              Back
            </Button>
          )}
          
          {step < 3 ? (
            <Button
              mode="contained"
              onPress={handleNextStep}
              style={{ flex: 1 }}
              buttonColor="#f59e0b"
              icon="arrow-right"
              contentStyle={{ flexDirection: 'row-reverse' }}
            >
              Next Step
            </Button>
          ) : (
            <Button
              mode="contained"
              onPress={handleSubmit}
              disabled={submitting}
              loading={submitting}
              style={{ flex: 1 }}
              buttonColor="#d97706"
              icon="pause-circle"
            >
              {submitting ? 'Processing...' : 'Mark as Unclaimed'}
            </Button>
          )}
        </View>
      </View>

      {/* Custom Confirmation Dialog */}
      {showConfirmDialog && (
        <View style={styles.dialogOverlay}>
          <TouchableOpacity 
            style={styles.dialogBackdrop} 
            activeOpacity={1} 
            onPress={() => setShowConfirmDialog(false)}
          />
          <View style={styles.dialogContainer}>
            <Card style={styles.dialogCard} elevation={8}>
              <Card.Content>
                {/* Header */}
                <View style={styles.dialogHeader}>
                  <View style={[styles.dialogIcon, { backgroundColor: '#fef3c7' }]}>
                    <MaterialCommunityIcons name="pause-circle" size={32} color="#f59e0b" />
                  </View>
                  <Text variant="headlineSmall" style={styles.dialogTitle}>
                    Mark as Unclaimed?
                  </Text>
                  <Text variant="bodyMedium" style={[styles.dialogSubtitle, { color: theme.colors.onSurfaceVariant }]}>
                    Please confirm this action
                  </Text>
                </View>

                <Divider style={{ marginVertical: 16 }} />

                {/* Details */}
                <View style={styles.dialogDetails}>
                  <View style={styles.dialogRow}>
                    <MaterialCommunityIcons name="package-variant" size={20} color="#64748b" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        ITEM
                      </Text>
                      <Text variant="bodyLarge" style={{ fontWeight: '600', marginTop: 2 }}>
                        {item.item_name}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.dialogRow, { marginTop: 12 }]}>
                    <MaterialCommunityIcons name="text-box-check" size={20} color="#64748b" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        REASON
                      </Text>
                      <Text variant="bodyLarge" style={{ fontWeight: '600', marginTop: 2 }}>
                        {selectedReason === 'Custom' ? customReason : selectedReason}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Info Box */}
                <View style={[styles.dialogInfoBox, { backgroundColor: '#fef3c7' }]}>
                  <MaterialCommunityIcons name="information-outline" size={20} color="#f59e0b" />
                  <Text style={[styles.dialogInfoText, { color: '#92400e' }]}>
                    Stock will remain allocated. You can reattempt delivery later.
                  </Text>
                </View>

                {/* Actions */}
                <View style={styles.dialogActions}>
                  <Button
                    mode="outlined"
                    onPress={() => setShowConfirmDialog(false)}
                    style={{ flex: 1, marginRight: 8 }}
                    textColor="#64748b"
                  >
                    Cancel
                  </Button>
                  <Button
                    mode="contained"
                    onPress={confirmSubmit}
                    style={{ flex: 1 }}
                    buttonColor="#f59e0b"
                    icon="check"
                  >
                    Confirm
                  </Button>
                </View>
              </Card.Content>
            </Card>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientHeader: {
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    paddingBottom: 8,
    elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 12,
  },
  headerTitleWhite: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#fef3c7',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 140,
  },
  itemCard: {
    margin: 16,
    marginBottom: 12,
    borderRadius: 16,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemName: {
    fontWeight: '700',
  },
  beneficiaryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBadgeText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  stepTitle: {
    fontWeight: '700',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e0f2fe',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
  },
  infoBannerText: {
    flex: 1,
    color: '#075985',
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
    borderRadius: 16,
    gap: 12,
  },
  reasonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraTrigger: {
    borderRadius: 16,
    padding: 48,
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    marginTop: 16,
  },
  photoPreviewContainer: {
    marginTop: 16,
  },
  photoPreview: {
    width: '100%',
    height: 250,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
  },
  photoOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  successChip: {
    backgroundColor: '#10b981',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  reviewSection: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
  },
  reviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewPhoto: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginTop: 16,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cameraHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    paddingHorizontal: 8,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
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
    borderWidth: 3,
    borderColor: '#fff',
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  cameraControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 32,
    backgroundColor: 'rgba(0,0,0,0.8)',
    alignItems: 'center',
  },
  cameraButtonContainer: {
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#f59e0b',
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f59e0b',
  },
  cameraHint: {
    color: '#fff',
    marginTop: 16,
    fontSize: 14,
  },
  // Dialog Styles
  dialogOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  dialogBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  dialogContainer: {
    width: '90%',
    maxWidth: 400,
  },
  dialogCard: {
    borderRadius: 20,
  },
  dialogHeader: {
    alignItems: 'center',
    paddingTop: 8,
  },
  dialogIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  dialogTitle: {
    fontWeight: '700',
    textAlign: 'center',
  },
  dialogSubtitle: {
    textAlign: 'center',
    marginTop: 4,
  },
  dialogDetails: {
    marginVertical: 8,
  },
  dialogRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dialogInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
    gap: 10,
  },
  dialogInfoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  dialogActions: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 8,
  },
});

export default UnclaimedItemScreen;