import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const ProgramsEmpty = ({ hasSearch, onClearSearch }) => {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: theme.colors.surfaceVariant }]}>
        <MaterialCommunityIcons 
          name={hasSearch ? "magnify" : "inbox-outline"} 
          size={48} 
          color={theme.colors.onSurfaceVariant} 
        />
      </View>
      
      <Text style={[styles.title, { color: theme.colors.onSurface }]}>
        {hasSearch ? 'No results found' : 'No programs yet'}
      </Text>
      
      <Text style={[styles.description, { color: theme.colors.onSurfaceVariant }]}>
        {hasSearch
          ? 'Try different keywords or clear your filters'
          : 'Distribution programs will appear here once available'}
      </Text>
      
      {hasSearch && onClearSearch && (
        <Button
          mode="text"
          onPress={onClearSearch}
          style={styles.actionButton}
          labelStyle={[styles.actionLabel, { color: theme.colors.primary }]}
        >
          Clear filters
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
    padding: 40,
    minHeight: 300,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
    marginBottom: 20,
  },
  actionButton: {
    marginTop: 4,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default ProgramsEmpty;



