// ProfileStats.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

const ProfileStats = ({ profileData }) => {
  const theme = useTheme();

  const stats = [
    {
      label: 'Programs',
      value: profileData?.totalPrograms || 0,
      color: theme.colors.primary,
      icon: 'chart-bar'
    },
    {
      label: 'Beneficiaries',
      value: profileData?.totalBeneficiaries || 0,
      color: theme.colors.secondary,
      icon: 'account-group'
    },
    {
      label: 'Distributions',
      value: profileData?.totalDistributions || 0,
      color: theme.colors.tertiary,
      icon: 'package-variant'
    }
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.statsTitle}>Your Statistics</Text>
      
      <View style={styles.statsGrid}>
        {stats.map((stat, index) => (
          <View key={index} style={styles.statItem}>
            <MaterialCommunityIcons name={stat.icon} size={24} color={stat.color} style={styles.statIcon} />
            <Text style={[styles.statValue, { color: stat.color }]}>
              {stat.value}
            </Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING.lg,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  statsTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.xs,
  },
  statIcon: {
    marginBottom: SPACING.sm,
  },
  statValue: {
    ...TYPOGRAPHY.h2,
    fontWeight: '800',
    marginBottom: SPACING.xs,
  },
  statLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default ProfileStats;
