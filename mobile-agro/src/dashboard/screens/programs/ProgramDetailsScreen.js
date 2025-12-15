// ProgramDetailsScreen.js - Ultra-Organized Modern Design
import React, { useState, useEffect } from 'react';
import { View, ScrollView, RefreshControl, Modal, Pressable } from 'react-native';
import { Text, Card, Button, useTheme, IconButton, ActivityIndicator, ProgressBar } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { styles } from './ProgramDetailsScreen.styles';
import useProgramDetails from './hooks/useProgramDetails';
import useDistribution from './hooks/useDistribution';

// ============================================
// MODAL COMPONENTS
// ============================================

const ConfirmationModal = ({ visible, onDismiss, onConfirm, title, message, stats, confirmText, confirmColor, loading }) => {
  const theme = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <Pressable style={styles.modalOverlay} onPress={onDismiss}>
        <Pressable style={[styles.modalContent, { backgroundColor: theme.colors.surface }]} onPress={(e) => e.stopPropagation()}>
          {/* Modal Icon */}
          <View style={[styles.modalIconCircle, { backgroundColor: `${theme.colors.primary}15` }]}>
            <Icon name="truck-delivery" size={32} color={theme.colors.primary} />
          </View>

          {/* Modal Title */}
          <Text variant="headlineSmall" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
            {title}
          </Text>

          {/* Modal Message */}
          <Text variant="bodyMedium" style={[styles.modalMessage, { color: theme.colors.onSurfaceVariant }]}>
            {message}
          </Text>

          {/* Stats Display */}
          {stats && (
            <View style={[styles.modalStats, { backgroundColor: `${theme.colors.primary}08` }]}>
              {stats.map((stat, index) => (
                <View key={index} style={styles.modalStatRow}>
                  <View style={[styles.modalStatIcon, { backgroundColor: `${stat.color}15` }]}>
                    <Icon name={stat.icon} size={24} color={stat.color} />
                  </View>
                  <View style={styles.modalStatText}>
                    <Text style={[styles.modalStatValue, { color: theme.colors.onSurface }]}>
                      {stat.value}
                    </Text>
                    <Text style={[styles.modalStatLabel, { color: theme.colors.onSurfaceVariant }]}>
                      {stat.label}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.modalActions}>
            <Button mode="outlined" onPress={onDismiss} style={styles.modalButton} disabled={loading}>
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={onConfirm}
              style={[styles.modalButton, { backgroundColor: confirmColor || theme.colors.primary }]}
              loading={loading}
              disabled={loading}
            >
              {confirmText}
            </Button>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const InfoModal = ({ visible, onDismiss, title, message, actionText, onAction }) => {
  const theme = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <Pressable style={styles.modalOverlay} onPress={onDismiss}>
        <Pressable style={[styles.modalContent, { backgroundColor: theme.colors.surface }]} onPress={(e) => e.stopPropagation()}>
          <View style={[styles.modalIconCircle, { backgroundColor: `${theme.colors.primary}15` }]}>
            <Icon name="information" size={32} color={theme.colors.primary} />
          </View>
          <Text variant="headlineSmall" style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
            {title}
          </Text>
          <Text variant="bodyMedium" style={[styles.modalMessage, { color: theme.colors.onSurfaceVariant }]}>
            {message}
          </Text>
          <View style={styles.modalActions}>
            <Button mode="contained" onPress={onAction || onDismiss} style={[styles.modalButton, { flex: 1 }]}>
              {actionText || 'Continue'}
            </Button>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ============================================
// CARD COMPONENTS
// ============================================

const ProgramHeaderCard = ({ program, statusConfig, totalBeneficiaries, totalItems, progressPercentage, theme }) => (
  <Card style={[styles.heroCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
    <Card.Content>
      {/* Title and Status */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text variant="headlineMedium" style={[styles.programTitle, { color: theme.colors.onSurface }]}>
            {program.title || 'Untitled Program'}
          </Text>
          {program.barangay && (
            <View style={styles.locationRow}>
              <Icon name="map-marker" size={16} color={theme.colors.onSurfaceVariant} />
              <Text variant="bodyMedium" style={[styles.locationText, { color: theme.colors.onSurfaceVariant }]}>
                {program.barangay}
              </Text>
            </View>
          )}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
          <Icon name={statusConfig.icon} size={14} color={statusConfig.color} />
          <Text style={[styles.statusText, { color: statusConfig.color }]}>
            {statusConfig.label}
          </Text>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <View style={[styles.statIconWrapper, { backgroundColor: `${theme.colors.primary}15` }]}>
            <Icon name="account-group" size={24} color={theme.colors.primary} />
          </View>
          <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>{totalBeneficiaries}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Beneficiaries</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <View style={[styles.statIconWrapper, { backgroundColor: `${theme.colors.primary}15` }]}>
            <Icon name="package-variant" size={24} color={theme.colors.primary} />
          </View>
          <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>{totalItems}</Text>
          <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Total Items</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <View style={[styles.statIconWrapper, { backgroundColor: '#10b98115' }]}>
            <Icon name="chart-line" size={24} color="#10b981" />
          </View>
          <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>{progressPercentage.toFixed(0)}%</Text>
          <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Complete</Text>
        </View>
      </View>
    </Card.Content>
  </Card>
);

const ProgressCard = ({ totalItems, distributedItems, outForDeliveryItems, pendingItems, progressPercentage, theme }) => {
  // Ensure progress is a valid number between 0 and 1 for ProgressBar
  const safeProgress = Math.max(0, Math.min(1, (Number(progressPercentage) || 0) / 100));
  const safePercentage = Math.max(0, Math.min(100, Number(progressPercentage) || 0));
  
  return (
    <Card style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={0}>
      <Card.Content>
        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIcon, { backgroundColor: `${theme.colors.primary}15` }]}>
            <Icon name="chart-box-outline" size={22} color={theme.colors.primary} />
          </View>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Distribution Progress
          </Text>
        </View>

        {/* Progress Bar Section */}
        <View style={styles.progressContainer}>
          <View style={styles.progressInfo}>
            <Text style={[styles.progressLabel, { color: theme.colors.onSurfaceVariant }]}>
              Overall Completion
            </Text>
            <Text style={[styles.progressPercentage, { color: theme.colors.primary }]}>
              {safePercentage.toFixed(0)}%
            </Text>
          </View>
          <ProgressBar
            progress={safeProgress}
            color={theme.colors.primary}
            style={styles.progressBar}
          />
          <Text style={[styles.progressCount, { color: theme.colors.onSurfaceVariant }]}>
            {distributedItems} of {totalItems} items distributed
          </Text>
        </View>

        {/* Metrics Grid */}
        <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <View style={[styles.metricIcon, { backgroundColor: '#10b98115' }]}>
            <Icon name="check-circle" size={20} color="#10b981" />
          </View>
          <Text style={[styles.metricValue, { color: '#10b981' }]}>{distributedItems}</Text>
          <Text style={[styles.metricLabel, { color: theme.colors.onSurfaceVariant }]}>Distributed</Text>
        </View>

        <View style={styles.metricCard}>
          <View style={[styles.metricIcon, { backgroundColor: '#f59e0b15' }]}>
            <Icon name="truck-fast" size={20} color="#f59e0b" />
          </View>
          <Text style={[styles.metricValue, { color: '#f59e0b' }]}>{outForDeliveryItems}</Text>
          <Text style={[styles.metricLabel, { color: theme.colors.onSurfaceVariant }]}>In Transit</Text>
        </View>

        <View style={styles.metricCard}>
          <View style={[styles.metricIcon, { backgroundColor: '#64748b15' }]}>
            <Icon name="clock-outline" size={20} color="#64748b" />
          </View>
          <Text style={[styles.metricValue, { color: '#64748b' }]}>{pendingItems}</Text>
          <Text style={[styles.metricLabel, { color: theme.colors.onSurfaceVariant }]}>Pending</Text>
        </View>
        </View>
      </Card.Content>
    </Card>
  );
};

const DeliveryManagementCard = ({ 
  canStartDelivery, 
  hasActiveDelivery, 
  pendingItems, 
  outForDeliveryItems,
  distributedItems,
  totalItems,
  onStartDelivery, 
  onContinue, 
  submitting, 
  theme 
}) => (
  <Card style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={0}>
    <Card.Content>
      {/* Section Header with Badge */}
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIcon, { backgroundColor: `${theme.colors.primary}15` }]}>
          <Icon name="truck-delivery" size={22} color={theme.colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Delivery Management
          </Text>
          {canStartDelivery && (
            <View style={[styles.badge, { backgroundColor: '#10b98115' }]}>
              <Icon name="circle" size={8} color="#10b981" />
              <Text style={[styles.badgeText, { color: '#10b981' }]}>Ready to Start</Text>
            </View>
          )}
          {hasActiveDelivery && (
            <View style={[styles.badge, { backgroundColor: '#f59e0b15' }]}>
              <Icon name="circle" size={8} color="#f59e0b" />
              <Text style={[styles.badgeText, { color: '#f59e0b' }]}>Active Delivery</Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Button */}
      {canStartDelivery ? (
        <View style={styles.actionContainer}>
          <Button
            mode="contained"
            icon="truck-fast"
            onPress={onStartDelivery}
            disabled={submitting}
            loading={submitting}
            style={styles.actionButton}
            contentStyle={styles.actionButtonContent}
            labelStyle={styles.actionButtonLabel}
          >
            Start Delivery Route
          </Button>
          <Text style={[styles.actionHint, { color: theme.colors.onSurfaceVariant }]}>
            {pendingItems} item{pendingItems !== 1 ? 's' : ''} will be marked as out for delivery
          </Text>
        </View>
      ) : hasActiveDelivery ? (
        <View style={styles.actionContainer}>
          <Button
            mode="contained"
            icon="clipboard-check-outline"
            onPress={onContinue}
            style={[styles.actionButton, { backgroundColor: '#f59e0b' }]}
            contentStyle={styles.actionButtonContent}
            labelStyle={styles.actionButtonLabel}
          >
            Continue Distribution
          </Button>
          <Text style={[styles.actionHint, { color: theme.colors.onSurfaceVariant }]}>
            {outForDeliveryItems} item{outForDeliveryItems !== 1 ? 's' : ''} ready for distribution
          </Text>
        </View>
      ) : (
        <View style={styles.actionContainer}>
          <Button
            mode="outlined"
            icon="eye-outline"
            onPress={onContinue}
            style={styles.actionButton}
            contentStyle={styles.actionButtonContent}
            labelStyle={styles.actionButtonLabel}
          >
            View Distribution Status
          </Button>
          <Text style={[styles.actionHint, { color: theme.colors.onSurfaceVariant }]}>
            {distributedItems === totalItems ? 'All items have been distributed' : 'No pending items available'}
          </Text>
        </View>
      )}
    </Card.Content>
  </Card>
);

const ProgramInfoCard = ({ program, theme }) => {
  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (e) {
      return 'Invalid date';
    }
  };

  return (
    <Card style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={0}>
      <Card.Content>
        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIcon, { backgroundColor: `${theme.colors.primary}15` }]}>
            <Icon name="information-outline" size={22} color={theme.colors.primary} />
          </View>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Program Information
          </Text>
        </View>

        {/* Info Items */}
        <View style={styles.infoList}>
          <View style={styles.infoItem}>
            <View style={[styles.infoIcon, { backgroundColor: `${theme.colors.primary}12` }]}>
              <Icon name="calendar-range" size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>Duration</Text>
              <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
                {formatDate(program.start_date)} - {formatDate(program.end_date)}
              </Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <View style={[styles.infoIcon, { backgroundColor: '#10b98112' }]}>
              <Icon name="check-decagram" size={20} color="#10b981" />
            </View>
            <View style={styles.infoContent}>
              <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>Approval Status</Text>
              <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
                {program.approval_status?.charAt(0).toUpperCase() + program.approval_status?.slice(1) || 'Pending'}
              </Text>
            </View>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
};

const DescriptionCard = ({ description, theme }) => (
  <Card style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={0}>
    <Card.Content>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIcon, { backgroundColor: `${theme.colors.primary}15` }]}>
          <Icon name="text" size={22} color={theme.colors.primary} />
        </View>
        <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
          Description
        </Text>
      </View>
      <Text variant="bodyLarge" style={[styles.descriptionText, { color: theme.colors.onSurface }]}>
        {description}
      </Text>
    </Card.Content>
  </Card>
);

// ============================================
// MAIN SCREEN COMPONENT
// ============================================

const ProgramDetailsScreen = ({ programId, program, onNavigate, onNavigateBack }) => {
  const theme = useTheme();
  const validProgramId = programId || program?.id;
  
  const { program: fullProgram, loading, refreshing, error, handleRefresh } = useProgramDetails(validProgramId);
  const { startDelivery, getDeliveryStatus, submitting } = useDistribution();
  
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [deliveryStatus, setDeliveryStatus] = useState(null);
  const [showStartDeliveryModal, setShowStartDeliveryModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [infoModalConfig, setInfoModalConfig] = useState({});

  // ===== Effects =====
  useEffect(() => {
    if (!validProgramId) {
      setIsInitialLoad(false);
      return;
    }

    const autoRefresh = async () => {
      await handleRefresh();
      await fetchDeliveryStatus();
      setIsInitialLoad(false);
    };

    autoRefresh();
  }, [validProgramId]);

  const fetchDeliveryStatus = async () => {
    if (!validProgramId) return;
    const result = await getDeliveryStatus(validProgramId);
    if (result.success) setDeliveryStatus(result.data);
  };

  // ===== Helper Functions =====
  const getStatusConfig = (status) => {
    const configs = {
      active: { color: '#10b981', bgColor: '#d1fae5', icon: 'circle', label: 'Active' },
      ongoing: { color: '#10b981', bgColor: '#d1fae5', icon: 'circle', label: 'Ongoing' },
      completed: { color: '#6366f1', bgColor: '#e0e7ff', icon: 'check-circle', label: 'Completed' },
      pending: { color: '#f59e0b', bgColor: '#fef3c7', icon: 'clock-outline', label: 'Pending' },
      cancelled: { color: '#ef4444', bgColor: '#fee2e2', icon: 'close-circle', label: 'Cancelled' },
    };
    return configs[status] || { color: '#6b7280', bgColor: '#f3f4f6', icon: 'circle-outline', label: 'Unknown' };
  };

  // ===== Calculations =====
  const displayProgram = fullProgram || program;
  const totalBeneficiaries = displayProgram?.beneficiaries?.length || 0;
  const totalItems = displayProgram?.beneficiaries?.reduce((sum, b) => sum + (b.items?.length || 0), 0) || 0;
  const distributedItems = displayProgram?.beneficiaries?.reduce((sum, b) => 
    sum + (b.items?.filter(i => i.status === 'distributed').length || 0), 0
  ) || 0;
  
  // Calculate progress percentage from actual distributed items
  const calculatedProgress = totalItems > 0 ? (distributedItems / totalItems) * 100 : 0;
  // Ensure progressPercentage is a valid number between 0 and 100
  const rawProgress = displayProgram?.progress_percentage ?? calculatedProgress;
  const progressPercentage = Math.max(0, Math.min(100, Number(rawProgress) || 0));
  
  // Calculate items by status from program data if deliveryStatus is not available
  const calculatedPendingItems = displayProgram?.beneficiaries?.reduce((sum, b) => 
    sum + (b.items?.filter(i => i.status === 'pending').length || 0), 0
  ) || 0;
  const calculatedOutForDeliveryItems = displayProgram?.beneficiaries?.reduce((sum, b) => 
    sum + (b.items?.filter(i => i.status === 'out_for_delivery').length || 0), 0
  ) || 0;
  const calculatedUnclaimedItems = displayProgram?.beneficiaries?.reduce((sum, b) => 
    sum + (b.items?.filter(i => i.status === 'unclaimed').length || 0), 0
  ) || 0;
  
  // Use deliveryStatus stats if available, otherwise fall back to calculated values
  const pendingItems = deliveryStatus?.stats?.pending ?? calculatedPendingItems;
  const outForDeliveryItems = deliveryStatus?.stats?.out_for_delivery ?? calculatedOutForDeliveryItems;
  const unclaimedItems = deliveryStatus?.stats?.unclaimed ?? calculatedUnclaimedItems;

  const canStartDelivery = deliveryStatus?.can_start_delivery && 
    displayProgram?.approval_status === 'approved' && 
    displayProgram?.status === 'ongoing' &&
    pendingItems > 0;

  const hasActiveDelivery = outForDeliveryItems > 0 || unclaimedItems > 0;
  const isProgramActive = displayProgram?.approval_status === 'approved' && 
    (displayProgram?.status === 'ongoing' || displayProgram?.status === 'active');

  const statusConfig = getStatusConfig(displayProgram?.status);

  // ===== Handlers =====
  const handleStartDeliveryAndNavigate = async () => {
    if (pendingItems === 0) {
      setInfoModalConfig({
        title: 'No Pending Items',
        message: 'All items have been processed. You can view the distribution status.',
        actionText: 'View Distribution'
      });
      setShowInfoModal(true);
      return;
    }
    setShowStartDeliveryModal(true);
  };

  const confirmStartDelivery = async () => {
    const result = await startDelivery(validProgramId);
    
    if (result.success) {
      setShowStartDeliveryModal(false);
      await handleRefresh();
      await fetchDeliveryStatus();
      
      onNavigate('distribution-list', { 
        programId: validProgramId,
        programName: displayProgram.title,
        program: displayProgram
      });
    } else {
      setShowStartDeliveryModal(false);
      setInfoModalConfig({
        title: 'Delivery Start Failed',
        message: result.error || 'Unable to start delivery route. Please try again.',
        actionText: 'Close'
      });
      setShowInfoModal(true);
    }
  };

  const handleContinueDistribution = () => {
    onNavigate('distribution-list', { 
      programId: validProgramId,
      programName: displayProgram.title,
      program: displayProgram
    });
  };

  const handleInfoModalAction = () => {
    setShowInfoModal(false);
    if (infoModalConfig.title === 'No Pending Items') {
      handleContinueDistribution();
    }
  };

  // ===== Error States =====
  if (!validProgramId) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Program Details</Text>
        </View>
        <View style={styles.centerContainer}>
          <Icon name="alert-circle-outline" size={80} color={theme.colors.error} />
          <Text variant="headlineSmall" style={[styles.errorTitle, { color: theme.colors.error }]}>
            Invalid Program
          </Text>
          <Text variant="bodyMedium" style={[styles.errorMessage, { color: theme.colors.onSurfaceVariant }]}>
            Program ID is missing or invalid
          </Text>
          <Button mode="contained" onPress={onNavigateBack} style={styles.errorButton}>
            Return to Programs
          </Button>
        </View>
      </View>
    );
  }

  if (loading && isInitialLoad) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Program Details</Text>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading program details...
          </Text>
        </View>
      </View>
    );
  }

  if (error && !displayProgram) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
          <Text style={styles.headerTitle}>Program Details</Text>
        </View>
        <View style={styles.centerContainer}>
          <Icon name="alert-circle-outline" size={80} color={theme.colors.error} />
          <Text variant="headlineSmall" style={[styles.errorTitle, { color: theme.colors.error }]}>
            Unable to Load Program
          </Text>
          <Text variant="bodyMedium" style={[styles.errorMessage, { color: theme.colors.onSurfaceVariant }]}>
            {error || 'An error occurred'}
          </Text>
          <Button mode="contained" onPress={handleRefresh} style={styles.errorButton}>Try Again</Button>
          <Button mode="text" onPress={onNavigateBack} style={{ marginTop: 12 }}>Return to Programs</Button>
        </View>
      </View>
    );
  }

  // ===== Main Render =====
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }]}>
        <IconButton icon="arrow-left" size={24} onPress={onNavigateBack} />
        <Text style={styles.headerTitle} numberOfLines={1}>Program Details</Text>
        <IconButton 
          icon="refresh" 
          size={24} 
          onPress={async () => {
            await handleRefresh();
            await fetchDeliveryStatus();
          }}
          disabled={refreshing}
        />
      </View>

      {/* Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              await handleRefresh();
              await fetchDeliveryStatus();
            }}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Program Header */}
        <ProgramHeaderCard
          program={displayProgram}
          statusConfig={statusConfig}
          totalBeneficiaries={totalBeneficiaries}
          totalItems={totalItems}
          progressPercentage={progressPercentage}
          theme={theme}
        />

        {/* Progress Card */}
        {totalItems > 0 && (
          <ProgressCard
            totalItems={totalItems}
            distributedItems={distributedItems}
            outForDeliveryItems={outForDeliveryItems}
            pendingItems={pendingItems}
            progressPercentage={progressPercentage}
            theme={theme}
          />
        )}

        {/* Delivery Management */}
        {isProgramActive && (
          <DeliveryManagementCard
            canStartDelivery={canStartDelivery}
            hasActiveDelivery={hasActiveDelivery}
            pendingItems={pendingItems}
            outForDeliveryItems={outForDeliveryItems}
            distributedItems={distributedItems}
            totalItems={totalItems}
            onStartDelivery={handleStartDeliveryAndNavigate}
            onContinue={handleContinueDistribution}
            submitting={submitting}
            theme={theme}
          />
        )}

        {/* Program Information */}
        <ProgramInfoCard program={displayProgram} theme={theme} />

        {/* Description */}
        {displayProgram?.description && (
          <DescriptionCard description={displayProgram.description} theme={theme} />
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Modals */}
      <ConfirmationModal
        visible={showStartDeliveryModal}
        onDismiss={() => setShowStartDeliveryModal(false)}
        onConfirm={confirmStartDelivery}
        title="Start Delivery Route"
        message="You are about to mark all pending items as out for delivery and begin the distribution process."
        stats={[
          { icon: 'package-variant', value: pendingItems, label: 'Items', color: theme.colors.primary }
        ]}
        confirmText="Start Delivery"
        confirmColor={theme.colors.primary}
        loading={submitting}
      />

      <InfoModal
        visible={showInfoModal}
        onDismiss={() => setShowInfoModal(false)}
        title={infoModalConfig.title}
        message={infoModalConfig.message}
        actionText={infoModalConfig.actionText}
        onAction={handleInfoModalAction}
      />
    </View>
  );
};

export default ProgramDetailsScreen;