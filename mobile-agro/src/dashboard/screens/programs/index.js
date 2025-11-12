// =====================================================
// FILE: ProgramsScreen.js - FIXED NAVIGATION
// Properly handles back button visibility
// =====================================================

import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useTheme, IconButton, Text } from 'react-native-paper';

// Components
import ProgramsHeader from './components/ProgramsHeader';
import ProgramsFilter from './components/ProgramsFilter';
import ProgramsGrid from './components/ProgramsGrid';
import ProgramsEmpty from './components/ProgramsEmpty';

// Hooks
import useProgramsData from './hooks/useProgramsData';

/**
 * Programs Screen
 * Displays all distribution programs with filtering and sorting
 */
const ProgramsScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('name');

  const {
    programs,
    loading,
    refreshing,
    error,
    handleRefresh
  } = useProgramsData();

  const filteredPrograms = (programs || [])
    .filter(program => {
      if (!program) return false;
      
      const title = program.title || program.program_name || '';
      const barangay = program.barangay || program.location || '';
      const searchLower = searchQuery.toLowerCase();
      
      const matchesSearch = 
        searchQuery.length === 0 ||
        title.toLowerCase().includes(searchLower) ||
        barangay.toLowerCase().includes(searchLower);

      const matchesStatus = 
        filterStatus === 'all' || 
        program.status === filterStatus;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'name') {
        const titleA = a.title || a.program_name || '';
        const titleB = b.title || b.program_name || '';
        return titleA.localeCompare(titleB);
      }
      const dateA = new Date(a.createdAt || a.created_at || 0);
      const dateB = new Date(b.createdAt || b.created_at || 0);
      return dateB - dateA;
    });

  // ✅ Navigate to program details screen
  const handleProgramPress = (program) => {
    onNavigate('program-details', { 
      programId: program.id, 
      programName: program.title || program.program_name,
      program 
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* ✅ FIXED: Only show back button when canGoBack is true */}
      {canGoBack && (
        <View style={[styles.headerBar, { backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.outlineVariant }]}>
          <IconButton
            icon="arrow-left"
            size={24}
            onPress={onNavigateBack}
            iconColor={theme.colors.onSurface}
          />
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Distribution Programs
          </Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
          />
        }
      >
        <ProgramsHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          totalPrograms={programs.length}
          activePrograms={programs.filter(p => p.status === 'active').length}
        />

        <ProgramsFilter
          filterStatus={filterStatus}
          onFilterChange={setFilterStatus}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />

        {filteredPrograms.length > 0 ? (
          <ProgramsGrid
            programs={filteredPrograms}
            onProgramPress={handleProgramPress}
            loading={loading}
          />
        ) : (
          <ProgramsEmpty 
            hasSearch={searchQuery.length > 0}
            onClearSearch={() => setSearchQuery('')}
          />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
});

export default ProgramsScreen;