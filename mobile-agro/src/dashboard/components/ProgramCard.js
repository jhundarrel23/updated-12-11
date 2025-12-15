import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, useTheme, ProgressBar } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';

const ProgramCard = ({ 
  program, 
  onPress 
}) => {
  const { 
    id, 
    title, 
    description, 
    start_date,
    end_date,
    startDate, 
    endDate,
    status, 
    approval_status,
    approvalStatus,
    barangay, 
    municipality,
    province,
    beneficiaries,
    totalBeneficiaries, 
    distributed, 
    pending,
    progress_percentage,
    color, 
    icon,
    createdBy,
    approvedBy,
    approvedAt
  } = program;
  
  const theme = useTheme();
  
  // Use the correct date fields
  const start = startDate || start_date;
  const end = endDate || end_date;
  const approval = approvalStatus || approval_status;
  const total = totalBeneficiaries || beneficiaries?.length || 0;
  const distCount = distributed || 0;
  const pendCount = pending || 0;
  const progress = progress_percentage || (total > 0 ? Math.round((distCount / total) * 100) : 0);

  const getStatusConfig = (status) => {
    const statusLower = (status || '').toLowerCase();
    switch (statusLower) {
      case 'ongoing':
      case 'active':
        return {
          color: '#10b981',
          bgColor: '#d1fae5',
          borderColor: '#10b981',
          icon: 'check-circle',
          label: 'Active',
          gradient: ['#10b981', '#059669']
        };
      case 'pending':
        return {
          color: '#f59e0b',
          bgColor: '#fef3c7',
          borderColor: '#f59e0b',
          icon: 'clock-outline',
          label: 'Pending',
          gradient: ['#f59e0b', '#d97706']
        };
      case 'completed':
        return {
          color: '#6366f1',
          bgColor: '#e0e7ff',
          borderColor: '#6366f1',
          icon: 'check-circle',
          label: 'Completed',
          gradient: ['#6366f1', '#4f46e5']
        };
      default:
        return {
          color: '#6b7280',
          bgColor: '#f3f4f6',
          borderColor: '#6b7280',
          icon: 'circle-outline',
          label: status || 'Unknown',
          gradient: ['#6b7280', '#4b5563']
        };
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (error) {
      return dateString;
    }
  };

  const statusConfig = getStatusConfig(status);
  const isActive = (status || '').toLowerCase() === 'ongoing' || (status || '').toLowerCase() === 'active';

  // Get gradient colors for active programs
  const getGradientColors = () => {
    if (!isActive) return [];
    const colorMap = {
      '#10b981': ['rgba(16, 185, 129, 0.08)', 'rgba(16, 185, 129, 0.03)', 'transparent'],
      '#f59e0b': ['rgba(245, 158, 11, 0.08)', 'rgba(245, 158, 11, 0.03)', 'transparent'],
      '#6366f1': ['rgba(99, 102, 241, 0.08)', 'rgba(99, 102, 241, 0.03)', 'transparent'],
    };
    return colorMap[statusConfig.color] || ['rgba(107, 114, 128, 0.08)', 'rgba(107, 114, 128, 0.03)', 'transparent'];
  };

  return (
    <TouchableOpacity 
      activeOpacity={0.8}
      onPress={() => onPress(program)}
      style={styles.touchable}
    >
      <Card 
        style={[
          styles.container,
          isActive && styles.activeContainer
        ]} 
        elevation={isActive ? 4 : 2}
      >
        {/* Gradient Background for Active Programs */}
        {isActive && (
          <LinearGradient
            colors={getGradientColors()}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradient}
          />
        )}

        <Card.Content style={styles.content}>
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={[styles.title, { color: theme.colors.onSurface }]} numberOfLines={1}>
                {title || 'Untitled Program'}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
              <Icon name={statusConfig.icon} size={10} color={statusConfig.color} />
              <Text style={[styles.statusText, { color: statusConfig.color }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>

          {/* Location & Date */}
          <View style={styles.metaRow}>
            {barangay && (
              <View style={styles.metaItem}>
                <Icon name="map-marker" size={12} color="#64748b" />
                <Text style={styles.metaText}>{barangay}{municipality ? `, ${municipality}` : ''}</Text>
              </View>
            )}
            {(start || end) && (
              <View style={styles.metaItem}>
                <Icon name="calendar" size={12} color="#64748b" />
                <Text style={styles.metaText}>{formatDate(start)}</Text>
              </View>
            )}
          </View>

          {/* Stats Row - Compact */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {distCount}
              </Text>
              <Text style={styles.statLabel}>Done</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {pendCount}
              </Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {total}
              </Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
          </View>

          {/* Progress Bar - Compact */}
          {total > 0 && (
            <View style={styles.progressContainer}>
              <ProgressBar
                progress={progress / 100}
                color={statusConfig.color}
                style={styles.progressBar}
              />
              <Text style={[styles.progressText, { color: '#64748b' }]}>
                {progress}% Complete
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchable: {
    marginRight: 12,
  },
  container: {
    width: 300,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  activeContainer: {
    borderColor: '#e2e8f0',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  content: {
    padding: 16,
    position: 'relative',
    zIndex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 8,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#e2e8f0',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  progressContainer: {
    marginTop: 4,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
    marginBottom: 6,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default ProgramCard;