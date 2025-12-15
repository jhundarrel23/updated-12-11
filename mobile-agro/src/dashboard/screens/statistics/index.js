// src/dashboard/screens/statistics/index.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  ScrollView, 
  RefreshControl,
  StyleSheet,
  Dimensions
} from 'react-native';
import { 
  useTheme, 
  IconButton, 
  Text, 
  Card, 
  ActivityIndicator,
  Chip,
  Button,
  Divider
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axiosInstance from '../../../api/axiosInstance';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Statistics & Reports Screen
 * Shows comprehensive coordinator statistics, analytics, and reports
 */
const StatisticsScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [stats, setStats] = useState({
    activePrograms: 0,
    pendingDistributions: 0,
    pendingEnrollments: 0,
    completedToday: 0,
    totalValue: 0,
    totalDistributed: 0,
    unclaimedItems: 0,
    totalBeneficiaries: 0
  });
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('today'); // today, week, month, all

  // Fetch statistics
  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axiosInstance.get('/api/mobile/coordinator/stats');
      
      if (response.data.success) {
        setStats({
          activePrograms: response.data.stats.active_programs || 0,
          pendingDistributions: response.data.stats.pending_distributions || 0,
          pendingEnrollments: response.data.stats.pending_enrollments || 0,
          completedToday: response.data.stats.completed_today || 0,
          totalValue: response.data.stats.total_value || 0,
          totalDistributed: response.data.stats.total_distributed || 0,
          unclaimedItems: response.data.stats.unclaimed_items || 0,
          totalBeneficiaries: response.data.stats.total_beneficiaries || 0
        });
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
      setError(err.response?.data?.message || 'Failed to load statistics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch analytics data
  const fetchAnalytics = async () => {
    try {
      const response = await axiosInstance.get('/api/coordinator/analytics');
      if (response.data) {
        setAnalytics(response.data);
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchAnalytics();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchAnalytics()]);
  };

  const formatCurrency = (value) => {
    return `₱${(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch {
      return dateString;
    }
  };

  const renderStatCard = (icon, label, value, color, subtitle = null, onPress = null) => (
    <Card 
      style={[styles.statCard, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <Card.Content style={styles.statContent}>
        <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
          <MaterialCommunityIcons name={icon} size={28} color={color} />
        </View>
        <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
          {typeof value === 'number' && label.includes('Value') 
            ? formatCurrency(value) 
            : value.toLocaleString()}
        </Text>
        <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
          {label}
        </Text>
        {subtitle && (
          <Text style={[styles.statSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {subtitle}
          </Text>
        )}
      </Card.Content>
    </Card>
  );

  const renderReportSection = (title, icon, children) => (
    <Card style={[styles.reportCard, { backgroundColor: theme.colors.surface }]}>
      <Card.Content>
        <View style={styles.reportHeader}>
          <View style={styles.reportTitleContainer}>
            <MaterialCommunityIcons name={icon} size={24} color={theme.colors.primary} />
            <Text style={[styles.reportTitle, { color: theme.colors.onSurface }]}>
              {title}
            </Text>
          </View>
        </View>
        <Divider style={{ marginVertical: 12 }} />
        {children}
      </Card.Content>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        {canGoBack && (
          <IconButton
            icon="arrow-left"
            size={24}
            onPress={onNavigateBack}
            iconColor={theme.colors.onSurface}
          />
        )}
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Statistics & Reports
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            Distribution analytics and insights
          </Text>
        </View>
        <IconButton
          icon="refresh"
          size={24}
          onPress={handleRefresh}
          disabled={refreshing}
          iconColor={theme.colors.primary}
        />
      </View>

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
        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
              Loading statistics...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <MaterialCommunityIcons 
              name="alert-circle" 
              size={64} 
              color={theme.colors.error} 
            />
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              {error}
            </Text>
            <Button
              mode="contained"
              onPress={handleRefresh}
              style={{ marginTop: 16 }}
            >
              Retry
            </Button>
          </View>
        ) : (
          <>
            {/* Period Filter */}
            <View style={styles.filterContainer}>
              <Text style={[styles.filterLabel, { color: theme.colors.onSurfaceVariant }]}>
                Period:
              </Text>
              <View style={styles.filterChips}>
                {['today', 'week', 'month', 'all'].map((period) => (
                  <Chip
                    key={period}
                    selected={selectedPeriod === period}
                    onPress={() => setSelectedPeriod(period)}
                    style={styles.filterChip}
                    selectedColor={theme.colors.primary}
                  >
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </Chip>
                ))}
              </View>
            </View>

            {/* Main Stats Grid */}
            <View style={styles.statsGrid}>
              {renderStatCard(
                'package-variant-closed',
                'Active Programs',
                stats.activePrograms,
                '#3b82f6',
                null,
                () => onNavigate('programs')
              )}
              {renderStatCard(
                'account-clock',
                'Pending Enrollments',
                stats.pendingEnrollments,
                '#f59e0b',
                null,
                () => onNavigate('pending')
              )}
              {renderStatCard(
                'check-circle',
                'Completed Today',
                stats.completedToday,
                '#10b981',
                null,
                () => onNavigate('history')
              )}
              {renderStatCard(
                'currency-usd',
                'Total Value Distributed',
                stats.totalValue,
                '#8b5cf6'
              )}
            </View>

            {/* Additional Stats */}
            <View style={styles.statsGrid}>
              {renderStatCard(
                'account-group',
                'Total Beneficiaries',
                stats.totalBeneficiaries,
                '#6366f1',
                null,
                () => onNavigate('beneficiaries')
              )}
              {renderStatCard(
                'package-variant',
                'Total Distributed',
                stats.totalDistributed,
                '#10b981',
                null,
                () => onNavigate('history')
              )}
              {renderStatCard(
                'alert-circle',
                'Unclaimed Items',
                stats.unclaimedItems,
                '#ef4444',
                null,
                stats.unclaimedItems > 0 ? () => {
                  // Navigate to programs screen with filter for unclaimed items
                  onNavigate('programs', { filter: 'unclaimed' });
                } : null
              )}
              {renderStatCard(
                'chart-line',
                'Success Rate',
                stats.totalDistributed > 0 
                  ? `${Math.round((stats.totalDistributed / (stats.totalDistributed + stats.unclaimedItems)) * 100)}%`
                  : '0%',
                '#06b6d4'
              )}
            </View>

            {/* Distribution Summary Report */}
            {renderReportSection(
              'Distribution Summary',
              'chart-bar',
              <View style={styles.summaryContainer}>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryItem}>
                    <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
                    <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
                      Distributed
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.colors.onSurface }]}>
                      {stats.totalDistributed}
                    </Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <MaterialCommunityIcons name="clock-outline" size={20} color="#f59e0b" />
                    <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
                      Pending
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.colors.onSurface }]}>
                      {stats.pendingDistributions}
                    </Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <MaterialCommunityIcons name="alert-circle" size={20} color="#ef4444" />
                    <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
                      Unclaimed
                    </Text>
                    <Text style={[styles.summaryValue, { color: theme.colors.onSurface }]}>
                      {stats.unclaimedItems}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Performance Metrics */}
            {renderReportSection(
              'Performance Metrics',
              'trending-up',
              <View style={styles.metricsContainer}>
                <View style={styles.metricRow}>
                  <View style={styles.metricLeft}>
                    <MaterialCommunityIcons name="target" size={20} color={theme.colors.primary} />
                    <Text style={[styles.metricLabel, { color: theme.colors.onSurface }]}>
                      Distribution Efficiency
                    </Text>
                  </View>
                  <Text style={[styles.metricValue, { color: theme.colors.primary }]}>
                    {stats.totalDistributed > 0 
                      ? `${Math.round((stats.totalDistributed / (stats.totalDistributed + stats.unclaimedItems + stats.pendingDistributions)) * 100)}%`
                      : '0%'}
                  </Text>
                </View>
                <View style={styles.metricRow}>
                  <View style={styles.metricLeft}>
                    <MaterialCommunityIcons name="speedometer" size={20} color="#10b981" />
                    <Text style={[styles.metricLabel, { color: theme.colors.onSurface }]}>
                      Completion Rate
                    </Text>
                  </View>
                  <Text style={[styles.metricValue, { color: '#10b981' }]}>
                    {stats.completedToday > 0 ? `${stats.completedToday} today` : '0 today'}
                  </Text>
                </View>
                <View style={styles.metricRow}>
                  <View style={styles.metricLeft}>
                    <MaterialCommunityIcons name="account-multiple" size={20} color="#6366f1" />
                    <Text style={[styles.metricLabel, { color: theme.colors.onSurface }]}>
                      Beneficiaries Served
                    </Text>
                  </View>
                  <Text style={[styles.metricValue, { color: '#6366f1' }]}>
                    {stats.totalBeneficiaries}
                  </Text>
                </View>
              </View>
            )}

            {/* Analytics Data */}
            {analytics && (
              renderReportSection(
                'Farm Analytics',
                'chart-pie',
                <View style={styles.analyticsContainer}>
                  {analytics.assigned_beneficiaries && (
                    <View style={styles.analyticsRow}>
                      <Text style={[styles.analyticsLabel, { color: theme.colors.onSurfaceVariant }]}>
                        Assigned Beneficiaries:
                      </Text>
                      <Text style={[styles.analyticsValue, { color: theme.colors.onSurface }]}>
                        {analytics.assigned_beneficiaries}
                      </Text>
                    </View>
                  )}
                  {analytics.total_area && (
                    <View style={styles.analyticsRow}>
                      <Text style={[styles.analyticsLabel, { color: theme.colors.onSurfaceVariant }]}>
                        Total Farm Area:
                      </Text>
                      <Text style={[styles.analyticsValue, { color: theme.colors.onSurface }]}>
                        {analytics.total_area.toFixed(2)} hectares
                      </Text>
                    </View>
                  )}
                  {analytics.total_parcels && (
                    <View style={styles.analyticsRow}>
                      <Text style={[styles.analyticsLabel, { color: theme.colors.onSurfaceVariant }]}>
                        Total Parcels:
                      </Text>
                      <Text style={[styles.analyticsValue, { color: theme.colors.onSurface }]}>
                        {analytics.total_parcels}
                      </Text>
                    </View>
                  )}
                </View>
              )
            )}

            {/* Quick Actions */}
            <Card style={[styles.actionCard, { backgroundColor: theme.colors.surface }]}>
              <Card.Content>
                <Text style={[styles.actionTitle, { color: theme.colors.onSurface }]}>
                  Quick Actions
                </Text>
                <View style={styles.actionButtons}>
                  <Button
                    mode="outlined"
                    icon="file-document-multiple"
                    onPress={() => onNavigate('history')}
                    style={styles.actionButton}
                  >
                    View History
                  </Button>
                  <Button
                    mode="outlined"
                    icon="download"
                    onPress={() => {
                      // TODO: Implement export functionality
                      console.log('Export report');
                    }}
                    style={styles.actionButton}
                  >
                    Export Report
                  </Button>
                </View>
              </Card.Content>
            </Card>

            <View style={{ height: 32 }} />
          </>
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  headerSubtitle: {
    fontSize: 12,
    marginLeft: 8,
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
  },
  filterChip: {
    marginRight: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 12,
  },
  statCard: {
    width: (SCREEN_WIDTH - 48) / 2,
    elevation: 2,
    borderRadius: 12,
  },
  statContent: {
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  statSubtitle: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 4,
  },
  reportCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    borderRadius: 12,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reportTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  summaryContainer: {
    paddingVertical: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    gap: 4,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  metricsContainer: {
    gap: 16,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  metricLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  analyticsContainer: {
    gap: 12,
  },
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  analyticsLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  analyticsValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    borderRadius: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
});

export default StatisticsScreen;
