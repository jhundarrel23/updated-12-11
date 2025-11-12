import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, useTheme, Icon, Button } from 'react-native-paper';

/**
 * EmptyState Component - Enhanced version
 * Displays loading, error, or empty states with optional retry button
 * @param {string} message - Message to display
 * @param {function} onRetry - Optional callback for retry button
 * @param {boolean} isError - Whether this is an error state (changes icon and color)
 */
const EmptyState = ({ message, onRetry, isError = false }) => {
  const theme = useTheme();

  // Determine icon based on state
  const getIcon = () => {
    if (isError) return 'alert-circle-outline';
    if (message.toLowerCase().includes('loading')) return 'loading';
    if (message.toLowerCase().includes('no beneficiaries found')) return 'account-search-outline';
    return 'clipboard-text-outline';
  };

  const getIconColor = () => {
    if (isError) return theme.colors.error;
    return theme.colors.onSurfaceVariant;
  };

  return (
    <View style={styles.container}>
      <Icon 
        source={getIcon()} 
        size={80} 
        color={getIconColor()} 
      />
      <Text 
        variant="titleMedium"
        style={[
          styles.message, 
          { color: isError ? theme.colors.error : theme.colors.onSurfaceVariant }
        ]}
      >
        {message}
      </Text>
      {onRetry && (
        <Button 
          mode="contained"
          onPress={onRetry}
          style={styles.button}
          icon="refresh"
        >
          Try Again
        </Button>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    minHeight: 300,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    fontWeight: '500',
  },
  button: {
    marginTop: 8,
  },
});

export default EmptyState;