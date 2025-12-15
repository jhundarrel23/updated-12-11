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
  
  // 🆕 Use the NEW markItemAsDamaged function
  const { markItemAsDamaged, submitting } = useDistribution();
  
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [damageType, setDamageType] = useState('');
  const [description, setDescription] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  // 🆕 Updated damage types with proper mapping to backend values
  const damageTypes = [
    { 
      label: 'Transit Damage', 
      value: 'transit',
      icon: 'truck-alert', 
      color: '#f97316',
      description: 'Damaged during transportation'
    },
    { 
      label: 'Handling Damage', 
      value: 'handling',
      icon: 'package-variant-closed-remove', 
      color: '#ef4444',
      description: 'Damaged during loading/unloading'
    },
    { 
      label: 'Weather Damage', 
      value: 'weather',
      icon: 'water-alert', 
      color: '#3b82f6',
      description: 'Exposed to rain/heat/moisture'
    },
    { 
      label: 'Accident', 
      value: 'accident',
      icon: 'alert', 
      color: '#f59e0b',
      description: 'Dropped or involved in accident'
    },
    { 
      label: 'Defective Item', 
      value: 'defective',
      icon: 'cog-off', 
      color: '#8b5cf6',
      description: 'Manufacturing or quality defect'
    },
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

  // 🆕 Updated submit handler with proper validation and data structure
  const handleSubmit = async () => {
    // Validation
    if (!capturedPhoto) {
      Alert.alert('Photo Required', 'Please capture a photo of the damaged item');
      return;
    }

    if (!damageType) {
      Alert.alert('Required', 'Please select the type of damage');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Required', 'Please describe the damage in detail');
      return;
    }

    const selectedType = damageTypes.find(t => t.value === damageType);

    Alert.alert(
      'Report Damaged Item',
      `This item will be marked as damaged and returned to MAO for inspection.\n\nType: ${selectedType?.label}\nDescription: ${description.trim().substring(0, 50)}...\n\nContinue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            // 🆕 Use the NEW API structure
            const result = await markItemAsDamaged(item.id, {
              damage_type: damageType,                           // Required: transit|handling|weather|accident|defective
              reason: description.trim(),                        // Required: Main description
              damage_photo: `data:image/jpeg;base64,${capturedPhoto.base64}`, // Required: Base64 photo
              additional_notes: additionalNotes.trim() || null, // Optional: Additional details
            });
            
            if (result.success) {
              Alert.alert(
                'Damage Reported',
                result.message + '\n\nNext Steps:\n' + 
                (result.data?.next_steps?.join('\n') || 'Return damaged items to MAO office for inspection.'),
                [
                  { 
                    text: 'OK', 
                    onPress: () => {
                      console.log('Damage report successful:', result.data);
                      onNavigateBack();
                    }
                  }
                ]
              );
            } else {
              Alert.alert('Error', result.error || 'Failed to report damage');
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
                Document the damage with a photo and description. The item will be returned to MAO for inspection and inventory adjustment.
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
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  Status: {item.status?.replace('_', ' ').toUpperCase()}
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
                      {beneficiary.full_name || beneficiary.name}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                      {beneficiary.rsbsa_number || 'No RSBSA'}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {beneficiary.barangay}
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
                  Take a clear photo showing the damage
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

        {/* Damage Type - 🆕 Updated with value-based selection */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Type of Damage *
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
              Select the category that best describes the damage
            </Text>

            <View style={styles.damageTypeGrid}>
              {damageTypes.map((type, index) => {
                const isSelected = damageType === type.value;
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
                    onTouchEnd={() => setDamageType(type.value)} // 🆕 Use value instead of label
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
                    {isSelected && (
                      <MaterialCommunityIcons 
                        name="check-circle" 
                        size={16} 
                        color={type.color}
                        style={{ position: 'absolute', top: 8, right: 8 }}
                      />
                    )}
                  </View>
                );
              })}
            </View>
          </Card.Content>
        </Card>

        {/* Description - 🆕 Updated label and placeholder */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Damage Description *
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Explain what happened and how the damage occurred
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Example: Box fell during loading, items inside were crushed and packaging torn..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              style={{ backgroundColor: 'transparent' }}
              maxLength={500}
            />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4, textAlign: 'right' }}>
              {description.length}/500
            </Text>
          </Card.Content>
        </Card>

        {/* 🆕 Additional Notes Section */}
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Additional Notes (Optional)
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Any other relevant information
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Other details, witness information, circumstances, etc."
              value={additionalNotes}
              onChangeText={setAdditionalNotes}
              multiline
              numberOfLines={3}
              style={{ backgroundColor: 'transparent' }}
              maxLength={1000}
            />
          </Card.Content>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <Button
            mode="contained"
            icon="check-circle"
            onPress={handleSubmit}
            disabled={submitting || !capturedPhoto || !damageType || !description.trim()}
            loading={submitting}
            style={[
              styles.submitButton, 
              { 
                backgroundColor: (!capturedPhoto || !damageType || !description.trim()) 
                  ? theme.colors.surfaceDisabled 
                  : '#b91c1c' 
              }
            ]}
            contentStyle={{ paddingVertical: 12 }}
          >
            {submitting ? 'Reporting Damage...' : 'Report as Damaged'}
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
    position: 'relative',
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