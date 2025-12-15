// src/dashboard/screens/history/index.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  ScrollView, 
  RefreshControl,
  StyleSheet,
  TouchableOpacity
} from 'react-native';
import { useTheme, IconButton, Text, Card, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axiosInstance from '../../../api/axiosInstance';

/**
 * History Screen
 * Shows completed and cancelled distribution programs
 */
const HistoryScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all, completed, cancelled

  // Fetch history
  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axiosInstance.get('/api/subsidy-programs/history');
      
      if (response.data.success) {
        setPrograms(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching history:', err);
      setError(err.response?.data?.message || 'Failed to load history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchHistory();
  };

  const filteredPrograms = programs.filter(program => {
    if (filter === 'all') return true;
    return program.status === filter;
  });

  const handleProgramPress = (program) => {
    onNavigate('programs', { programId: program.id });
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
            Distribution History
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
        {/* Filter Chips */}
        <View style={styles.filterContainer}>
          <Chip
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
            style={styles.filterChip}
          >
            All
          </Chip>
          <Chip
            selected={filter === 'completed'}
            onPress={() => setFilter('completed')}
            style={styles.filterChip}
          >
            Completed
          </Chip>
          <Chip
            selected={filter === 'cancelled'}
            onPress={() => setFilter('cancelled')}
            style={styles.filterChip}
          >
            Cancelled
          </Chip>
        </View>

        {/* Programs List */}
        {loading ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
              Loading history...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              {error}
            </Text>
            <TouchableOpacity 
              style={[styles.retryButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleRefresh}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredPrograms.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              No history found
            </Text>
          </View>
        ) : (
          filteredPrograms.map((program) => (
            <Card 
              key={program.id} 
              style={[styles.programCard, { backgroundColor: theme.colors.surface }]}
              onPress={() => handleProgramPress(program)}
            >
              <Card.Content>
                <View style={styles.programHeader}>
                  <View style={styles.programInfo}>
                    <Text style={[styles.programTitle, { color: theme.colors.onSurface }]}>
                      {program.title}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <MaterialCommunityIcons name="map-marker" size={14} color={theme.colors.onSurfaceVariant} />
                      <Text style={[styles.programBarangay, { color: theme.colors.onSurfaceVariant }]}>
                        {program.barangay}
                      </Text>
                    </View>
                    <Text style={[styles.programDate, { color: theme.colors.onSurfaceVariant }]}>
                      {new Date(program.start_date).toLocaleDateString()} - {new Date(program.end_date).toLocaleDateString()}
                    </Text>
                  </View>
                  <Chip 
                    icon={program.status === 'completed' ? 'check-circle' : 'cancel'}
                    style={[
                      styles.statusChip,
                      { 
                        backgroundColor: program.status === 'completed' 
                          ? theme.colors.primaryContainer 
                          : theme.colors.errorContainer 
                      }
                    ]}
                    textStyle={{ 
                      color: program.status === 'completed' 
                        ? theme.colors.onPrimaryContainer 
                        : theme.colors.onErrorContainer 
                    }}
                  >
                    {program.status}
                  </Chip>
                </View>
              </Card.Content>
            </Card>
          ))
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
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  filterChip: {
    marginRight: 8,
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
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
  programCard: {
    margin: 16,
    marginTop: 8,
    elevation: 2,
  },
  programHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  programInfo: {
    flex: 1,
  },
  programTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  programBarangay: {
    fontSize: 14,
    marginBottom: 2,
  },
  programDate: {
    fontSize: 12,
  },
  statusChip: {
    height: 28,
  },
});

export default HistoryScreen;

