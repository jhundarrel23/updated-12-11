// ChangePasswordScreen.js
import React, { useState } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity
} from 'react-native';
import {
  TextInput,
  Button,
  IconButton,
  useTheme,
  HelperText
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

// Import hooks
import useCoordinator from '../hooks/useCoordinator';

// Import constants
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

const ChangePasswordScreen = ({ onNavigateBack, onPasswordChanged }) => {
  const theme = useTheme();
  const { changePassword, loading } = useCoordinator();

  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateForm = () => {
    const newErrors = {};

    // Current password validation
    if (!formData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    // New password validation
    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (formData.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.newPassword)) {
      newErrors.newPassword = 'Password must contain uppercase, lowercase, and number';
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Check if new password is same as current
    if (formData.currentPassword && formData.newPassword && 
        formData.currentPassword === formData.newPassword) {
      newErrors.newPassword = 'New password must be different from current password';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleBlur = (field) => {
    setTouched(prev => ({
      ...prev,
      [field]: true
    }));
  };

  const handleSubmit = async () => {
    // Mark all fields as touched
    setTouched({
      currentPassword: true,
      newPassword: true,
      confirmPassword: true
    });

    if (!validateForm()) {
      return;
    }

    const result = await changePassword({
      current_password: formData.currentPassword,
      new_password: formData.newPassword,
      new_password_confirmation: formData.confirmPassword
    });

    if (result.success) {
      Alert.alert(
        'Success',
        'Your password has been changed successfully',
        [
          {
            text: 'OK',
            onPress: () => {
              // Clear form
              setFormData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
              });
              setTouched({});
              
              // Call callback if provided
              if (onPasswordChanged) {
                onPasswordChanged();
              }
              
              // Navigate back if callback provided
              if (onNavigateBack) {
                onNavigateBack();
              }
            }
          }
        ]
      );
    } else {
      Alert.alert(
        'Error',
        result.error || 'Failed to change password. Please try again.'
      );
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const getPasswordStrength = (password) => {
    if (!password) return { strength: 0, label: '', color: COLORS.gray300 };
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;

    if (strength <= 2) return { strength: 1, label: 'Weak', color: COLORS.error };
    if (strength <= 4) return { strength: 2, label: 'Medium', color: COLORS.warning };
    return { strength: 3, label: 'Strong', color: COLORS.success };
  };

  const passwordStrength = getPasswordStrength(formData.newPassword);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={onNavigateBack} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={theme.colors.onSurface} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Change Password
          </Text>
          <View style={styles.placeholder} />
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Info Card */}
          <View style={[styles.infoCard, { backgroundColor: theme.colors.primaryContainer }]}>
            <Icon name="information" size={24} color={theme.colors.primary} />
            <Text style={[styles.infoText, { color: theme.colors.onPrimaryContainer }]}>
              Choose a strong password that you haven't used before. 
              It should be at least 8 characters long.
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Current Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Current Password</Text>
              <TextInput
                mode="outlined"
                value={formData.currentPassword}
                onChangeText={(value) => handleInputChange('currentPassword', value)}
                onBlur={() => handleBlur('currentPassword')}
                secureTextEntry={!showPasswords.current}
                placeholder="Enter your current password"
                error={touched.currentPassword && !!errors.currentPassword}
                style={styles.input}
                outlineColor={COLORS.gray300}
                activeOutlineColor={theme.colors.primary}
                right={
                  <TextInput.Icon
                    icon={showPasswords.current ? "eye-off" : "eye"}
                    onPress={() => togglePasswordVisibility('current')}
                  />
                }
                left={<TextInput.Icon icon="lock-outline" />}
              />
              {touched.currentPassword && errors.currentPassword && (
                <HelperText type="error" visible={true}>
                  {errors.currentPassword}
                </HelperText>
              )}
            </View>

            {/* New Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>New Password</Text>
              <TextInput
                mode="outlined"
                value={formData.newPassword}
                onChangeText={(value) => handleInputChange('newPassword', value)}
                onBlur={() => handleBlur('newPassword')}
                secureTextEntry={!showPasswords.new}
                placeholder="Enter your new password"
                error={touched.newPassword && !!errors.newPassword}
                style={styles.input}
                outlineColor={COLORS.gray300}
                activeOutlineColor={theme.colors.primary}
                right={
                  <TextInput.Icon
                    icon={showPasswords.new ? "eye-off" : "eye"}
                    onPress={() => togglePasswordVisibility('new')}
                  />
                }
                left={<TextInput.Icon icon="lock-outline" />}
              />
              
              {/* Password Strength Indicator */}
              {formData.newPassword && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3].map((level) => (
                      <View
                        key={level}
                        style={[
                          styles.strengthBar,
                          level <= passwordStrength.strength && {
                            backgroundColor: passwordStrength.color
                          }
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.strengthLabel, { color: passwordStrength.color }]}>
                    {passwordStrength.label}
                  </Text>
                </View>
              )}
              
              {touched.newPassword && errors.newPassword && (
                <HelperText type="error" visible={true}>
                  {errors.newPassword}
                </HelperText>
              )}
              
              {/* Password Requirements */}
              {formData.newPassword && !errors.newPassword && (
                <View style={styles.requirements}>
                  <Text style={styles.requirementsTitle}>Password must contain:</Text>
                  <View style={styles.requirementItem}>
                    <Icon 
                      name={formData.newPassword.length >= 8 ? "check-circle" : "circle-outline"} 
                      size={16} 
                      color={formData.newPassword.length >= 8 ? COLORS.success : COLORS.gray400}
                    />
                    <Text style={styles.requirementText}>At least 8 characters</Text>
                  </View>
                  <View style={styles.requirementItem}>
                    <Icon 
                      name={/[A-Z]/.test(formData.newPassword) ? "check-circle" : "circle-outline"} 
                      size={16} 
                      color={/[A-Z]/.test(formData.newPassword) ? COLORS.success : COLORS.gray400}
                    />
                    <Text style={styles.requirementText}>One uppercase letter</Text>
                  </View>
                  <View style={styles.requirementItem}>
                    <Icon 
                      name={/[a-z]/.test(formData.newPassword) ? "check-circle" : "circle-outline"} 
                      size={16} 
                      color={/[a-z]/.test(formData.newPassword) ? COLORS.success : COLORS.gray400}
                    />
                    <Text style={styles.requirementText}>One lowercase letter</Text>
                  </View>
                  <View style={styles.requirementItem}>
                    <Icon 
                      name={/\d/.test(formData.newPassword) ? "check-circle" : "circle-outline"} 
                      size={16} 
                      color={/\d/.test(formData.newPassword) ? COLORS.success : COLORS.gray400}
                    />
                    <Text style={styles.requirementText}>One number</Text>
                  </View>
                </View>
              )}
            </View>

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm New Password</Text>
              <TextInput
                mode="outlined"
                value={formData.confirmPassword}
                onChangeText={(value) => handleInputChange('confirmPassword', value)}
                onBlur={() => handleBlur('confirmPassword')}
                secureTextEntry={!showPasswords.confirm}
                placeholder="Confirm your new password"
                error={touched.confirmPassword && !!errors.confirmPassword}
                style={styles.input}
                outlineColor={COLORS.gray300}
                activeOutlineColor={theme.colors.primary}
                right={
                  <TextInput.Icon
                    icon={showPasswords.confirm ? "eye-off" : "eye"}
                    onPress={() => togglePasswordVisibility('confirm')}
                  />
                }
                left={<TextInput.Icon icon="lock-check-outline" />}
              />
              {touched.confirmPassword && errors.confirmPassword && (
                <HelperText type="error" visible={true}>
                  {errors.confirmPassword}
                </HelperText>
              )}
            </View>
          </View>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            <Button
              mode="contained"
              onPress={handleSubmit}
              loading={loading}
              disabled={loading}
              style={[styles.button, styles.primaryButton]}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonLabel}
            >
              {loading ? 'Changing Password...' : 'Change Password'}
            </Button>
            
            <Button
              mode="outlined"
              onPress={onNavigateBack}
              disabled={loading}
              style={[styles.button, styles.secondaryButton]}
              contentStyle={styles.buttonContent}
              labelStyle={[styles.buttonLabel, { color: theme.colors.primary }]}
            >
              Cancel
            </Button>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    ...TYPOGRAPHY.h3,
    fontWeight: '700',
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.md,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    marginBottom: SPACING.xl,
    gap: SPACING.sm,
  },
  infoText: {
    ...TYPOGRAPHY.body,
    flex: 1,
    lineHeight: 20,
  },
  form: {
    marginBottom: SPACING.xl,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  label: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.white,
  },
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: SPACING.xs,
    flex: 1,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.gray200,
  },
  strengthLabel: {
    ...TYPOGRAPHY.small,
    fontWeight: '600',
    minWidth: 60,
    textAlign: 'right',
  },
  requirements: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.lg,
  },
  requirementsTitle: {
    ...TYPOGRAPHY.smallBold,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  requirementText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    gap: SPACING.sm,
  },
  button: {
    borderRadius: RADIUS.lg,
  },
  buttonContent: {
    paddingVertical: SPACING.sm,
  },
  buttonLabel: {
    ...TYPOGRAPHY.bodyBold,
  },
  primaryButton: {
    elevation: 2,
  },
  secondaryButton: {
    borderWidth: 1.5,
  },
});

export default ChangePasswordScreen;