// src/dashboard/screens/beneficiaries/index.js
import React from 'react';
import { View, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { useTheme, Text, Surface, IconButton, FAB } from 'react-native-paper';
import { useBeneficiaries } from './hooks/useBeneficiaries';
import { useSearch } from './hooks/useSearch';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import BeneficiaryCard from './components/BeneficiaryCard';
import EmptyState from './components/EmptyState';

/**
 * Beneficiaries Screen - Redesigned for better UX
 * Simplified and friendlier interface with better-sized components
 */
const BeneficiariesScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  
  const {
    beneficiaries,
    loading,
    refreshing,
    error,
    handleRefresh
  } = useBeneficiaries();

  const {
    searchQuery,
    setSearchQuery,
    clearSearch,
    filteredItems: filteredBeneficiaries,
    hasResults
  } = useSearch(beneficiaries, ['name', 'rsbsa_number', 'barangay']);

  const handleBeneficiaryPress = (beneficiary) => {
    onNavigate('beneficiary-details', { 
      beneficiaryId: beneficiary.assignment_id,
      beneficiaryName: beneficiary.name 
    });
  };

  const handleAddBeneficiary = () => {
    onNavigate('add-beneficiary');
  };

  const renderContent = () => {
    if (loading) {
      return <EmptyState message="Loading beneficiaries..." />;
    }

    if (error) {
      return (
        <EmptyState 
          message={error} 
          onRetry={handleRefresh}
          isError
        />
      );
    }

    if (!hasResults) {
      return (
        <EmptyState 
          message={searchQuery ? 'No beneficiaries found' : 'No beneficiaries assigned'} 
        />
      );
    }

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
      <Header 
        title="My Beneficiaries"
        onBack={onNavigateBack}
        canGoBack={canGoBack}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Compact Count Badge */}
        {!loading && !error && beneficiaries.length > 0 && (
          <View style={styles.headerSection}>
            <Surface 
              style={[
                styles.countBadge, 
                { backgroundColor: theme.colors.secondaryContainer }
              ]} 
              elevation={0}
            >
              <IconButton
                icon="account-group"
                size={20}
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
                  {beneficiaries.length}
                </Text>
              </View>
            </Surface>

            {searchQuery && filteredBeneficiaries.length !== beneficiaries.length && (
              <Surface 
                style={[
                  styles.filterBadge, 
                  { backgroundColor: theme.colors.primaryContainer }
                ]} 
                elevation={0}
              >
                <IconButton
                  icon="filter"
                  size={18}
                  iconColor={theme.colors.onPrimaryContainer}
                  style={styles.badgeIcon}
                />
                <Text 
                  variant="titleMedium" 
                  style={{ 
                    color: theme.colors.onPrimaryContainer, 
                    fontWeight: '600' 
                  }}
                >
                  {filteredBeneficiaries.length}
                </Text>
              </Surface>
            )}
          </View>
        )}

        {/* Search bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={clearSearch}
          placeholder="Search by name, RSBSA, or barangay..."
        />

        {/* Content */}
        <View style={styles.contentSection}>
          {renderContent()}
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        label="Add Beneficiary"
        style={[
          styles.fab,
          { backgroundColor: theme.colors.primary }
        ]}
        onPress={handleAddBeneficiary}
        color={theme.colors.onPrimary}
      />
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
  scrollContent: {
    paddingBottom: 100, // Space for FAB and navigation
  },
  headerSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 8,
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    flex: 1,
  },
  filterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    minWidth: 80,
  },
  badgeIcon: {
    margin: 0,
    marginRight: 4,
  },
  badgeText: {
    marginLeft: 4,
  },
  contentSection: {
    paddingTop: 8,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 20, // Raised above phone navigation bar
  },
});

export default BeneficiariesScreen;