import React from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Card, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const ProgramsGrid = ({ programs, onProgramPress, loading }) => {
  const theme = useTheme();

  const getStatusConfig = (status) => {
    switch (status) {
      case 'active':
        return {
          color: '#10b981',
          bgColor: '#d1fae5',
          icon: 'circle',
          label: 'Active'
        };
      case 'completed':
        return {
          color: '#6366f1',
          bgColor: '#e0e7ff',
          icon: 'check-circle',
          label: 'Completed'
        };
      case 'pending':
        return {
          color: '#f59e0b',
          bgColor: '#fef3c7',
          icon: 'clock-outline',
          label: 'Pending'
        };
      default:
        return {
          color: '#6b7280',
          bgColor: '#f3f4f6',
          icon: 'circle-outline',
          label: status
        };
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
          Loading programs...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {programs.map((program) => {
        const statusConfig = getStatusConfig(program.status);
        
        return (
          <TouchableOpacity
            key={program.id}
            onPress={() => onProgramPress(program)}
            activeOpacity={0.7}
          >
            <Card style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={0}>
              <Card.Content style={styles.cardContent}>
                {/* Header Section */}
                <View style={styles.headerSection}>
                  <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]} numberOfLines={2}>
                    {program.title || program.program_name || 'Untitled Program'}
                  </Text>
                  
                  <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
                    <Icon name={statusConfig.icon} size={12} color={statusConfig.color} />
                    <Text style={[styles.statusText, { color: statusConfig.color }]}>
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>

                {/* Details Section */}
                <View style={styles.detailsSection}>
                  <View style={styles.detailItem}>
                    <View style={[styles.iconCircle, { backgroundColor: `${theme.colors.primary}15` }]}>
                      <Icon name="map-marker" size={16} color={theme.colors.primary} />
                    </View>
                    <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]} numberOfLines={1}>
                      {program.barangay || program.location || 'Location not specified'}
                    </Text>
                  </View>

                  {program.totalBeneficiaries !== undefined && (
                    <View style={styles.detailItem}>
                      <View style={[styles.iconCircle, { backgroundColor: `${theme.colors.primary}15` }]}>
                        <Icon name="account-group" size={16} color={theme.colors.primary} />
                      </View>
                      <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
                        {program.totalBeneficiaries.toLocaleString()} Beneficiaries
                      </Text>
                    </View>
                  )}

                  {program.date && (
                    <View style={styles.detailItem}>
                      <View style={[styles.iconCircle, { backgroundColor: `${theme.colors.primary}15` }]}>
                        <Icon name="calendar" size={16} color={theme.colors.primary} />
                      </View>
                      <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
                        {new Date(program.date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric' 
                        })}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Footer Section */}
                <View style={styles.footerSection}>
                  <View style={styles.viewDetailsButton}>
                    <Text style={[styles.viewDetailsText, { color: theme.colors.primary }]}>
                      View Details
                    </Text>
                    <Icon name="arrow-right" size={16} color={theme.colors.primary} />
                  </View>
                </View>
              </Card.Content>
            </Card>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
  },
  cardContent: {
    padding: 16,
  },
  
  // Header Section
  headerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  cardTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 24,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  
  // Details Section
  detailsSection: {
    gap: 10,
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  
  // Footer Section
  footerSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  viewDetailsText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  
  // Loading
  loadingContainer: {
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default ProgramsGrid;



