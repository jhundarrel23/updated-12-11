// HomeScreen.styles.js
import { StyleSheet } from 'react-native';
import { COLORS } from '../../constants/colors';
import { SPACING, RADIUS, SHADOWS } from '../../constants/layout';
import { TYPOGRAPHY } from '../../constants/typography';

export const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.errorDark,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  errorOverlay: {
    position: 'absolute',
    top: '50%',
    left: 16,
    right: 16,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
    ...SHADOWS.lg,
    borderWidth: 1,
    borderColor: COLORS.errorLight,
  },

  // Header styles
  header: {
    marginHorizontal: SPACING.md,
    marginVertical: SPACING.sm,
    borderRadius: RADIUS['2xl'],
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    margin: 0,
    marginRight: 4,
  },
  locationText: {
    fontSize: 14,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  notificationButton: {
    margin: 0,
  },
  searchInput: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.xl,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },

  // Section styles
  section: {
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  programsScroll: {
    paddingLeft: 0,
  },
  programsContent: {
    paddingRight: SPACING.md,
    paddingLeft: SPACING.sm,
  },
  emptyState: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING['2xl'],
    marginHorizontal: 0,
    alignItems: 'center',
    ...SHADOWS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Beneficiaries styles
  beneficiariesContainer: {
    padding: SPACING.md,
  },
  backButton: {
    marginBottom: SPACING.md,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  programInfo: {
    backgroundColor: COLORS.successLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  programTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  programLocation: {
    fontSize: 14,
    color: '#065f46',
  },
  beneficiariesList: {
    gap: SPACING.sm,
  },
  beneficiaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  beneficiaryCardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  beneficiaryAvatar: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  beneficiaryAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
  },
  beneficiaryDetails: {
    flex: 1,
    minWidth: 0,
  },
  beneficiaryName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  beneficiaryRsbsa: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  beneficiaryLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  beneficiaryBarangay: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  beneficiaryStatus: {
    alignItems: 'center',
  },
  statusText: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.md,
    fontSize: 10,
    fontWeight: '600',
  },
  distributedStatus: {
    backgroundColor: COLORS.successLight,
    color: COLORS.successDark,
  },
  pendingStatus: {
    backgroundColor: COLORS.warningLight,
    color: COLORS.warningDark,
  },
  itemsContainer: {
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
  },
  itemsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  itemName: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  itemQuantity: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },

  // Distribution styles
  distributionContainer: {
    padding: SPACING.md,
  },
  distributionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING.md,
    ...SHADOWS.md,
  },
  beneficiaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  beneficiaryAvatarLarge: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  beneficiaryAvatarLargeText: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.white,
  },
  beneficiaryInfo: {
    flex: 1,
  },
  beneficiaryNameLarge: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  beneficiaryRsbsaLarge: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  itemsSummary: {
    backgroundColor: COLORS.successLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  itemsSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.successDark,
    marginBottom: SPACING.sm,
  },
  itemSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#a7f3d0',
  },
  itemSummaryLeft: {
    flex: 1,
  },
  itemSummaryName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  itemSummaryQuantity: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  itemSummaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.successDark,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 2,
    borderTopColor: COLORS.primary,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.successDark,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  startDistributionButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  cameraIcon: {
    fontSize: 24,
    marginRight: SPACING.sm,
  },
  startDistributionText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Capture styles
  captureContainer: {
    padding: SPACING.md,
  },
  progressCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  progressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  progressValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
  },
  itemsCaptureList: {
    marginBottom: SPACING.md,
  },
  itemCaptureCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['2xl'],
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.lg,
  },
  itemCaptureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  itemNumber: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  itemNumberText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.white,
  },
  itemCaptureInfo: {
    flex: 1,
  },
  itemCaptureName: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.textPrimary,
  },
  itemCaptureQuantity: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
  },
  checkIcon: {
    fontSize: 24,
    color: COLORS.success,
  },
  photoPlaceholder: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS['2xl'],
    height: 192,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  cameraIconLarge: {
    fontSize: 40,
    color: COLORS.textLight,
  },
  captureButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.xl,
    paddingVertical: SPACING.sm,
  },
  captureButtonText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.white,
    textAlign: 'center',
  },
  photoCaptured: {
    backgroundColor: COLORS.successLight,
    borderRadius: RADIUS['2xl'],
    height: 192,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  checkIconLarge: {
    fontSize: 40,
    color: COLORS.success,
    marginBottom: SPACING.sm,
  },
  photoCapturedText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.success,
  },
  signatureButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS['2xl'],
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.lg,
  },
  penIcon: {
    fontSize: 24,
    marginRight: SPACING.sm,
  },
  signatureButtonText: {
    ...TYPOGRAPHY.buttonLarge,
    color: COLORS.white,
  },

  // Signature styles
  signatureContainer: {
    padding: SPACING.lg,
  },
  signatureCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS['3xl'],
    padding: SPACING.lg,
    ...SHADOWS.lg,
  },
  signatureTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  signaturePlaceholder: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS['2xl'],
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  signaturePlaceholderText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  signatureInstructions: {
    ...TYPOGRAPHY.small,
    color: COLORS.textLight,
  },
  signatureButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  clearButton: {
    flex: 1,
    backgroundColor: COLORS.gray200,
    borderRadius: RADIUS.xl,
    paddingVertical: SPACING.sm,
  },
  clearButtonText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#7c3aed',
    borderRadius: RADIUS.xl,
    paddingVertical: SPACING.sm,
  },
  saveButtonText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.white,
    textAlign: 'center',
  },
  signatureCaptured: {
    backgroundColor: COLORS.successLight,
    borderRadius: RADIUS['2xl'],
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  signatureCapturedText: {
    ...TYPOGRAPHY.bodyBold,
    color: COLORS.success,
  },
  completeButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS['2xl'],
    paddingVertical: SPACING.md,
  },
  completeButtonText: {
    ...TYPOGRAPHY.buttonLarge,
    color: COLORS.white,
    textAlign: 'center',
  },

  // Bottom Navigation styles
  bottomNavigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: RADIUS['2xl'],
    borderTopRightRadius: RADIUS['2xl'],
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  navContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  navItem: {
    alignItems: 'center',
    paddingVertical: 4,
    flex: 1,
  },
  navIcon: {
    margin: 0,
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  navIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 4,
  },
});