
import React from 'react';
import { View, ScrollView, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import ProgramCard from '../../../components/ProgramCard';

export const ProgramsList = ({ programs, loading, onProgramPress, onSeeAll }) => {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
          Active Programs
        </Text>
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={[styles.seeAllText, { color: theme.colors.primary }]}>
            See All ({programs.length})
          </Text>
        </TouchableOpacity>
      </View>

      {programs.length > 0 ? (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.programsScroll}
          contentContainerStyle={styles.programsContent}
        >
          {programs.map(program => (
            <ProgramCard
              key={program.id}
              program={program}
              onPress={onProgramPress}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyStateText, { color: theme.colors.onSurfaceVariant }]}>
            No active programs found
          </Text>
          <Text style={[styles.emptyStateSubtext, { color: theme.colors.onSurfaceVariant }]}>
            Programs will appear here when available
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: 16,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  programsScroll: {
    paddingLeft: 16,
  },
  programsContent: {
    paddingRight: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
});

export default ProgramsList;