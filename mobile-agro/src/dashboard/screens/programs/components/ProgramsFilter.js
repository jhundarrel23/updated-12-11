import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Chip, useTheme } from 'react-native-paper';

const ProgramsFilter = ({ filterStatus, onFilterChange, sortBy, onSortChange }) => {
  const theme = useTheme();

  const filterOptions = [
    { key: 'all', label: 'All', icon: 'folder-multiple' },
    { key: 'completed', label: 'Completed', icon: 'check-all' }
  ];

  const sortOptions = [
    { key: 'name', label: 'Name', icon: 'sort-alphabetical-ascending' }
  ];

  return (
    <View style={styles.container}>
      {/* Single Row Layout */}
      <View style={styles.row}>
        {/* Filter Section */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.onSurfaceVariant }]}>
            Status
          </Text>
          <View style={styles.chipGroup}>
            {filterOptions.map((option) => (
              <Chip
                key={option.key}
                icon={option.icon}
                selected={filterStatus === option.key}
                onPress={() => onFilterChange(option.key)}
                compact
                style={[
                  styles.chip,
                  filterStatus === option.key && {
                    backgroundColor: theme.colors.primaryContainer
                  }
                ]}
                textStyle={{
                  fontSize: 12,
                  color: filterStatus === option.key 
                    ? theme.colors.onPrimaryContainer 
                    : theme.colors.onSurfaceVariant
                }}
              >
                {option.label}
              </Chip>
            ))}
          </View>
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

        {/* Sort Section */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.colors.onSurfaceVariant }]}>
            Sort
          </Text>
          <View style={styles.chipGroup}>
            {sortOptions.map((option) => (
              <Chip
                key={option.key}
                icon={option.icon}
                selected={sortBy === option.key}
                onPress={() => onSortChange(option.key)}
                compact
                style={[
                  styles.chip,
                  sortBy === option.key && {
                    backgroundColor: theme.colors.secondaryContainer
                  }
                ]}
                textStyle={{
                  fontSize: 12,
                  color: sortBy === option.key 
                    ? theme.colors.onSecondaryContainer 
                    : theme.colors.onSurfaceVariant
                }}
              >
                {option.label}
              </Chip>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  section: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    height: 32,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    marginTop: 20,
  },
});

export default ProgramsFilter;



