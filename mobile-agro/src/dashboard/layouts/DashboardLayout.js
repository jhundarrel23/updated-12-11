import React from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { Provider as PaperProvider, DefaultTheme } from 'react-native-paper';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#10b981',
    primaryContainer: '#d1fae5',
    secondary: '#3b82f6',
    secondaryContainer: '#dbeafe',
    tertiary: '#8b5cf6',
    tertiaryContainer: '#e9d5ff',
    surface: '#ffffff',
    surfaceVariant: '#f8fafc',
    background: '#f8fafc',
    onSurface: '#1e293b',
    onSurfaceVariant: '#64748b',
    outline: '#e2e8f0',
  },
};

const DashboardLayout = ({ children, user, onLogout }) => {
  return (
    <PaperProvider theme={theme}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={theme.colors.surface} />
        <View style={styles.content}>
          {children}
        </View>
      </SafeAreaView>
    </PaperProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
  },
});

export default DashboardLayout;
