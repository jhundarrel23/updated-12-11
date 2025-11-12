// src/dashboard/screens/beneficiaries/components/Header.js
import React from 'react';
import { View, StyleSheet, Platform, StatusBar } from 'react-native';
import { Appbar, useTheme } from 'react-native-paper';

/**
 * Header Component
 * Displays navigation header with back button and title
 * Uses React Native Paper's Appbar for consistency
 * @param {string} title - Header title text
 * @param {function} onBack - Callback when back button is pressed
 * @param {boolean} canGoBack - Whether to show the back button
 */
const Header = ({ title, onBack, canGoBack = true }) => {
  const theme = useTheme();

  return (
    <Appbar.Header 
      elevated 
      style={[styles.header, { backgroundColor: theme.colors.surface }]}
    >
      {canGoBack && (
        <Appbar.BackAction 
          onPress={onBack}
          color={theme.colors.onSurface}
        />
      )}
      <Appbar.Content 
        title={title}
        titleStyle={[styles.title, { color: theme.colors.onSurface }]}
      />
    </Appbar.Header>
  );
};

const styles = StyleSheet.create({
  header: {
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
});

export default Header;