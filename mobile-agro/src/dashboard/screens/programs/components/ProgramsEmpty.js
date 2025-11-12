import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Button, useTheme } from 'react-native-paper';

const ProgramsEmpty = ({ hasSearch, onClearSearch }) => {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>📋</Text>
      <Text style={[styles.title, { color: theme.colors.onSurface }]}>
        {hasSearch ? 'No Programs Found' : 'No Programs Available'}
      </Text>
      <Text style={[styles.message, { color: theme.colors.onSurfaceVariant }]}>
        {hasSearch
          ? 'Try adjusting your search or filters to find what you\'re looking for.'
          : 'There are no distribution programs available at the moment. Check back later for updates.'}
      </Text>
      {hasSearch && onClearSearch && (
        <Button
          mode="outlined"
          onPress={onClearSearch}
          style={[styles.clearButton, { borderColor: theme.colors.primary }]}
          textColor={theme.colors.primary}
        >
          Clear Search
        </Button>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    minHeight: 300,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  clearButton: {
    marginTop: 8,
  },
});

export default ProgramsEmpty;

