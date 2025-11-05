import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, Chip, useTheme } from 'react-native-paper';

const ProgramCard = ({ 
  program, 
  onPress 
}) => {
  const { 
    id, 
    title, 
    description, 
    startDate, 
    endDate,
    status, 
    approvalStatus,
    barangay, 
    municipality,
    province,
    totalBeneficiaries, 
    distributed, 
    pending, 
    color, 
    icon,
    createdBy,
    approvedBy,
    approvedAt
  } = program;
  
  const theme = useTheme();

  const getStatusColor = (status) => {
    switch (status) {
      case 'ongoing':
        return theme.colors.primary;
      case 'pending':
        return theme.colors.secondary;
      case 'completed':
        return theme.colors.tertiary;
      default:
        return theme.colors.outline;
    }
  };

  return (
    <Card 
      style={styles.container} 
      onPress={() => onPress(program)}
    >
      <Card.Content style={styles.content}>
        <View style={styles.header}>
          <Chip 
            mode="outlined" 
            textStyle={[styles.statusText, { color: getStatusColor(status) }]}
            style={[styles.statusBadge, { borderColor: getStatusColor(status) }]}
          >
            {status.toUpperCase()}
          </Chip>
          <Title style={styles.title}>{title}</Title>
          <Title style={styles.icon}>{icon}</Title>
        </View>
        
        <Paragraph style={styles.description}>{description}</Paragraph>
        
        <View style={styles.metaInfo}>
          <Paragraph style={styles.metaText}>📍 {barangay}, {municipality}</Paragraph>
          <Paragraph style={styles.metaText}>📅 {startDate}</Paragraph>
          {endDate && <Paragraph style={styles.metaText}>🏁 {endDate}</Paragraph>}
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Title style={[styles.statValue, { color: theme.colors.primary }]}>
              {distributed}
            </Title>
            <Paragraph style={[styles.statLabel, { color: theme.colors.primary }]}>
              Done
            </Paragraph>
          </View>
          <View style={styles.statItem}>
            <Title style={[styles.statValue, { color: theme.colors.secondary }]}>
              {pending}
            </Title>
            <Paragraph style={[styles.statLabel, { color: theme.colors.secondary }]}>
              Pending
            </Paragraph>
          </View>
          <View style={styles.statItem}>
            <Title style={[styles.statValue, { color: theme.colors.tertiary }]}>
              {totalBeneficiaries}
            </Title>
            <Paragraph style={[styles.statLabel, { color: theme.colors.tertiary }]}>
              Total
            </Paragraph>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill,
                { 
                  width: `${totalBeneficiaries > 0 ? (distributed / totalBeneficiaries) * 100 : 0}%`,
                  backgroundColor: theme.colors.primary
                }
              ]} 
            />
          </View>
          <Paragraph style={styles.progressText}>
            {totalBeneficiaries > 0 ? Math.round((distributed / totalBeneficiaries) * 100) : 0}% Complete
          </Paragraph>
        </View>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    marginRight: 12,
    width: 300,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  statusBadge: {
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  title: {
    flex: 1,
    marginHorizontal: 12,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  icon: {
    fontSize: 24,
    opacity: 0.3,
  },
  description: {
    marginBottom: 16,
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  statItem: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  progressContainer: {
    marginTop: 16,
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 3,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textAlign: 'center',
  },
});

export default ProgramCard;
