import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Keyboard,
  Image,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLoginCoordinator } from '../hooks/useLoginCoordinator';
import { InputField } from '../components/InputField';
import { PasswordField } from '../components/PasswordField';
import { AlertMessage } from '../components/AlertMessage';
import { CheckBoxField } from '../components/CheckBoxField';

const { width, height } = Dimensions.get('window');

export const LoginScreen = ({ onLoginSuccess, onNavigateToForgot }) => {
  const { formData, handleChange, handleLogin, error, success, isLoading } = useLoginCoordinator();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const scrollViewRef = useRef(null);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const logoScale = useRef(new Animated.Value(1)).current;
  const headerOpacity = useRef(new Animated.Value(1)).current;
  const compactHeaderOpacity = useRef(new Animated.Value(0)).current;
  const compactHeaderTranslate = useRef(new Animated.Value(-20)).current;
  const contentTranslate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Smooth entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Keyboard listeners
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      (e) => {
        setKeyboardVisible(true);
        
        Animated.parallel([
          Animated.timing(headerOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(logoScale, {
            toValue: 0.3,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(compactHeaderOpacity, {
            toValue: 1,
            duration: 300,
            delay: 150,
            useNativeDriver: true,
          }),
          Animated.timing(compactHeaderTranslate, {
            toValue: 0,
            duration: 300,
            delay: 150,
            useNativeDriver: true,
          }),
          Animated.timing(contentTranslate, {
            toValue: -120,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
      }
    );
    
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
        
        Animated.parallel([
          Animated.timing(compactHeaderOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(compactHeaderTranslate, {
            toValue: -20,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(headerOpacity, {
            toValue: 1,
            duration: 300,
            delay: 100,
            useNativeDriver: true,
          }),
          Animated.timing(logoScale, {
            toValue: 1,
            duration: 300,
            delay: 100,
            useNativeDriver: true,
          }),
          Animated.timing(contentTranslate, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
      }
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const onSubmit = async () => {
    Keyboard.dismiss();

    const result = await handleLogin({ ...formData, rememberMe });
    if (result.success) {
      onLoginSuccess(result.user, result.needsPasswordReset);
    }
  };

  const handleInputFocus = (inputRef) => {
    setTimeout(() => {
      inputRef.current?.measureLayout(
        scrollViewRef.current,
        (x, y) => {
          scrollViewRef.current?.scrollTo({
            y: y - 100,
            animated: true,
          });
        },
        () => {}
      );
    }, 100);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Background Pattern */}
      <View style={styles.backgroundPattern}>
        <View style={[styles.circle, styles.circle1]} />
        <View style={[styles.circle, styles.circle2]} />
        <View style={[styles.circle, styles.circle3]} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        enabled
      >
        <ScrollView 
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          enableOnAndroid={true}
        >
          {/* Animated Header Section */}
          <Animated.View 
            style={[
              styles.header,
              {
                opacity: headerOpacity,
                transform: [
                  { translateY: slideAnim },
                  { scale: logoScale }
                ],
              },
            ]}
            pointerEvents={keyboardVisible ? 'none' : 'auto'}
          >
            <Image
              source={require('../components/assets/image/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>AgroConnect</Text>
            <Text style={styles.subtitle}>Coordinator Portal</Text>
            <View style={styles.headerDivider} />
          </Animated.View>

          {/* Compact Header - Shows when keyboard is visible, positioned above form */}
          <Animated.View 
            style={[
              styles.compactHeader,
              {
                opacity: compactHeaderOpacity,
                transform: [{ translateY: compactHeaderTranslate }],
              },
            ]}
            pointerEvents={keyboardVisible ? 'auto' : 'none'}
          >
            <Text style={styles.compactTitle}>Coordinator Login</Text>
          </Animated.View>

          {/* Animated Form Section */}
          <Animated.View 
            style={[
              styles.formContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: contentTranslate }],
              },
            ]}
          >
            {/* Alert Messages */}
            {error ? <AlertMessage type="error" message={error} /> : null}
            {success ? <AlertMessage type="success" message={success} /> : null}

            {/* Email or Username Input */}
            <View ref={emailInputRef}>
              <InputField
                label="Email or Username"
                placeholder="Enter your email or username"
                value={formData.emailOrUsername}
                onChangeText={(value) => handleChange('emailOrUsername', value)}
                onFocus={() => handleInputFocus(emailInputRef)}
              />
            </View>

            {/* Password Input */}
            <View ref={passwordInputRef}>
              <PasswordField
                label="Password"
                placeholder="Enter your password"
                value={formData.password}
                onChangeText={(value) => handleChange('password', value)}
                isVisible={showPassword}
                onToggleVisibility={() => setShowPassword(!showPassword)}
                onFocus={() => handleInputFocus(passwordInputRef)}
              />
            </View>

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

            {/* Footer Text */}
            <Text style={styles.footerText}>
              Secure access to your coordinator dashboard
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8faf9',
  },
  keyboardAvoid: {
    flex: 1,
  },
  backgroundPattern: {
    position: 'absolute',
    width: width,
    height: height,
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
    borderRadius: 1000,
    opacity: 0.05,
  },
  circle1: {
    width: 400,
    height: 400,
    backgroundColor: '#16a34a',
    top: -100,
    right: -100,
  },
  circle2: {
    width: 300,
    height: 300,
    backgroundColor: '#16a34a',
    bottom: -50,
    left: -50,
  },
  circle3: {
    width: 200,
    height: 200,
    backgroundColor: '#16a34a',
    top: '40%',
    right: -80,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 400,
  },
  compactHeader: {
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 12,
  },
  compactTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    letterSpacing: -0.3,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    width: 180,
    height: 180,
    marginBottom: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '500',
  },
  headerDivider: {
    width: 60,
    height: 3,
    backgroundColor: '#16a34a',
    borderRadius: 2,
    marginTop: 12,
  },
  formContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  forgotLink: {
    color: '#16a34a',
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#16a34a',
    borderRadius: 12,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#16a34a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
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
    letterSpacing: 0.3,
  },
  footerText: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 20,
    fontWeight: '500',
  },
});