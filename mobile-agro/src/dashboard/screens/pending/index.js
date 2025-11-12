// src/dashboard/screens/pending/index.js
import React, { useState } from 'react';
import { 
  View, 
  ScrollView, 
  RefreshControl,
  StyleSheet,
  TouchableOpacity
} from 'react-native';
import { useTheme, IconButton, Text, Card, Chip } from 'react-native-paper';
import axiosInstance from '../../../api/axiosInstance';

/**
 * Pending Distributions Screen
 * Shows all pending distribution items for the coordinator
 */
const PendingScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [pendingItems, setPendingItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Fetch pending items
  const fetchPendingItems = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axiosInstance.get('/api/mobile/coordinator/programs');
      
      if (response.data.success) {
        // Extract all pending items from programs
        const items = [];
        response.data.data.forEach(program => {
          program.beneficiaries.forEach(beneficiary => {
            beneficiary.items.forEach(item => {
              if (item.status === 'pending') {
                items.push({
                  ...item,
                  program: {
                    id: program.id,
                    title: program.title,
                    barangay: program.barangay
                  },
                  beneficiary: {
                    id: beneficiary.id,
                    name: beneficiary.name,
                    rsbsa_number: beneficiary.rsbsa_number,
                    barangay: beneficiary.barangay
                  }
                });
              }
            });
          });
        });
        
        setPendingItems(items);
      }
    } catch (err) {
      console.error('Error fetching pending items:', err);
      setError(err.response?.data?.message || 'Failed to load pending items');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  React.useEffect(() => {
    fetchPendingItems();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPendingItems();
  };

  const handleItemPress = (item) => {
    // Navigate to distribution screen
    onNavigate('distribution', { 
      programId: item.program.id,
      itemId: item.id,
      beneficiaryId: item.beneficiary.id
    });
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
            Pending Distributions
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
        {/* Stats */}
        <View style={styles.statsContainer}>
          <Card style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {pendingItems.length}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Pending Items
              </Text>
            </Card.Content>
          </Card>
        </View>

        {/* Pending Items List */}
        {loading ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
              Loading pending items...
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
        ) : pendingItems.length === 0 ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              No pending distributions
            </Text>
          </View>
        ) : (
          pendingItems.map((item, index) => (
            <Card 
              key={index} 
              style={[styles.itemCard, { backgroundColor: theme.colors.surface }]}
              onPress={() => handleItemPress(item)}
            >
              <Card.Content>
                <View style={styles.itemHeader}>
                  <View style={styles.itemInfo}>
                    <Text style={[styles.itemName, { color: theme.colors.onSurface }]}>
                      {item.item_name}
                    </Text>
                    <Text style={[styles.beneficiaryName, { color: theme.colors.onSurfaceVariant }]}>
                      {item.beneficiary.name}
                    </Text>
                    <Text style={[styles.programName, { color: theme.colors.primary }]}>
                      {item.program.title}
                    </Text>
                  </View>
                  <Chip 
                    icon="clock-outline" 
                    style={[styles.statusChip, { backgroundColor: theme.colors.errorContainer }]}
                    textStyle={{ color: theme.colors.onErrorContainer }}
                  >
                    Pending
                  </Chip>
                </View>
                
                <View style={styles.itemDetails}>
                  <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
                    Quantity: {item.quantity} {item.unit}
                  </Text>
                  <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
                    Location: {item.beneficiary.barangay}
                  </Text>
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
  statsContainer: {
    padding: 16,
  },
  statCard: {
    elevation: 2,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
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
  itemCard: {
    margin: 16,
    marginTop: 8,
    elevation: 2,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  beneficiaryName: {
    fontSize: 14,
    marginBottom: 2,
  },
  programName: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusChip: {
    height: 28,
  },
  itemDetails: {
    marginTop: 8,
  },
  detailText: {
    fontSize: 12,
    marginBottom: 4,
  },
});

export default PendingScreen;

