import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS, SHADOWS } from '../../constants/layout';

const SkeletonCard = ({ width = '100%', height = 100, style = {} }) => {
  return (
    <View style={[styles.skeletonCard, { width, height }, style]} />
  );
};

const SkeletonText = ({ width = '80%', height = 16, style = {} }) => {
  return (
    <View style={[styles.skeletonText, { width, height }, style]} />
  );
};

const SkeletonCircle = ({ size = 40, style = {} }) => {
  return (
    <View style={[styles.skeletonCircle, { width: size, height: size }, style]} />
  );
};

const DashboardSkeleton = () => {
  return (
    <View style={styles.container}>
      {/* Header Skeleton */}
      <View style={styles.headerSkeleton}>
        <View style={styles.headerTop}>
          <View>
            <SkeletonText width="60%" height={24} style={{ marginBottom: 8 }} />
            <SkeletonText width="40%" height={14} />
          </View>
          <View style={styles.headerRight}>
            <SkeletonCircle size={40} style={{ marginRight: 8 }} />
            <SkeletonCircle size={40} />
          </View>
        </View>
        <SkeletonCard height={44} style={{ marginTop: 16 }} />
      </View>

      {/* Featured Banner Skeleton */}
      <SkeletonCard height={140} style={{ marginHorizontal: 20, marginVertical: 16 }} />

      {/* Quick Stats Skeleton */}
      <View style={styles.statsSkeleton}>
        <SkeletonCard width="48%" height={80} />
        <SkeletonCard width="48%" height={80} />
      </View>

      {/* Programs Section Skeleton */}
      <View style={styles.sectionSkeleton}>
        <View style={styles.sectionHeader}>
          <SkeletonText width="40%" height={20} />
          <SkeletonText width="20%" height={16} />
        </View>
        <View style={styles.programsSkeleton}>
          <SkeletonCard width={280} height={200} style={{ marginRight: 12 }} />
          <SkeletonCard width={280} height={200} style={{ marginRight: 12 }} />
          <SkeletonCard width={280} height={200} />
        </View>
      </View>

      {/* Recent Activity Skeleton */}
      <View style={styles.sectionSkeleton}>
        <View style={styles.sectionHeader}>
          <SkeletonText width="50%" height={20} />
          <SkeletonText width="20%" height={16} />
        </View>
        <View style={styles.activitySkeleton}>
          <View style={styles.activityItem}>
            <SkeletonCircle size={48} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <SkeletonText width="70%" height={16} style={{ marginBottom: 4 }} />
              <SkeletonText width="50%" height={12} />
            </View>
            <SkeletonCard width={60} height={24} />
          </View>
          <View style={styles.activityItem}>
            <SkeletonCircle size={48} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <SkeletonText width="70%" height={16} style={{ marginBottom: 4 }} />
              <SkeletonText width="50%" height={12} />
            </View>
            <SkeletonCard width={60} height={24} />
          </View>
          <View style={styles.activityItem}>
            <SkeletonCircle size={48} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <SkeletonText width="70%" height={16} style={{ marginBottom: 4 }} />
              <SkeletonText width="50%" height={12} />
            </View>
            <SkeletonCard width={60} height={24} />
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  skeletonCard: {
    backgroundColor: COLORS.gray200,
    borderRadius: RADIUS.md,
    ...SHADOWS.sm,
  },
  skeletonText: {
    backgroundColor: COLORS.gray200,
    borderRadius: RADIUS.sm,
  },
  skeletonCircle: {
    backgroundColor: COLORS.gray200,
    borderRadius: RADIUS.full,
  },
  headerSkeleton: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerRight: {
    flexDirection: 'row',
  },
  statsSkeleton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  sectionSkeleton: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  programsSkeleton: {
    flexDirection: 'row',
    paddingLeft: SPACING.lg,
  },
  activitySkeleton: {
    paddingHorizontal: SPACING.lg,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.md,
  },
});

export { SkeletonCard, SkeletonText, SkeletonCircle, DashboardSkeleton };
