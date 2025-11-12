import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Searchbar, Surface, Text, useTheme, IconButton } from 'react-native-paper';

const ProgramsHeader = ({ searchQuery, onSearchChange, totalPrograms, activePrograms }) => {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {/* Compact Stats Row */}
      <View style={styles.statsRow}>
        <Surface 
          style={[
            styles.statBadge, 
            { backgroundColor: theme.colors.secondaryContainer }
          ]} 
          elevation={0}
        >
          <IconButton
            icon="folder-multiple"
            size={18}
            iconColor={theme.colors.onSecondaryContainer}
            style={styles.badgeIcon}
          />
          <View style={styles.badgeText}>
            <Text 
              variant="labelSmall" 
              style={{ color: theme.colors.onSecondaryContainer, opacity: 0.8 }}
            >
              Total
            </Text>
            <Text 
              variant="titleLarge" 
              style={{ 
                color: theme.colors.onSecondaryContainer, 
                fontWeight: 'bold' 
              }}
            >
              {totalPrograms}
            </Text>
          </View>
        </Surface>

        <Surface 
          style={[
            styles.statBadge, 
            { backgroundColor: theme.colors.primaryContainer }
          ]} 
          elevation={0}
        >
          <IconButton
            icon="check-circle"
            size={18}
            iconColor={theme.colors.onPrimaryContainer}
            style={styles.badgeIcon}
          />
          <View style={styles.badgeText}>
            <Text 
              variant="labelSmall" 
              style={{ color: theme.colors.onPrimaryContainer, opacity: 0.8 }}
            >
              Active
            </Text>
            <Text 
              variant="titleLarge" 
              style={{ 
                color: theme.colors.onPrimaryContainer, 
                fontWeight: 'bold' 
              }}
            >
              {activePrograms}
            </Text>
          </View>
        </Surface>
      </View>

      {/* Search Bar */}
      <Searchbar
        placeholder="Search programs..."
        onChangeText={onSearchChange}
        value={searchQuery}
        style={[styles.searchbar, { backgroundColor: theme.colors.elevation.level3 }]}
        inputStyle={styles.searchInput}
        iconColor={theme.colors.onSurfaceVariant}
        elevation={2}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    flex: 1,
  },
  badgeIcon: {
    margin: 0,
    marginRight: 4,
  },
  badgeText: {
    marginLeft: 4,
  },
  searchbar: {
    borderRadius: 12,
    elevation: 2,
  },
  searchInput: {
    fontSize: 16,
  },
});

export default ProgramsHeader;