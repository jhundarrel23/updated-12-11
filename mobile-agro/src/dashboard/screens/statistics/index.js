// src/dashboard/screens/statistics/index.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  ScrollView, 
  RefreshControl,
  StyleSheet
} from 'react-native';
import { useTheme, IconButton, Text, Card } from 'react-native-paper';
import axiosInstance from '../../../api/axiosInstance';

/**
 * Statistics Screen
 * Shows coordinator statistics and reports
 */
const StatisticsScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [stats, setStats] = useState({
    activePrograms: 0,
    pendingDistributions: 0,
    completedToday: 0,
    totalValue: 0
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Fetch statistics
  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axiosInstance.get('/api/mobile/coordinator/stats');
      
      if (response.data.success) {
        setStats(response.data.stats);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
      setError(err.response?.data?.message || 'Failed to load statistics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchStats();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      {canGoBack && (
        <View style={styles.headerBar}>
          <IconButton
            icon="arrow-left"
            size={24}
            onPress={onNavigateBack}
            iconColor={theme.colors.onSurface}
          />
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Statistics & Reports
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
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statIcon, { color: theme.colors.primary }]}>
                📊
              </Text>
              <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                {stats.activePrograms}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Active Programs
              </Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statIcon, { color: theme.colors.error }]}>
                ⏳
              </Text>
              <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                {stats.pendingDistributions}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Pending
              </Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statIcon, { color: theme.colors.primary }]}>
                ✅
              </Text>
              <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                {stats.completedToday}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Completed Today
              </Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statIcon, { color: theme.colors.primary }]}>
                💰
              </Text>
              <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>
                ₱{(stats.totalValue || 0).toLocaleString()}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Total Value
              </Text>
            </Card.Content>
          </Card>
        </View>

        {loading && (
          <View style={styles.centerContainer}>
            <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
              Loading statistics...
            </Text>
          </View>
        )}

        {error && (
          <View style={styles.centerContainer}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              {error}
            </Text>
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
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  scrollView: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
  },
  statCard: {
    width: '48%',
    margin: '1%',
    elevation: 2,
  },
  statContent: {
    alignItems: 'center',
    padding: 16,
  },
  statIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
  },
});

export default StatisticsScreen;

