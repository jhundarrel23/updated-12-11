// =====================================================
// FILE: src/dashboard/screens/programs/ProgramsHistoryListScreen.js
// ✅ UPDATED: Modern gradient design with React Native Paper
// ✅ Removed beneficiary stat from overall statistics
// =====================================================

import React, { useState } from 'react';
import { 
  View, 
  ScrollView, 
  StyleSheet, 
  RefreshControl,
  TouchableOpacity 
} from 'react-native';
import { 
  Text, 
  Card, 
  useTheme, 
  IconButton, 
  ActivityIndicator,
  Chip,
  Searchbar,
  Surface
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// ✅ ONE HOOK FOR EVERYTHING
import useProgramHistory from './hooks/useProgramHistory';

const ProgramsHistoryListScreen = ({ onNavigate, onNavigateBack }) => {
  const theme = useTheme();
  
  // ✅ Fetch both programs list AND overall statistics with one hook
  const { 
    programs,              // List of completed/cancelled programs
    overallStatistics,     // Overall system statistics
    loading, 
    error, 
    refetch 
  } = useProgramHistory({ 
    fetchProgramsList: true,
    fetchStatistics: true 
  });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // ✅ Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  // ✅ Filter programs by search query
  const filteredPrograms = programs.filter(p => {
    if (searchQuery.length === 0) return true;
    const searchLower = searchQuery.toLowerCase();
    return (
      p.title?.toLowerCase().includes(searchLower) ||
      p.barangay?.toLowerCase().includes(searchLower) ||
      p.description?.toLowerCase().includes(searchLower)
    );
  });

  const handleProgramPress = (program) => {
    console.log('📖 Opening program history:', program.title);
    onNavigate('distribution-history', {
      programId: program.id,
      programName: program.title
    });
  };

  const getStatusColor = (status) => {
    return status === 'completed' ? '#10b981' : '#64748b';
  };

  const getStatusIcon = (status) => {
    return status === 'completed' ? 'check-circle' : 'cancel';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime()) || date.getFullYear() < 1900) {
        return 'Invalid Date';
      }
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // ===== Loading State =====
  if (loading && !refreshing) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Programs History</Text>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading history...
          </Text>
        </View>
      </View>
    );
  }

  // ===== Error State =====
  if (error && !refreshing) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Programs History</Text>
        </View>
        <View style={styles.centerContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={theme.colors.error} />
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            Failed to load history
          </Text>
          <Text style={[styles.errorSubtext, { color: theme.colors.onSurfaceVariant }]}>
            {error}
          </Text>
          <TouchableOpacity 
            style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleRefresh}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ===== Main Content =====
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <Surface style={styles.header} elevation={2}>
        <IconButton 
          icon="arrow-left" 
          size={24} 
          onPress={onNavigateBack}
          iconColor={theme.colors.onSurface}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Programs History
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {filteredPrograms.length} program(s)
          </Text>
        </View>
        <IconButton
          icon="refresh"
          size={24}
          onPress={handleRefresh}
          disabled={refreshing}
          iconColor={theme.colors.primary}
        />
      </Surface>

      {/* Modern Overall Statistics Card with Gradient */}
      {overallStatistics && (
        <View style={styles.statsContainer}>
          <Surface style={styles.statsCard} elevation={4}>
            <LinearGradient
              colors={['#6366f1', '#8b5cf6', '#ec4899']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientCard}
            >
              <View style={styles.statsHeader}>
                <View style={styles.statsHeaderLeft}>
                  <MaterialCommunityIcons name="chart-line" size={24} color="#fff" />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.statsTitle}>Overall Statistics</Text>
                    <Text style={styles.statsSubtitle}>System-wide performance</Text>
                  </View>
                </View>
              </View>

              <View style={styles.modernStatsGrid}>
                {/* Completed Programs */}
                <Surface style={styles.modernStatCard} elevation={0}>
                  <View style={[styles.statIconCircle, { backgroundColor: '#6366f120' }]}>
                    <MaterialCommunityIcons name="check-decagram" size={24} color="#6366f1" />
                  </View>
                  <Text style={styles.modernStatValue}>
                    {overallStatistics.programs?.completed || 0}
                  </Text>
                  <Text style={styles.modernStatLabel}>Completed</Text>
                </Surface>

                {/* Distributed Items */}
                <Surface style={styles.modernStatCard} elevation={0}>
                  <View style={[styles.statIconCircle, { backgroundColor: '#10b98120' }]}>
                    <MaterialCommunityIcons name="package-variant-closed" size={24} color="#10b981" />
                  </View>
                  <Text style={styles.modernStatValue}>
                    {overallStatistics.distribution?.distributed_items || 0}
                  </Text>
                  <Text style={styles.modernStatLabel}>Items Distributed</Text>
                </Surface>

                {/* Success Rate */}
                <Surface style={styles.modernStatCard} elevation={0}>
                  <View style={[styles.statIconCircle, { backgroundColor: '#f59e0b20' }]}>
                    <MaterialCommunityIcons name="chart-arc" size={24} color="#f59e0b" />
                  </View>
                  <Text style={styles.modernStatValue}>
                    {overallStatistics.distribution?.progress_percentage || 0}%
                  </Text>
                  <Text style={styles.modernStatLabel}>Success Rate</Text>
                </Surface>
              </View>
            </LinearGradient>
          </Surface>
        </View>
      )}

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Search programs..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={[styles.searchBar, { backgroundColor: theme.colors.surface }]}
          icon="magnify"
          clearIcon={searchQuery ? "close" : undefined}
          elevation={1}
        />
      </View>

      {/* Programs List */}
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
        {filteredPrograms.length > 0 ? (
          <View style={styles.listContainer}>
            {filteredPrograms.map((program) => {
              const statusColor = getStatusColor(program.status);
              const totalBeneficiaries = program.total_beneficiaries || 0;
              const totalItems = program.total_items || 0;
              const distributedItems = program.distributed_items || 0;
              const progressPercentage = totalItems > 0 
                ? Math.round((distributedItems / totalItems) * 100) 
                : 0;

              return (
                <TouchableOpacity
                  key={program.id}
                  onPress={() => handleProgramPress(program)}
                  activeOpacity={0.7}
                >
                  <Surface style={styles.programCard} elevation={2}>
                    <View style={styles.cardContent}>
                      {/* Header */}
                      <View style={styles.cardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
                            {program.title}
                          </Text>
                          {program.barangay && (
                            <View style={styles.locationRow}>
                              <MaterialCommunityIcons 
                                name="map-marker" 
                                size={14} 
                                color="#64748b" 
                              />
                              <Text variant="bodySmall" style={styles.locationText}>
                                {program.barangay}
                              </Text>
                            </View>
                          )}
                        </View>
                        <Chip
                          icon={getStatusIcon(program.status)}
                          style={{ backgroundColor: `${statusColor}20` }}
                          textStyle={{ color: statusColor, fontSize: 11, fontWeight: '600' }}
                          compact
                        >
                          {program.status?.toUpperCase()}
                        </Chip>
                      </View>

                      {/* Stats Row with Icons */}
                      <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                          <View style={[styles.miniIconCircle, { backgroundColor: '#6366f115' }]}>
                            <MaterialCommunityIcons 
                              name="account-group" 
                              size={16} 
                              color="#6366f1" 
                            />
                          </View>
                          <Text variant="bodySmall" style={styles.statText}>
                            {totalBeneficiaries} Beneficiaries
                          </Text>
                        </View>
                        <View style={styles.statItem}>
                          <View style={[styles.miniIconCircle, { backgroundColor: '#10b98115' }]}>
                            <MaterialCommunityIcons 
                              name="package-variant" 
                              size={16} 
                              color="#10b981" 
                            />
                          </View>
                          <Text variant="bodySmall" style={styles.statText}>
                            {distributedItems}/{totalItems} Items
                          </Text>
                        </View>
                      </View>

                      {/* Progress Info */}
                      <View style={styles.progressInfo}>
                        <View style={styles.progressLeft}>
                          <MaterialCommunityIcons 
                            name="chart-line" 
                            size={16} 
                            color={progressPercentage === 100 ? '#10b981' : '#f59e0b'} 
                          />
                          <Text 
                            variant="bodySmall" 
                            style={{ 
                              color: progressPercentage === 100 ? '#10b981' : '#f59e0b', 
                              marginLeft: 4,
                              fontWeight: '600'
                            }}
                          >
                            {progressPercentage}% Complete
                          </Text>
                        </View>
                        <MaterialCommunityIcons 
                          name="chevron-right" 
                          size={20} 
                          color={theme.colors.primary} 
                        />
                      </View>

                      {/* Dates */}
                      {program.start_date && program.end_date && (
                        <View style={styles.datesRow}>
                          <MaterialCommunityIcons 
                            name="calendar-range" 
                            size={14} 
                            color="#64748b" 
                          />
                          <Text variant="bodySmall" style={styles.datesText}>
                            {formatDate(program.start_date)} - {formatDate(program.end_date)}
                          </Text>
                        </View>
                      )}

                      {/* Description Preview */}
                      {program.description && (
                        <Text 
                          variant="bodySmall" 
                          style={styles.description}
                          numberOfLines={2}
                        >
                          {program.description}
                        </Text>
                      )}
                    </View>
                  </Surface>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <MaterialCommunityIcons 
                name={searchQuery ? "magnify" : "history"} 
                size={48} 
                color="#94a3b8" 
              />
            </View>
            <Text style={[styles.emptyText, { color: theme.colors.onSurface }]}>
              {searchQuery ? 'No matching programs found' : 'No completed programs yet'}
            </Text>
            {searchQuery ? (
              <>
                <Text style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
                  Try adjusting your search
                </Text>
                <TouchableOpacity 
                  style={[styles.clearButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => setSearchQuery('')}
                >
                  <Text style={styles.clearButtonText}>
                    Clear Search
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
                Completed programs will appear here
              </Text>
            )}
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: 32,
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 8, 
    paddingVertical: 8,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 12, marginTop: 2 },

  // Modern Statistics Card - REDUCED HEIGHT
  statsContainer: { 
    paddingHorizontal: 16, 
    paddingTop: 12,
    paddingBottom: 6
  },
  statsCard: { 
    borderRadius: 16, 
    overflow: 'hidden',
  },
  gradientCard: {
    padding: 16,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.3,
  },
  statsSubtitle: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  modernStatsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  modernStatCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  modernStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
    letterSpacing: -0.5,
  },
  modernStatLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
    textAlign: 'center',
  },

  // Search
  searchContainer: { paddingHorizontal: 16, paddingVertical: 8 },
  searchBar: { borderRadius: 12 },

  // Programs List
  scrollView: { flex: 1 },
  listContainer: { padding: 16 },
  programCard: { 
    borderRadius: 16, 
    marginBottom: 12,
    backgroundColor: '#fff'
  },
  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  locationRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4, 
    marginTop: 6 
  },
  locationText: { color: '#64748b', fontSize: 12 },
  
  statsRow: { 
    flexDirection: 'row', 
    gap: 16, 
    marginBottom: 12,
    flexWrap: 'wrap'
  },
  statItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8 
  },
  miniIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statText: { color: '#64748b', fontSize: 12, fontWeight: '500' },
  
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  progressLeft: { flexDirection: 'row', alignItems: 'center' },
  
  datesRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  datesText: { color: '#64748b', fontSize: 11 },
  description: { 
    color: '#64748b', 
    marginTop: 8, 
    fontSize: 12, 
    lineHeight: 18 
  },

  // Empty State
  emptyState: { 
    alignItems: 'center', 
    padding: 48, 
    marginTop: 32 
  },
  emptyIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyText: { 
    marginTop: 8, 
    fontSize: 18, 
    fontWeight: '700', 
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  emptySubtext: { 
    marginTop: 8, 
    fontSize: 14, 
    textAlign: 'center' 
  },
  clearButton: { 
    marginTop: 16, 
    paddingHorizontal: 24, 
    paddingVertical: 12, 
    borderRadius: 12 
  },
  clearButtonText: { 
    color: '#fff', 
    fontWeight: '600', 
    fontSize: 14 
  },

  // Loading & Error
  loadingText: { marginTop: 16, fontSize: 14 },
  errorText: { 
    fontSize: 18, 
    fontWeight: '700', 
    marginTop: 16, 
    textAlign: 'center' 
  },
  errorSubtext: { 
    marginTop: 8, 
    textAlign: 'center', 
    paddingHorizontal: 24, 
    fontSize: 14 
  },
  retryButton: { 
    marginTop: 24, 
    paddingHorizontal: 24, 
    paddingVertical: 12, 
    borderRadius: 12 
  },
  retryButtonText: { 
    color: '#fff', 
    fontWeight: '700', 
    fontSize: 15 
  },
});

export default ProgramsHistoryListScreen;