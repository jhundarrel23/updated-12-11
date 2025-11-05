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
import { useLoginCoordinator } from '../hooks/useLoginCoordinator';
import { InputField } from '../components/InputField';
import { PasswordField } from '../components/PasswordField';
import { AlertMessage } from '../components/AlertMessage';
import { CheckBoxField } from '../components/CheckBoxField';

export const LoginScreen = ({ onLoginSuccess, onNavigateToForgot }) => {
  const { formData, handleChange, handleLogin, error, success, isLoading } = useLoginCoordinator();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const onSubmit = async () => {
    Keyboard.dismiss();
    const result = await handleLogin({ ...formData, rememberMe });
    if (result.success) {
      onLoginSuccess(result.user, result.needsPasswordReset);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.header}>
          <Feather name="home" size={40} color="#16a34a" />
          <Text style={styles.title}>AgroConnect</Text>
          <Text style={styles.subtitle}>Coordinator Portal</Text>
        </View>

        {/* Form Section */}
        <View style={styles.formContainer}>
          {/* Alert Messages */}
          {error ? <AlertMessage type="error" message={error} /> : null}
          {success ? <AlertMessage type="success" message={success} /> : null}

          {/* Email or Username Input */}
          <InputField
            label="Email or Username"
            placeholder="Enter your email or username"
            value={formData.emailOrUsername}
            onChangeText={(value) => handleChange('emailOrUsername', value)}
          />

          {/* Password Input */}
          <PasswordField
            label="Password"
            placeholder="Enter your password"
            value={formData.password}
            onChangeText={(value) => handleChange('password', value)}
            isVisible={showPassword}
            onToggleVisibility={() => setShowPassword(!showPassword)}
          />

          {/* Options Container */}
          <View style={styles.optionsContainer}>
            <CheckBoxField
              label="Remember me"
              checked={rememberMe}
              onChange={setRememberMe}
            />
            <TouchableOpacity onPress={onNavigateToForgot}>
              <Text style={styles.forgotLink}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          {/* Sign In Button */}
          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={onSubmit}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            <View style={styles.buttonInner}>
              {isLoading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <View style={styles.buttonContent}>
                  <Text style={styles.buttonText}>Sign In</Text>
                  <Feather name="arrow-right" size={20} color="white" />
                </View>
              )}
            </View>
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
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  formContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  forgotLink: {
    color: '#15803d',
    fontSize: 14,
    fontWeight: '600',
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
  buttonInner: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});