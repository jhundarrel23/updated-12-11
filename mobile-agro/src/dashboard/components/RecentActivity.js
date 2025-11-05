import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS, SHADOWS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

const RecentActivity = ({ 
  beneficiaries = [], 
  onBeneficiaryPress,
  onSeeAllPress 
}) => {
  const getStatusIcon = (status) => {
    return status === 'distributed' ? '✓' : '⏳';
  };

  const getStatusStyle = (status) => {
    return status === 'distributed' 
      ? styles.distributedStatus 
      : styles.pendingStatus;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Recent Distributions</Text>
        <TouchableOpacity onPress={onSeeAllPress}>
          <Text style={styles.seeAllText}>See All</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.list}>
        {beneficiaries.slice(0, 3).map((beneficiary) => (
          <TouchableOpacity
            key={beneficiary.id}
            style={styles.beneficiaryCard}
            onPress={() => onBeneficiaryPress(beneficiary)}
            activeOpacity={0.8}
          >
            <View style={styles.cardContent}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{beneficiary.avatar}</Text>
              </View>
              <View style={styles.beneficiaryInfo}>
                <Text style={styles.beneficiaryName}>{beneficiary.name}</Text>
                <Text style={styles.rsbsaNumber}>{beneficiary.rsbsaNumber}</Text>
              </View>
              <View style={styles.statusContainer}>
                <Text style={[styles.statusIcon, getStatusStyle(beneficiary.status)]}>
                  {getStatusIcon(beneficiary.status)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  seeAllText: {
    ...TYPOGRAPHY.smallBold,
    color: COLORS.primary,
  },
  list: {
    gap: SPACING.sm,
  },
  beneficiaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING.md,
    ...SHADOWS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  avatarText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.white,
  },
  beneficiaryInfo: {
    flex: 1,
    minWidth: 0,
  },
  beneficiaryName: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  rsbsaNumber: {
    ...TYPOGRAPHY.xs,
    color: COLORS.textSecondary,
  },
  statusContainer: {
    alignItems: 'center',
  },
  statusIcon: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    fontSize: 16,
    fontWeight: '700',
  },
  distributedStatus: {
    backgroundColor: '#d1fae5', // emerald-100
    color: '#047857', // emerald-700
  },
  pendingStatus: {
    backgroundColor: '#fef3c7', // amber-100
    color: '#d97706', // amber-700
  },
});

export default RecentActivity;
