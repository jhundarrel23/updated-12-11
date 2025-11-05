/**
 * Modern App Component
 * Redesigned app with modern architecture, state management, and theming
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Context and State Management
import { AppProvider, useApp } from './context/AppContext';

// Theme
import { getTheme } from './theme/ModernTheme';

// Screens
import ModernProfileScreen from './screens/modern/ModernProfileScreen';
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import SettingsScreen from './screens/SettingsScreen';

// Components
import LoadingSpinner from './components/modern/LoadingSpinner';

const Stack = createStackNavigator();

// Main App Component
const App = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

// App Content with Context
const AppContent = () => {
  const { theme, isAuthenticated, loading } = useApp();
  const currentTheme = getTheme(theme);

  if (loading.user) {
    return (
      <PaperProvider theme={currentTheme}>
        <LoadingSpinner 
          size="large" 
          text="Initializing app..." 
          overlay 
        />
      </PaperProvider>
    );
  }

  return (
    <PaperProvider theme={currentTheme}>
      <NavigationContainer>
        <StatusBar 
          style={theme === 'dark' ? 'light' : 'dark'}
          backgroundColor={currentTheme.colors.background}
        />
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            cardStyle: { backgroundColor: currentTheme.colors.background },
            animationEnabled: true,
            gestureEnabled: true,
          }}
        >
          {isAuthenticated ? (
            // Authenticated Screens
            <>
              <Stack.Screen 
                name="Dashboard" 
                component={DashboardScreen}
                options={{
                  title: 'Dashboard',
                  headerShown: true,
                  headerStyle: {
                    backgroundColor: currentTheme.colors.primary,
                  },
                  headerTintColor: currentTheme.colors.onPrimary,
                }}
              />
              <Stack.Screen 
                name="Profile" 
                component={ModernProfileScreen}
                options={{
                  title: 'Profile',
                  headerShown: true,
                  headerStyle: {
                    backgroundColor: currentTheme.colors.primary,
                  },
                  headerTintColor: currentTheme.colors.onPrimary,
                }}
              />
              <Stack.Screen 
                name="Settings" 
                component={SettingsScreen}
                options={{
                  title: 'Settings',
                  headerShown: true,
                  headerStyle: {
                    backgroundColor: currentTheme.colors.primary,
                  },
                  headerTintColor: currentTheme.colors.onPrimary,
                }}
              />
            </>
          ) : (
            // Unauthenticated Screens
            <Stack.Screen 
              name="Login" 
              component={LoginScreen}
              options={{
                title: 'Login',
                headerShown: false,
              }}
            />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
};

export default App;
