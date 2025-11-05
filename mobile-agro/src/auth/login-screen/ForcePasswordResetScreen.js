import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useForcePasswordReset } from '../hooks/useForcePasswordReset';
import { PasswordField } from '../components/PasswordField';
import { AlertMessage } from '../components/AlertMessage';
import { PasswordStrengthBar } from '../components/PasswordStrengthBar';

export const ForcePasswordResetScreen = ({ onResetSuccess, onLogout }) => {
  const {
    formData,
    showPassword,
    setShowPassword,
    loading,
    errors,
    success,
    passwordStrength,
    passwordsMatch,
    handleInputChange,
    handleSubmit,
  } = useForcePasswordReset();

  const onSubmit = async () => {
    Keyboard.dismiss();
    const result = await handleSubmit();
    if (result) {
      onResetSuccess();
    }
  };

  if (success) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.successContainer}>
          <Feather name="check-circle" size={60} color="#22c55e" />
          <Text style={styles.successTitle}>Password Reset Successful</Text>
          <Text style={styles.successMessage}>
            Your password has been updated. You will be redirected to dashboard.
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={onResetSuccess}
          >
            <Text style={styles.buttonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            For security, please reset your password before continuing
          </Text>
        </View>

        <View style={styles.formContainer}>
          {errors.general && <AlertMessage type="error" message={errors.general} />}

          <PasswordField
            label="New Password"
            placeholder="Enter new password"
            value={formData.new_password}
            onChangeText={(value) => handleInputChange('new_password', value)}
            isVisible={showPassword.new_password}
            onToggleVisibility={() =>
              setShowPassword(prev => ({
                ...prev,
                new_password: !prev.new_password,
              }))
            }
            error={errors.new_password}
          />

          {formData.new_password && (
            <PasswordStrengthBar strength={passwordStrength} />
          )}

          <PasswordField
            label="Confirm Password"
            placeholder="Confirm new password"
            value={formData.new_password_confirmation}
            onChangeText={(value) => handleInputChange('new_password_confirmation', value)}
            isVisible={showPassword.confirmation}
            onToggleVisibility={() =>
              setShowPassword(prev => ({
                ...prev,
                confirmation: !prev.confirmation,
              }))
            }
            error={errors.new_password_confirmation}
          />

          {formData.new_password_confirmation && (
            <View style={styles.matchIndicator}>
              <Feather
                name={passwordsMatch ? 'check-circle' : 'x-circle'}
                size={16}
                color={passwordsMatch ? '#22c55e' : '#ef4444'}
              />
              <Text
                style={[
                  styles.matchText,
                  { color: passwordsMatch ? '#22c55e' : '#ef4444' },
                ]}
              >
                {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
              </Text>
            </View>
          )}

          <View style={styles.requirements}>
            <Text style={styles.requirementsTitle}>Password Requirements:</Text>
            <Text style={styles.requirementItem}>• Minimum 8 characters long</Text>
            <Text style={styles.requirementItem}>• Include uppercase and lowercase letters</Text>
            <Text style={styles.requirementItem}>• Include at least one number</Text>
            <Text style={styles.requirementItem}>• Use a unique password</Text>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={onSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>Reset Password</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  formContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  matchIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  matchText: {
    fontSize: 12,
    fontWeight: '600',
  },
  requirements: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  requirementsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#16a34a',
    marginBottom: 8,
  },
  requirementItem: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
  },
  button: {
    backgroundColor: '#16a34a',
    borderRadius: 8,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: '#f5f5f5',
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#22c55e',
    marginTop: 16,
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 32,
  },
});