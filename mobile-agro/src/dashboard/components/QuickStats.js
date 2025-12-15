import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, useTheme } from 'react-native-paper';

const QuickStats = ({ stats = {} }) => {
  const { activePrograms = 0, pendingEnrollments = 0 } = stats;
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        <Card style={[styles.card, { backgroundColor: theme.colors.primaryContainer }]}>
          <Card.Content style={styles.cardContent}>
            <Paragraph style={[styles.label, { color: theme.colors.primary }]}>
              Active Programs
            </Paragraph>
            <Title style={[styles.value, { color: theme.colors.primary }]}>
              {activePrograms}
            </Title>
          </Card.Content>
        </Card>
        <Card style={[styles.card, { backgroundColor: theme.colors.secondaryContainer }]}>
          <Card.Content style={styles.cardContent}>
            <Paragraph style={[styles.label, { color: theme.colors.secondary }]}>
              Pending Enrollments
            </Paragraph>
            <Title style={[styles.value, { color: theme.colors.secondary }]}>
              {pendingEnrollments}
            </Title>
          </Card.Content>
        </Card>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  cardContent: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  label: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
});

export default QuickStats;
