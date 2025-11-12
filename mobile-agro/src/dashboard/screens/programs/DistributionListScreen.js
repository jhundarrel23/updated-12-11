// src/dashboard/screens/programs/DistributionListScreen.js - FIXED
import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { Text, Card, useTheme, IconButton, ActivityIndicator, Chip, ProgressBar, Searchbar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useProgramDetails from './hooks/useProgramDetails';

const DistributionListScreen = ({ programId, program, onNavigate, onNavigateBack }) => {
  const theme = useTheme();
  const { program: fullProgram, loading, refreshing, handleRefresh } = useProgramDetails(programId);
  const [searchQuery, setSearchQuery] = useState('');

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Distribution</Text>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </View>
    );
  }

  // ✅ Use fullProgram from API if available, otherwise use passed program
  const currentProgram = fullProgram || program;
  const beneficiaries = currentProgram?.beneficiaries || [];
  
  const filteredBeneficiaries = beneficiaries.filter(b => {
    const searchLower = searchQuery.toLowerCase();
    return (
      searchQuery.length === 0 ||
      b.full_name?.toLowerCase().includes(searchLower) ||
      b.rsbsa_number?.toLowerCase().includes(searchLower)
    );
  });

  // ✅ FIXED: Pass complete beneficiary and program data
  const handleBeneficiaryPress = (beneficiary) => {
    console.log('👤 Selected beneficiary:', beneficiary);
    console.log('📋 Program data:', currentProgram);

    onNavigate('beneficiary-distribution', {
      programId,
      beneficiary: beneficiary, // ✅ Complete beneficiary object with items
      program: currentProgram // ✅ Complete program object
    });
  };

  const getProgressColor = (percentage) => {
    if (percentage === 100) return '#10b981';
    if (percentage >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const calculateProgress = (beneficiary) => {
    const totalItems = beneficiary.items?.length || 0;
    if (totalItems === 0) return 0;
    const distributedItems = beneficiary.items?.filter(i => i.status === 'distributed').length || 0;
    return Math.round((distributedItems / totalItems) * 100);
  };

  const completedCount = beneficiaries.filter(b => {
    const progress = calculateProgress(b);
    return progress === 100;
  }).length;

  const pendingCount = beneficiaries.length - completedCount;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Distribution
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {currentProgram?.title || 'Program'}
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Search beneficiary..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
        />
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[theme.colors.primary]} />
        }
      >
        {/* Summary Card */}
        <Card style={[styles.summaryCard, { backgroundColor: theme.colors.surface }]}>
          <Card.Content>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: theme.colors.primary }]}>
                  {beneficiaries.length}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Total
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: '#10b981' }]}>
                  {completedCount}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Completed
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: '#f59e0b' }]}>
                  {pendingCount}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Pending
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Beneficiaries List */}
        {filteredBeneficiaries.length > 0 ? (
          <View style={styles.listContainer}>
            {filteredBeneficiaries.map((beneficiary) => {
              const progress = calculateProgress(beneficiary);
              const progressColor = getProgressColor(progress);
              const totalItems = beneficiary.items?.length || 0;
              const distributedItems = beneficiary.items?.filter(i => i.status === 'distributed').length || 0;

              return (
                <TouchableOpacity
                  key={beneficiary.id}
                  onPress={() => handleBeneficiaryPress(beneficiary)}
                  activeOpacity={0.7}
                >
                  <Card style={[styles.beneficiaryCard, { backgroundColor: theme.colors.surface }]}>
                    <Card.Content>
                      <View style={styles.beneficiaryHeader}>
                        <View style={styles.beneficiaryInfo}>
                          <Text variant="titleMedium" style={[styles.beneficiaryName, { color: theme.colors.onSurface }]}>
                            {beneficiary.full_name || 'Unknown'}
                          </Text>
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            {beneficiary.rsbsa_number || 'No RSBSA'}
                          </Text>
                        </View>
                        {progress === 100 && (
                          <Chip
                            icon="check-circle"
                            style={{ backgroundColor: '#10b98120' }}
                            textStyle={{ color: '#10b981', fontSize: 11 }}
                          >
                            Complete
                          </Chip>
                        )}
                      </View>

                      {/* Progress */}
                      <View style={styles.progressSection}>
                        <View style={styles.progressHeader}>
                          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            Progress
                          </Text>
                          <Text variant="labelSmall" style={{ color: progressColor, fontWeight: '600' }}>
                            {progress}%
                          </Text>
                        </View>
                        <ProgressBar
                          progress={progress / 100}
                          color={progressColor}
                          style={styles.progressBar}
                        />
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                          {distributedItems} of {totalItems} items distributed
                        </Text>
                      </View>
                    </Card.Content>
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="account-search" size={64} color="#cbd5e1" />
            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              {searchQuery ? 'No beneficiaries found' : 'No beneficiaries in this program'}
            </Text>
            {searchQuery && (
              <Text style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
                Try adjusting your search
              </Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    elevation: 2,
  },
  headerContent: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  searchContainer: {
    padding: 16,
  },
  searchBar: {
    elevation: 0,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  summaryCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  summaryLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  listContainer: {
    padding: 16,
    gap: 12,
  },
  beneficiaryCard: {
    borderRadius: 12,
    elevation: 2,
  },
  beneficiaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  beneficiaryInfo: {
    flex: 1,
  },
  beneficiaryName: {
    fontWeight: '600',
    marginBottom: 4,
  },
  progressSection: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
    marginTop: 32,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
  },
});

export default DistributionListScreen;