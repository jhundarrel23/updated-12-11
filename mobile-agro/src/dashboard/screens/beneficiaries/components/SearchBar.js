// src/dashboard/screens/beneficiaries/components/SearchBar.js
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Searchbar, useTheme } from 'react-native-paper';

/**
 * SearchBar Component - Enhanced version using React Native Paper
 * Reusable search input with clear button
 * @param {string} value - Current search value
 * @param {function} onChangeText - Callback when text changes
 * @param {function} onClear - Callback when clear button is pressed
 * @param {string} placeholder - Placeholder text for input
 */
const SearchBar = ({ value, onChangeText, onClear, placeholder = 'Search...' }) => {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder={placeholder}
        onChangeText={onChangeText}
        value={value}
        onClearIconPress={onClear}
        style={[styles.searchbar, { backgroundColor: theme.colors.elevation.level3 }]}
        inputStyle={styles.input}
        iconColor={theme.colors.onSurfaceVariant}
        elevation={2}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  searchbar: {
    borderRadius: 12,
    elevation: 2,
  },
  input: {
    fontSize: 16,
  },
});

export default SearchBar;