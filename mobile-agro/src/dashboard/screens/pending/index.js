import React, { useState, useMemo } from 'react';
import { 
  View, 
  ScrollView, 
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { 
  useTheme,
  Appbar,
  Text, 
  Searchbar, 
  ActivityIndicator,
  Button,
  Chip,
  Surface,
  IconButton,
} from 'react-native-paper';
import { useRSBSAEnrollments } from './useRSBSAEnrollments';

const STATUS_FILTERS = [
  { id: 'pending', label: 'Pending', icon: 'clock-outline' },
  { id: 'assigned', label: 'Assigned', icon: 'account-check' },
  { id: 'completed', label: 'Completed', icon: 'check-circle' },
  { id: 'all', label: 'All', icon: 'format-list-bulleted' },
];

const PendingScreen = ({ user, onNavigate, onNavigateBack, canGoBack }) => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');

  const { 
    enrollments, 
    loading, 
    error, 
    refreshing, 
    refetch 
  } = useRSBSAEnrollments(user);

  const getApplicantName = (enrollment) => {
    const userInfo = enrollment.user;
    if (!userInfo) return 'Unknown Applicant';
    return [userInfo.fname, userInfo.mname, userInfo.lname, userInfo.extension_name]
      .filter(Boolean)
      .join(' ') || 'Unknown Applicant';
  };

  const getBarangay = (enrollment) => {
    return enrollment?.beneficiary_detail?.barangay || 'N/A';
  };

  const isPending = (enrollment) =>
    enrollment.application_status === 'pending' && !enrollment.reviewed_by;

  const isAssigned = (enrollment) =>
    enrollment.application_status === 'pending' &&
    !!enrollment.reviewed_by &&
    enrollment.reviewed_by === user?.id;

  const isCompleted = (enrollment) =>
    !!enrollment.interview_completed_at ||
    ['approved', 'rejected'].includes(enrollment.application_status);

  const stats = useMemo(() => ({
    pending: enrollments.filter(isPending).length,
    assigned: enrollments.filter(isAssigned).length,
    completed: enrollments.filter(isCompleted).length,
  }), [enrollments, user?.id]);

  const filteredEnrollments = useMemo(() => {
    return enrollments.filter((enrollment) => {
      const matchesFilter = (() => {
        switch (statusFilter) {
          case 'pending':
            return isPending(enrollment);
          case 'assigned':
            return isAssigned(enrollment);
          case 'completed':
            return isCompleted(enrollment);
          case 'all':
          default:
            return true;
        }
      })();

      if (!matchesFilter) return false;

      if (!searchQuery) return true;
      const haystack = [
        getApplicantName(enrollment),
        enrollment.application_reference_code,
        getBarangay(enrollment)
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(searchQuery.toLowerCase());
    });
  }, [enrollments, statusFilter, searchQuery, user?.id]);

  const getStatusMeta = (enrollment) => {
    if (isPending(enrollment)) {
      return { label: 'Pending', color: '#f59e0b', icon: 'clock-outline' };
    }
    if (isAssigned(enrollment)) {
      return { label: 'Assigned', color: '#3b82f6', icon: 'account-check' };
    }
    if (enrollment.application_status === 'approved') {
      return { label: 'Approved', color: '#10b981', icon: 'check-circle' };
    }
    if (enrollment.application_status === 'rejected') {
      return { label: 'Rejected', color: '#ef4444', icon: 'close-circle' };
    }
    if (isCompleted(enrollment)) {
      return { label: 'Completed', color: '#8b5cf6', icon: 'checkbox-marked-circle' };
    }
    return { label: enrollment.application_status, color: '#6b7280', icon: 'information' };
  };

  const renderEnrollmentCard = (enrollment) => {
    const statusMeta = getStatusMeta(enrollment);
    const enrollmentId = enrollment?.id;

    return (
      <TouchableOpacity
        key={enrollment.id}
        activeOpacity={0.7}
        onPress={enrollmentId ? () => onNavigate?.('enrollment-details', { enrollmentId }) : undefined}
      >
        <Surface style={styles.card} elevation={0}>
          <View style={styles.cardContent}>
            <View style={[styles.statusIndicator, { backgroundColor: statusMeta.color }]} />
            
            <View style={styles.cardBody}>
              <View style={styles.cardTop}>
                <Text variant="titleSmall" style={styles.cardName} numberOfLines={1}>
                  {getApplicantName(enrollment)}
                </Text>
                <Text variant="labelSmall" style={[styles.cardReference, { color: theme.colors.onSurfaceVariant }]}>
                  {enrollment.application_reference_code}
                </Text>
              </View>
              
              <View style={styles.cardBottom}>
                <View style={styles.locationRow}>
                  <IconButton
                    icon="map-marker-outline"
                    size={14}
                    iconColor={theme.colors.onSurfaceVariant}
                    style={styles.locationIcon}
                  />
                  <Text variant="bodySmall" style={[styles.locationText, { color: theme.colors.onSurfaceVariant }]}>
                    {getBarangay(enrollment)}
                  </Text>
                </View>
                
                <View style={[styles.statusBadge, { backgroundColor: statusMeta.color + '15' }]}>
                  <Text style={[styles.statusText, { color: statusMeta.color }]}>
                    {statusMeta.label}
                  </Text>
                </View>
              </View>
            </View>

            <IconButton
              icon="chevron-right"
              size={18}
              iconColor={theme.colors.onSurfaceVariant}
              style={styles.chevronIcon}
            />
          </View>
        </Surface>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {canGoBack && (
        <Appbar.Header mode="small">
          <Appbar.BackAction onPress={onNavigateBack} />
          <Appbar.Content title="Enrollments" />
          <Appbar.Action icon="refresh" onPress={refetch} />
        </Appbar.Header>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refetch}
            colors={[theme.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Compact Header Section */}
        <View style={styles.headerSection}>
          <Searchbar
            placeholder="Search enrollments..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.search}
            elevation={0}
            icon="magnify"
            clearIcon="close"
          />

          {/* Inline Stats */}
          <View style={styles.statsRow}>
            <View style={[styles.statBadge, { backgroundColor: '#f59e0b15' }]}>
              <Text style={[styles.statNum, { color: '#f59e0b' }]}>{stats.pending}</Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Pending</Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: '#3b82f615' }]}>
              <Text style={[styles.statNum, { color: '#3b82f6' }]}>{stats.assigned}</Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Assigned</Text>
            </View>
            <View style={[styles.statBadge, { backgroundColor: '#10b98115' }]}>
              <Text style={[styles.statNum, { color: '#10b981' }]}>{stats.completed}</Text>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Complete</Text>
            </View>
          </View>

          {/* Filter Pills */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}
          >
            {STATUS_FILTERS.map((filter) => (
              <Chip
                key={filter.id}
                icon={filter.icon}
                selected={statusFilter === filter.id}
                onPress={() => setStatusFilter(filter.id)}
                style={styles.filterChip}
                compact
                mode="flat"
                showSelectedOverlay
              >
                {filter.label}
              </Chip>
            ))}
          </ScrollView>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text variant="bodyMedium" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
              Loading enrollments...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <IconButton
              icon="alert-circle-outline"
              size={48}
              iconColor={theme.colors.error}
            />
            <Text variant="titleMedium" style={[styles.errorText, { color: theme.colors.error }]}>
              {error}
            </Text>
            <Button mode="contained" onPress={refetch} style={styles.retryButton}>
              Retry
            </Button>
          </View>
        ) : filteredEnrollments.length === 0 ? (
          <View style={styles.centerContainer}>
            <IconButton
              icon="file-document-outline"
              size={48}
              iconColor={theme.colors.onSurfaceVariant}
            />
            <Text variant="titleMedium" style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              No enrollments found
            </Text>
            <Text variant="bodySmall" style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
              Try adjusting your filters or search
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredEnrollments.map(renderEnrollmentCard)}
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  
  // Compact Header
  headerSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  search: {
    borderRadius: 12,
    elevation: 0,
    backgroundColor: 'transparent',
  },
  
  // Inline Stats
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  statNum: {
    fontWeight: '700',
    fontSize: 16,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  
  // Filters
  filtersContent: {
    gap: 6,
  },
  filterChip: {
    borderRadius: 20,
    height: 32,
  },
  
  // Card List
  list: {
    paddingHorizontal: 16,
    gap: 10,
  },
  card: {
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#f0f0f0',
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingRight: 4,
  },
  statusIndicator: {
    width: 4,
    height: '100%',
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  cardBody: {
    flex: 1,
    paddingLeft: 16,
    gap: 8,
  },
  cardTop: {
    gap: 2,
  },
  cardName: {
    fontWeight: '600',
    fontSize: 15,
    lineHeight: 20,
  },
  cardReference: {
    fontSize: 11,
    opacity: 0.6,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -8,
  },
  locationIcon: {
    margin: 0,
    padding: 0,
  },
  locationText: {
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  chevronIcon: {
    margin: 0,
  },
  
  // Empty States
  centerContainer: {
    paddingVertical: 64,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
  },
  errorText: {
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    marginTop: 8,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 12,
    fontWeight: '600',
  },
  emptySubtext: {
    textAlign: 'center',
    marginTop: 6,
    opacity: 0.7,
  },
});

export default PendingScreen;