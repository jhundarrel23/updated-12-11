// src/dashboard/screens/programs/DamagedItemScreen.js - UPDATED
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
  Divider,
  ActivityIndicator
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import useDistribution from './hooks/useDistribution';

const DamagedItemScreen = ({ 
  item,
  beneficiary,
  programId,
  onNavigate,
  onNavigateBack 
}) => {
  const theme = useTheme();
  const cameraRef = useRef(null);
  const { markAsDamaged, submitting } = useDistribution();
  
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [damageType, setDamageType] = useState('');
  const [description, setDescription] = useState('');

  const damageTypes = [
    { label: 'Physical Damage', icon: 'package-variant-closed-remove', color: '#ef4444' },
    { label: 'Water Damage', icon: 'water-alert', color: '#3b82f6' },
    { label: 'Torn/Broken', icon: 'alert', color: '#f59e0b' },
    { label: 'Expired/Spoiled', icon: 'clock-alert', color: '#8b5cf6' },
    { label: 'Manufacturing Defect', icon: 'cog-off', color: '#ec4899' },
    { label: 'Transport Damage', icon: 'truck-alert', color: '#f97316' },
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
    if (!capturedPhoto) {
      Alert.alert('Photo Required', 'Please capture a photo of the damaged item');
      return;
    }

    if (!damageType) {
      Alert.alert('Required', 'Please select the type of damage');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Required', 'Please describe the damage');
      return;
    }

    Alert.alert(
      'Report Damaged Item',
      `This item will be marked as damaged and removed from distribution.\n\nDamage Type: ${damageType}\n\nContinue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            const result = await markAsDamaged(item.id, {
              photo: `data:image/jpeg;base64,${capturedPhoto.base64}`,
              remarks: `${damageType}: ${description.trim()}`
            });
            
            if (result.success) {
              Alert.alert(
                'Success',
                'Item marked as damaged',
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
          <Text style={[styles.headerTitle, { color: '#fff' }]}>Capture Damage Photo</Text>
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
          <MaterialCommunityIcons name="package-variant-closed-remove" size={24} color="#b91c1c" />
          <Text style={styles.headerTitle}>Report Damaged Item</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Alert Banner */}
        <Card style={[styles.alertCard, { backgroundColor: '#fef2f2' }]}>
          <Card.Content>
            <View style={styles.alertContent}>
              <MaterialCommunityIcons name="alert" size={20} color="#b91c1c" />
              <Text style={[styles.alertText, { color: '#991b1b' }]}>
                Document the damage with a photo and description. This item will be removed from distribution.
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Item & Beneficiary Info */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
              ITEM DETAILS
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

        {/* Photo Section */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.photoHeader}>
              <View>
                <Text variant="titleMedium" style={styles.sectionTitle}>
                  Damage Photo
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  Take a clear photo of the damage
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
              <View style={styles.photoContainer}>
                <Image source={{ uri: capturedPhoto.uri }} style={styles.photoPreview} />
                <View style={styles.photoActions}>
                  <Button
                    mode="outlined"
                    icon="camera-retake"
                    onPress={() => setShowCamera(true)}
                    style={{ flex: 1 }}
                  >
                    Retake Photo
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
                mode="contained-tonal"
                icon="camera"
                onPress={() => setShowCamera(true)}
                style={styles.cameraButton}
                contentStyle={{ paddingVertical: 12 }}
              >
                Take Photo of Damage
              </Button>
            )}
          </Card.Content>
        </Card>

        {/* Damage Type */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Type of Damage *
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
              Select the type that best describes the damage
            </Text>

            <View style={styles.damageTypeGrid}>
              {damageTypes.map((type, index) => {
                const isSelected = damageType === type.label;
                return (
                  <View 
                    key={index}
                    style={[
                      styles.damageTypeCard,
                      { 
                        backgroundColor: isSelected ? `${type.color}15` : theme.colors.surfaceVariant,
                        borderColor: isSelected ? type.color : 'transparent',
                        borderWidth: isSelected ? 2 : 0
                      }
                    ]}
                    onTouchEnd={() => setDamageType(type.label)}
                  >
                    <MaterialCommunityIcons 
                      name={type.icon} 
                      size={28} 
                      color={isSelected ? type.color : theme.colors.onSurfaceVariant} 
                    />
                    <Text 
                      variant="bodySmall" 
                      style={{ 
                        color: isSelected ? type.color : theme.colors.onSurface,
                        fontWeight: isSelected ? '600' : '400',
                        textAlign: 'center',
                        marginTop: 8
                      }}
                    >
                      {type.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card.Content>
        </Card>

        {/* Description */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Damage Description *
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Provide detailed information about the damage
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Describe the damage, when it occurred, and any other relevant details..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={5}
              style={{ backgroundColor: 'transparent' }}
            />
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
            style={[styles.submitButton, { backgroundColor: '#b91c1c' }]}
            contentStyle={{ paddingVertical: 12 }}
          >
            {submitting ? 'Processing...' : 'Report as Damaged'}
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
  photoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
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
  damageTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  damageTypeCard: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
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

export default DamagedItemScreen;