// src/dashboard/screens/beneficiaries/AddBeneficiaryScreen.js
import React, { useState } from 'react';
import { View, ScrollView, RefreshControl, StyleSheet, Alert } from 'react-native';
import { 
  useTheme, 
  Text, 
  Surface, 
  IconButton, 
  Button, 
  Checkbox, 
  Searchbar, 
  Chip,
  Card,
  Icon,
  ActivityIndicator
} from 'react-native-paper';
import { useAddBeneficiary } from './hooks/useAddBeneficiary';
import Header from './components/Header';

/**
 * Add Beneficiary Screen
 * Allows coordinators to assign available beneficiaries to themselves
 * Matches the design style of BeneficiaryDetailsScreen
 */
const AddBeneficiaryScreen = ({ onNavigateBack }) => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  
  const {
    availableBeneficiaries,
    loading,
    refreshing,
    error,
    handleRefresh,
    handleSearch,
    selectedCount,
    toggleBeneficiary,
    selectAll,
    deselectAll,
    assigning,
    assignSelected,
  } = useAddBeneficiary();

  const handleSearchChange = (query) => {
    setSearchQuery(query);
    handleSearch(query);
  };

  const handleAssign = async () => {
    if (selectedCount === 0) {
      Alert.alert('No Selection', 'Please select at least one beneficiary to assign.');
      return;
    }

    Alert.alert(
      'Confirm Assignment',
      `Are you sure you want to assign ${selectedCount} beneficiary(ies) to your account?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Assign',
          onPress: async () => {
            const result = await assignSelected();
            
            if (result.success) {
              Alert.alert(
                'Success',
                result.message,
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      onNavigateBack();
                    }
                  }
                ]
              );
            } else {
              Alert.alert('Error', result.message);
            }
          }
        }
      ]
    );
  };

  const handleSelectAll = () => {
    if (selectedCount === availableBeneficiaries.filter(b => !b.is_inactive).length) {
      deselectAll();
    } else {
      selectAll();
    }
  };

  // Loading State
  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header title="Add Beneficiaries" onBack={onNavigateBack} />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading available beneficiaries...
          </Text>
        </View>
      </View>
    );
  }

  // Error State
  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header title="Add Beneficiaries" onBack={onNavigateBack} />
        <View style={styles.centerContainer}>
          <Icon source="alert-circle-outline" size={64} color={theme.colors.error} />
          <Text variant="titleMedium" style={[styles.errorText, { color: theme.colors.error }]}>
            {error}
          </Text>
          <Button mode="outlined" onPress={handleRefresh} icon="refresh">
            Try Again
          </Button>
        </View>
      </View>
    );
  }

  const activeCount = availableBeneficiaries.filter(b => !b.is_inactive).length;

  const renderBeneficiaryCard = (beneficiary) => {
    const isInactive = beneficiary.is_inactive;
    const initials = beneficiary.name ? beneficiary.name.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase() : 'B';

    return (
      <Card 
        key={beneficiary.enrollment_id}
        style={[
          styles.card,
          isInactive && styles.inactiveCard
        ]}
        mode="elevated"
        elevation={2}
      >
        <Card.Content style={styles.cardContent}>
          <View style={styles.cardRow}>
            <Checkbox
              status={beneficiary.selected ? 'checked' : 'unchecked'}
              onPress={() => !isInactive && toggleBeneficiary(beneficiary.enrollment_id)}
              color={theme.colors.primary}
              disabled={isInactive}
            />

            <View style={[styles.avatarCircle, { backgroundColor: theme.colors.primary }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>

            <View style={styles.cardInfo}>
              <View style={styles.nameRow}>
                <Text variant="titleMedium" style={styles.beneficiaryName} numberOfLines={1}>
                  {beneficiary.name}
                </Text>
                {isInactive && (
                  <Chip
                    mode="flat"
                    style={[styles.inactiveChip, { backgroundColor: theme.colors.errorContainer }]}
                    textStyle={{ color: theme.colors.onErrorContainer, fontSize: 11 }}
                    compact
                  >
                    Inactive
                  </Chip>
                )}
              </View>

              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: theme.colors.onSurfaceVariant }]}>{beneficiary.displayRsbsa}</Text>
                <Text style={[styles.metaDot, { color: theme.colors.onSurfaceVariant }]}>•</Text>
                <Text style={[styles.metaText, { color: theme.colors.onSurfaceVariant }]} numberOfLines={1}>{beneficiary.displayAddress}</Text>
              </View>

              <View style={styles.contactRow}>
                <Icon source="phone" size={14} color={theme.colors.onSurfaceVariant} />
                <Text variant="bodySmall" style={[styles.contactText, { color: theme.colors.onSurfaceVariant }]}>{beneficiary.displayContact}</Text>
              </View>

              {beneficiary.totalCommodities > 0 && (
                <View style={styles.commodityChipContainer}>
                  <Chip
                    icon="sprout"
                    mode="outlined"
                    compact
                    style={[styles.commodityChip, { borderColor: theme.colors.primary }]}
                    textStyle={{ color: theme.colors.primary, fontSize: 11 }}
                  >
                    {beneficiary.totalCommodities} Commodity(ies)
                  </Chip>
                </View>
              )}

              {isInactive && (
                <Text 
                  variant="bodySmall" 
                  style={[styles.inactiveText, { color: theme.colors.error }]}
                >
                  This account is inactive and cannot be assigned
                </Text>
              )}
            </View>
          </View>
        </Card.Content>
      </Card>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header title="Add Beneficiaries" onBack={onNavigateBack} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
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
        {/* Search Bar */}
        <View style={styles.searchSection}>
          <Surface style={[styles.searchSurface, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <Searchbar
              placeholder="Search by name, RSBSA, or barangay..."
              onChangeText={handleSearchChange}
              value={searchQuery}
              style={styles.searchbar}
              icon="magnify"
              clearIcon="close"
            />
          </Surface>
        </View>

        {/* Statistics Cards */}
        {availableBeneficiaries.length > 0 && (
          <View style={styles.statsGrid}>
            <Surface 
              style={[styles.statCard, { backgroundColor: theme.colors.secondaryContainer }]} 
              elevation={1}
            >
              <Icon source="account-multiple" size={28} color={theme.colors.onSecondaryContainer} />
              <Text 
                variant="labelSmall" 
                style={[styles.statLabel, { color: theme.colors.onSecondaryContainer }]}
              >
                Available
              </Text>
              <Text 
                variant="headlineSmall" 
                style={[styles.statValue, { color: theme.colors.onSecondaryContainer }]}
              >
                {activeCount}
              </Text>
            </Surface>

            {selectedCount > 0 && (
              <Surface 
                style={[styles.statCard, { backgroundColor: theme.colors.primaryContainer }]} 
                elevation={1}
              >
                <Icon source="checkbox-marked" size={28} color={theme.colors.onPrimaryContainer} />
                <Text 
                  variant="labelSmall" 
                  style={[styles.statLabel, { color: theme.colors.onPrimaryContainer }]}
                >
                  Selected
                </Text>
                <Text 
                  variant="headlineSmall" 
                  style={[styles.statValue, { color: theme.colors.onPrimaryContainer }]}
                >
                  {selectedCount}
                </Text>
              </Surface>
            )}
          </View>
        )}

        {/* Select All */}
        {availableBeneficiaries.length > 0 && (
          <View style={styles.actionRow}>
            <Chip
              mode={selectedCount === activeCount ? 'flat' : 'outlined'}
              onPress={handleSelectAll}
              icon={selectedCount === activeCount ? 'checkbox-marked' : 'checkbox-blank-outline'}
              style={styles.selectAllChip}
            >
              {selectedCount === activeCount ? 'Deselect All' : 'Select All'}
            </Chip>
            <Text style={styles.selectedInfo}>{selectedCount} selected</Text>
          </View>
        )}

        {/* Beneficiaries List */}
        <View style={styles.contentSection}>
          {availableBeneficiaries.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Icon source="account-off-outline" size={64} color={theme.colors.onSurfaceVariant} />
              <Text 
                variant="titleMedium" 
                style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}
              >
                {searchQuery ? 'No beneficiaries found matching your search' : 'No available beneficiaries to assign'}
              </Text>
            </View>
          ) : (
            availableBeneficiaries.map(renderBeneficiaryCard)
          )}
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      {selectedCount > 0 && (
        <Surface style={[styles.bottomBar, { backgroundColor: theme.colors.elevation.level2 }]} elevation={3}>
          <Button
            mode="contained"
            onPress={handleAssign}
            loading={assigning}
            disabled={assigning}
            icon="plus"
            style={styles.assignButton}
            contentStyle={styles.assignButtonContent}
          >
            Assign {selectedCount} Beneficiary(ies)
          </Button>
        </Surface>
      )}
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
    paddingBottom: 100,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 16,
    textAlign: 'center',
  },

  // Search Section
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  searchbar: {
    borderRadius: 12,
  },

  // Statistics Grid (matching BeneficiaryDetailsScreen style)
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  statLabel: {
    marginTop: 8,
    fontSize: 11,
    textAlign: 'center',
    opacity: 0.8,
  },
  statValue: {
    marginTop: 4,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  // Action Row
  actionRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 8,
  },
  selectAllButton: {
    borderRadius: 8,
  },

  // Content Section
  contentSection: {
    paddingHorizontal: 16,
  },

  // Card (matching Card style from BeneficiaryDetailsScreen)
  card: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  inactiveCard: {
    opacity: 0.6,
  },
  cardContent: {
    padding: 16,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 8,
  },

  // Name Row
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  beneficiaryName: {
    fontWeight: '600',
    flex: 1,
  },
  inactiveChip: {
    height: 24,
  },

  // Info Rows
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 3,
    gap: 6,
  },
  infoText: {
    flex: 1,
  },

  // Commodity Chip
  commodityChipContainer: {
    marginTop: 8,
  },
  commodityChip: {
    alignSelf: 'flex-start',
    height: 28,
  },

  // Inactive Text
  inactiveText: {
    marginTop: 8,
    fontStyle: 'italic',
    fontSize: 12,
  },

  // Empty State
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 16,
    textAlign: 'center',
    paddingHorizontal: 32,
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  assignButton: {
    borderRadius: 8,
  },
  assignButtonContent: {
    paddingVertical: 8,
  },
  searchSurface: {
    borderRadius: 12,
    padding: 6,
    marginHorizontal: 16,
  },
  selectAllChip: {
    marginRight: 12,
    borderRadius: 10,
    height: 36,
    justifyContent: 'center',
  },
  selectedInfo: {
    alignSelf: 'center',
    color: '#64748b',
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  avatarText: {
    color: '#fff',
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  metaText: {
    fontSize: 12,
  },
  metaDot: {
    fontSize: 12,
    opacity: 0.6,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 6,
  },
  contactText: {
    marginLeft: 6,
    fontSize: 12,
  },
});

export default AddBeneficiaryScreen;