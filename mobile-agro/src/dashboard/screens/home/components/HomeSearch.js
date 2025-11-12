import React from 'react';
import { View, StyleSheet, TextInput } from 'react-native';
import { Card, IconButton, useTheme } from 'react-native-paper';

const HomeSearch = ({ value, onChangeText, placeholder = "Search..." }) => {
  const theme = useTheme();

  return (
    <Card style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <Card.Content style={styles.content}>
        <IconButton
          icon="magnify"
          size={20}
          iconColor={theme.colors.onSurfaceVariant}
          style={styles.searchIcon}
        />
        <TextInput
          style={[styles.input, { color: theme.colors.onSurface }]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.onSurfaceVariant}
          value={value}
          onChangeText={onChangeText}
        />
        {value && value.length > 0 && (
          <IconButton
            icon="close-circle"
            size={20}
            iconColor={theme.colors.onSurfaceVariant}
            style={styles.clearIcon}
            onPress={() => onChangeText('')}
          />
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    elevation: 2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  searchIcon: {
    margin: 0,
    marginRight: -8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  clearIcon: {
    margin: 0,
    marginLeft: -8,
  },
});

export default HomeSearch;

