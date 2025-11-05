import React, { useState, useEffect } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { Text, TouchableOpacity } from 'react-native';
// Import Screens
import { LoginScreen } from './src/auth/login-screen/LoginScreen';
import { ForgotPasswordScreen } from './src/auth/login-screen/ForgotPasswordScreen';
import { ForcePasswordResetScreen } from './src/auth/login-screen/ForcePasswordResetScreen';

// Import Dashboard Components
import DashboardLayout from './src/dashboard/layouts/DashboardLayout';
import HomeScreen from './src/dashboard/screens/HomeScreen';

// Import Profile Components
import { ProfileScreen } from './src/profile';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('loading');
  const [user, setUser] = useState(null);
  const [needsPasswordReset, setNeedsPasswordReset] = useState(false);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userStr = await AsyncStorage.getItem('user');

      if (token && userStr) {
        const userData = JSON.parse(userStr);
        setUser(userData);

        // Check if user needs to reset password
        if (userData.must_reset_password) {
          setCurrentScreen('forceReset');
          setNeedsPasswordReset(true);
        } else {
          setCurrentScreen('dashboard');
        }
      } else {
        // No token, show login screen
        setCurrentScreen('login');
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setCurrentScreen('login');
    }
  };

  const handleLoginSuccess = (userData, needsReset) => {
    setUser(userData);

    if (needsReset) {
      setCurrentScreen('forceReset');
      setNeedsPasswordReset(true);
    } else {
      setCurrentScreen('dashboard');
    }
  };

  const handleNavigateToForgot = () => {
    setCurrentScreen('forgotPassword');
  };

  const handleBackToLogin = () => {
    setCurrentScreen('login');
  };

  const handleResetSuccess = () => {
    setNeedsPasswordReset(false);
    setCurrentScreen('dashboard');
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('rememberMe');
      setUser(null);
      setCurrentScreen('login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Loading screen while checking auth status
  if (currentScreen === 'loading') {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#16a34a" />
        <StatusBar style="auto" />
      </View>
    );
  }

  // Login Screen
  if (currentScreen === 'login') {
    return (
      <>
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onNavigateToForgot={handleNavigateToForgot}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  // Forgot Password Screen
  if (currentScreen === 'forgotPassword') {
    return (
      <>
        <ForgotPasswordScreen onBackToLogin={handleBackToLogin} />
        <StatusBar style="dark" />
      </>
    );
  }

  // Force Password Reset Screen
  if (currentScreen === 'forceReset') {
    return (
      <>
        <ForcePasswordResetScreen
          onResetSuccess={handleResetSuccess}
          onLogout={handleLogout}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  // Dashboard/Home Screen
  if (currentScreen === 'dashboard') {
    // Log user data and dashboard access
    console.log('=== DASHBOARD ACCESSED ===');
    console.log('User Data:', user);
    console.log('User Name:', user?.name);
    console.log('User Email:', user?.email);
    console.log('User ID:', user?.id);
    console.log('User Role:', user?.role);
    console.log('Login Time:', new Date().toLocaleString());
    console.log('===========================');

    return (
      <>
        <DashboardLayout user={user} onLogout={handleLogout}>
          <HomeScreen 
            user={user} 
            onLogout={handleLogout}
            onNavigateToProfile={() => setCurrentScreen('profile')}
          />
        </DashboardLayout>
        <StatusBar style="dark" />
      </>
    );
  }

  // Profile Screen
  if (currentScreen === 'profile') {
    return (
      <>
        <DashboardLayout user={user} onLogout={handleLogout}>
          <ProfileScreen 
            user={user}
            onNavigateBack={() => setCurrentScreen('dashboard')}
            onLogout={handleLogout}
          />
        </DashboardLayout>
        <StatusBar style="dark" />
      </>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
});

