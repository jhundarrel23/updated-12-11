// src/dashboard/screens/home/index.js
import React, { useState } from 'react';
import { 
  View, 
  ScrollView, 
  RefreshControl,
  StyleSheet
} from 'react-native';
import { useTheme } from 'react-native-paper';

// Components
import HomeHeader from './components/HomeHeader';
import HomeSearch from './components/HomeSearch';
import FeaturedBanner from '../../components/FeaturedBanner';
import QuickStats from '../../components/QuickStats';
import ProgramsList from './components/ProgramsList';
import RecentBeneficiaries from './components/RecentBeneficiaries';

// Hooks
import useHomeData from './hooks/useHomeData';

/**
 * Home Screen - Dashboard Main View
 * Displays overview, quick stats, programs, and recent activities
 */
const HomeScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  // Custom hook for home screen data
  const {
    stats,
    programs,
    beneficiaries,
    loading,
    refreshing,
    error,
    handleRefresh
  } = useHomeData();

  // Filter programs based on search
  const filteredPrograms = programs.filter(program =>
    program.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    program.barangay.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle program card press
  const handleProgramPress = (program) => {
    // Navigate to programs screen with selected program
    onNavigate('programs', { selectedProgram: program });
  };

  // Handle beneficiary press - navigate to item distribution screen
  const handleBeneficiaryPress = (beneficiary) => {
    // Find the program for this beneficiary
    const program = programs.find(p => p.id === beneficiary.programId);
    
    if (program && beneficiary.programId) {
      // Navigate to beneficiary distribution screen
      onNavigate('beneficiary-distribution', {
        programId: beneficiary.programId,
        beneficiary: beneficiary,
        program: program
      });
    } else {
      // Fallback: if program not found, show error or navigate to beneficiaries
      console.warn('Program not found for beneficiary:', beneficiary);
      onNavigate('beneficiaries', { selectedBeneficiary: beneficiary });
    }
  };

  // Handle "See All" for programs
  const handleSeeAllPrograms = () => {
    onNavigate('programs');
  };

  // Handle "See All" for beneficiaries
  const handleSeeAllBeneficiaries = () => {
    onNavigate('beneficiaries');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Header with user info and notifications */}
        <HomeHeader user={user} onNavigate={onNavigate} />

        {/* Search Bar */}
        <HomeSearch 
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search programs or beneficiaries..."
        />

        {/* Featured Banner - Today's Progress */}
        <FeaturedBanner
          title="Today's Progress"
          subtitle="Distribution Stats"
          description={`${stats.completedToday || 0} distributions completed today`}
          buttonText="View Details"
          onPress={() => onNavigate('statistics')}
          icon="chart-bar"
        />

        {/* Quick Stats Cards */}
        <QuickStats 
          stats={{
            activePrograms: stats.activePrograms || 0,
            pendingEnrollments: stats.pendingEnrollments || 0,
            completedToday: stats.completedToday || 0,
            totalValue: stats.totalValue || 0
          }}
          onStatPress={(statType) => {
            // Navigate based on stat type
            if (statType === 'programs') onNavigate('programs');
            if (statType === 'pending') onNavigate('pending');
            if (statType === 'completed') onNavigate('history');
          }}
        />

        {/* Active Programs List */}
        <ProgramsList
          programs={filteredPrograms}
          loading={loading}
          onProgramPress={handleProgramPress}
          onSeeAll={handleSeeAllPrograms}
        />

        {/* Recent Beneficiaries */}
        <RecentBeneficiaries
          beneficiaries={beneficiaries.slice(0, 5)}
          loading={loading}
          onBeneficiaryPress={handleBeneficiaryPress}
          onSeeAll={handleSeeAllBeneficiaries}
        />

        {/* Bottom Padding */}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  bottomPadding: {
    height: 20,
  }
});

export default HomeScreen;