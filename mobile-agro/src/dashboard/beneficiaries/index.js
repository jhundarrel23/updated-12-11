// src/dashboard/screens/beneficiaries/index.js
import React from 'react';
import { View, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import { useBeneficiaries } from './hooks/useBeneficiaries';
import { useSearch } from './hooks/useSearch';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import BeneficiaryCard from './components/BeneficiaryCard';
import EmptyState from './components/EmptyState';

/**
 * Beneficiaries Screen
 * Displays all beneficiaries assigned to the coordinator
 * Uses custom hooks for data management and search functionality
 * Composed of reusable components for better maintainability
 */
const BeneficiariesScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  
  // Fetch beneficiaries data
  const {
    beneficiaries,
    loading,
    refreshing,
    error,
    handleRefresh
  } = useBeneficiaries();

  // Search functionality
  const {
    searchQuery,
    setSearchQuery,
    clearSearch,
    filteredItems: filteredBeneficiaries,
    hasResults
  } = useSearch(beneficiaries, ['name', 'rsbsa_number', 'barangay']);

  // Handle beneficiary card press - navigate to details
  const handleBeneficiaryPress = (beneficiary) => {
    // Use the id field from the API response (matching web implementation)
    const beneficiaryId = beneficiary.id;

    if (!beneficiaryId) {
      console.error('❌ No valid ID found for beneficiary:', beneficiary);
      return;
    }

    console.log('✅ Navigating to beneficiary details:', {
      id: beneficiaryId,
      name: beneficiary.name,
      rsbsa: beneficiary.rsbsa_number
    });

    // Navigate to details screen with the beneficiary ID
    onNavigate('beneficiary-details', { 
      beneficiaryId: beneficiaryId,
      beneficiaryName: beneficiary.name 
    });
  };

  // Render content based on current state
  const renderContent = () => {
    // Loading state
    if (loading) {
      return <EmptyState message="Loading beneficiaries..." />;
    }

    // Error state
    if (error) {
      return (
        <EmptyState 
          message={error} 
          onRetry={handleRefresh}
          isError
        />
      );
    }

    // Empty state (no results or no beneficiaries)
    if (!hasResults) {
      return (
        <EmptyState 
          message={searchQuery ? 'No beneficiaries found' : 'No beneficiaries assigned'} 
        />
      );
    }

    // Render beneficiary cards
    return filteredBeneficiaries.map((beneficiary) => (
      <BeneficiaryCard
        key={beneficiary.id}
        beneficiary={beneficiary}
        onPress={handleBeneficiaryPress}
      />
    ));
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header with back button */}
      <Header 
        title="My Beneficiaries"
        onBack={onNavigateBack}
        canGoBack={canGoBack}
      />

      {/* Scrollable content with pull-to-refresh */}
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Search bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={clearSearch}
          placeholder="Search by name, RSBSA, barangay..."
        />

        {/* Dynamic content rendering */}
        {renderContent()}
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
});

export default BeneficiariesScreen;