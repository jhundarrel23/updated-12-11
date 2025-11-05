import React, { useState, useRef } from 'react';
import { 
  View, 
  ScrollView, 
  Alert,
  RefreshControl,
  Text,
  TouchableOpacity
} from 'react-native';
import { 
  TextInput, 
  Card, 
  Title, 
  Paragraph, 
  Avatar,
  useTheme,
  IconButton,
} from 'react-native-paper';

// Import components
import FeaturedBanner from '../components/FeaturedBanner';
import QuickStats from '../components/QuickStats';
import ProgramCard from '../components/ProgramCard';
import RecentActivity from '../components/RecentActivity';
import { DashboardSkeleton } from '../components/SkeletonLoader';

// Import hooks
import useDashboardStats from '../hooks/useDashboardStats';
import useDashboardData from '../hooks/useDashboardData';
import useDistribution from '../hooks/useDistribution';

// Import styles
import { styles } from './HomeScreen.styles';

const HomeScreen = ({ user, onLogout, onNavigateToProfile }) => {
  const [currentView, setCurrentView] = useState('home');
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [itemPhotos, setItemPhotos] = useState({});
  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [signature, setSignature] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef(null);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const theme = useTheme();

  // Use custom hooks
  const { stats, refreshing, refreshStats } = useDashboardStats();
  const { programs, beneficiaries, loading, error, refreshData } = useDashboardData();
  const { 
    loading: distributionLoading, 
    error: distributionError, 
    confirmDistribution: confirmDistributionAPI, 
    uploadDistributionPhotos, 
    uploadSignature,
    completeDistribution 
  } = useDistribution();

  const handleProgramPress = (program) => {
    setSelectedProgram(program);
    setCurrentView('beneficiaries');
  };

  const handleBeneficiaryPress = (beneficiary) => {
    setSelectedBeneficiary(beneficiary);
    setCurrentView('distribute');
  };

  const handleDistribute = () => {
    setCurrentView('capture');
    setCurrentItemIndex(0);
    setItemPhotos({});
  };

  const handleItemPhotoCapture = (itemId) => {
    setItemPhotos(prev => ({
      ...prev,
      [itemId]: `photo-${itemId}-${Date.now()}.jpg`
    }));
  };

  const allItemsPhotographed = () => {
    return selectedBeneficiary?.items.every(item => itemPhotos[item.id]);
  };

  const initCanvas = () => {
    // Canvas initialization would go here for signature capture
  };

  const startDrawing = (e) => {
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const saveSignature = () => {
    setSignature('signature-captured');
  };

  const clearSignature = () => {
    setSignature(null);
  };

  const confirmDistribution = async () => {
    try {
      if (!selectedBeneficiary) {
        Alert.alert('Error', 'No beneficiary selected');
        return;
      }

      const distributionData = {
        photos: Object.values(itemPhotos),
        signature: signature,
        items_distributed: selectedBeneficiary.items.map(item => ({
          item_id: item.id,
          quantity: item.quantity,
          status: itemPhotos[item.id] ? 'distributed' : 'pending'
        }))
      };

      const result = await completeDistribution(selectedBeneficiary.id, distributionData);
      
      if (result.success) {
        Alert.alert(
          'Distribution Complete',
          '✅ Distribution completed successfully!',
          [
            {
              text: 'OK',
              onPress: () => {
                setCurrentView('home');
                setItemPhotos({});
                setSignature(null);
                setCurrentItemIndex(0);
                refreshData();
                refreshStats();
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to complete distribution');
      }
    } catch (error) {
      console.error('Distribution error:', error);
      Alert.alert('Error', 'An unexpected error occurred during distribution');
    }
  };

  const handleRefresh = async () => {
    await Promise.all([refreshStats(), refreshData()]);
  };

  const filteredPrograms = programs.filter(program =>
    program.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    program.barangay.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredBeneficiaries = beneficiaries.filter(beneficiary =>
    beneficiary.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    beneficiary.rsbsaNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading || distributionLoading) {
    return (
      <View style={styles.container}>
        <DashboardSkeleton />
      </View>
    );
  }

  if (error && !programs.length && !beneficiaries.length) {
    return (
      <View style={styles.container}>
        <DashboardSkeleton />
        <View style={styles.errorOverlay}>
          <Text style={styles.errorText}>
            {error || 'Failed to load dashboard data'}
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Home View */}
        {currentView === 'home' && (
          <>
            {/* Header */}
            <Card style={[styles.header, { backgroundColor: theme.colors.surface }]}>
              <Card.Content>
                <View style={styles.headerTop}>
                  <View style={styles.headerLeft}>
                    <Title style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
                      Distribution
                    </Title>
                    <View style={styles.locationContainer}>
                      <IconButton
                        icon="map-marker"
                        size={16}
                        iconColor={theme.colors.onSurfaceVariant}
                        style={styles.locationIcon}
                      />
                      <Paragraph style={[styles.locationText, { color: theme.colors.onSurfaceVariant }]}>
                        Tubod, Northern Mindanao
                      </Paragraph>
                    </View>
                  </View>
                  <View style={styles.headerRight}>
                    <IconButton
                      icon="bell"
                      size={24}
                      iconColor={theme.colors.onSurfaceVariant}
                      style={styles.notificationButton}
                    />
                    <Avatar.Text 
                      size={40} 
                      label="JD" 
                      style={{ backgroundColor: theme.colors.primary }}
                    />
                  </View>
                </View>

                {/* Search Bar */}
                <TextInput
                  style={[styles.searchInput, { backgroundColor: theme.colors.surfaceVariant }]}
                  placeholder="Search programs or beneficiaries..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  left={<TextInput.Icon icon="magnify" />}
                />
              </Card.Content>
            </Card>

            {/* Featured Banner */}
            <FeaturedBanner
              title="Today's Progress"
              subtitle="Quick Stats"
              description={`${stats.completedToday || 0} distributions completed`}
              buttonText="View Details"
              onPress={() => Alert.alert('Details', 'Feature coming soon!')}
              icon="📊"
            />

            {/* Quick Stats */}
            <QuickStats stats={stats} />

            {/* Programs Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Active Programs</Text>
                <TouchableOpacity>
                  <Text style={styles.seeAllText}>See All</Text>
                </TouchableOpacity>
              </View>

              {filteredPrograms.length > 0 ? (
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.programsScroll}
                  contentContainerStyle={styles.programsContent}
                >
                  {filteredPrograms.map(program => (
                    <ProgramCard
                      key={program.id}
                      program={program}
                      onPress={handleProgramPress}
                    />
                  ))}
                </ScrollView>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No active programs found</Text>
                  <Text style={styles.emptyStateSubtext}>Programs will appear here when available</Text>
                </View>
              )}
            </View>

            {/* Recent Beneficiaries */}
            <RecentActivity
              beneficiaries={filteredBeneficiaries}
              onBeneficiaryPress={handleBeneficiaryPress}
              onSeeAllPress={() => Alert.alert('All Beneficiaries', 'Feature coming soon!')}
            />
          </>
        )}

        {/* Beneficiaries List */}
        {currentView === 'beneficiaries' && (
          <View style={styles.beneficiariesContainer}>
            <TouchableOpacity
              onPress={() => setCurrentView('home')}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.programInfo}>
              <Text style={styles.programTitle}>{selectedProgram?.title}</Text>
              <Text style={styles.programLocation}>{selectedProgram?.barangay}</Text>
            </View>

            <ScrollView style={styles.beneficiariesList}>
              {filteredBeneficiaries.map(beneficiary => (
                <TouchableOpacity
                  key={beneficiary.id}
                  style={styles.beneficiaryCard}
                  onPress={() => handleBeneficiaryPress(beneficiary)}
                >
                  <View style={styles.beneficiaryCardContent}>
                    <View style={styles.beneficiaryAvatar}>
                      <Text style={styles.beneficiaryAvatarText}>{beneficiary.avatar}</Text>
                    </View>
                    <View style={styles.beneficiaryDetails}>
                      <Text style={styles.beneficiaryName}>{beneficiary.name}</Text>
                      <Text style={styles.beneficiaryRsbsa}>{beneficiary.rsbsaNumber}</Text>
                      <View style={styles.beneficiaryLocation}>
                        <Text style={styles.locationIcon}>📍</Text>
                        <Text style={styles.beneficiaryBarangay}>{beneficiary.barangay}</Text>
                      </View>
                    </View>
                    <View style={styles.beneficiaryStatus}>
                      <Text style={[
                        styles.statusText,
                        beneficiary.status === 'distributed' ? styles.distributedStatus : styles.pendingStatus
                      ]}>
                        {beneficiary.status === 'distributed' ? '✓ Done' : '⏳ Pending'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemsContainer}>
                    <Text style={styles.itemsTitle}>Items ({beneficiary.items.length}):</Text>
                    {beneficiary.items.map((item, i) => (
                      <View key={i} style={styles.itemRow}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        <Text style={styles.itemQuantity}>{item.quantity} {item.unit}</Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Distribution Details */}
        {currentView === 'distribute' && selectedBeneficiary && (
          <View style={styles.distributionContainer}>
            <TouchableOpacity
              onPress={() => setCurrentView('beneficiaries')}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.distributionCard}>
              <View style={styles.beneficiaryHeader}>
                <View style={styles.beneficiaryAvatarLarge}>
                  <Text style={styles.beneficiaryAvatarLargeText}>{selectedBeneficiary.avatar}</Text>
                </View>
                <View style={styles.beneficiaryInfo}>
                  <Text style={styles.beneficiaryNameLarge}>{selectedBeneficiary.name}</Text>
                  <Text style={styles.beneficiaryRsbsaLarge}>{selectedBeneficiary.rsbsaNumber}</Text>
                </View>
              </View>

              <View style={styles.itemsSummary}>
                <Text style={styles.itemsSummaryTitle}>Items to Distribute:</Text>
                {selectedBeneficiary.items.map((item, i) => (
                  <View key={i} style={styles.itemSummaryRow}>
                    <View style={styles.itemSummaryLeft}>
                      <Text style={styles.itemSummaryName}>{item.name}</Text>
                      <Text style={styles.itemSummaryQuantity}>{item.quantity} {item.unit}</Text>
                    </View>
                    <Text style={styles.itemSummaryValue}>₱{item.value.toLocaleString()}</Text>
                  </View>
                ))}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total:</Text>
                  <Text style={styles.totalValue}>
                    ₱{selectedBeneficiary.items.reduce((sum, item) => sum + item.value, 0).toLocaleString()}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.startDistributionButton}
                onPress={handleDistribute}
              >
                <Text style={styles.cameraIcon}>📷</Text>
                <Text style={styles.startDistributionText}>Start Distribution</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Photo Capture */}
        {currentView === 'capture' && selectedBeneficiary && (
          <View style={styles.captureContainer}>
            <TouchableOpacity
              onPress={() => setCurrentView('distribute')}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Progress</Text>
                <Text style={styles.progressValue}>
                  {Object.keys(itemPhotos).length}/{selectedBeneficiary.items.length}
                </Text>
              </View>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill,
                    { width: `${(Object.keys(itemPhotos).length / selectedBeneficiary.items.length) * 100}%` }
                  ]}
                />
              </View>
            </View>

            <ScrollView style={styles.itemsCaptureList}>
              {selectedBeneficiary.items.map((item, index) => (
                <View key={item.id} style={styles.itemCaptureCard}>
                  <View style={styles.itemCaptureHeader}>
                    <View style={styles.itemNumber}>
                      <Text style={styles.itemNumberText}>{index + 1}</Text>
                    </View>
                    <View style={styles.itemCaptureInfo}>
                      <Text style={styles.itemCaptureName}>{item.name}</Text>
                      <Text style={styles.itemCaptureQuantity}>{item.quantity} {item.unit}</Text>
                    </View>
                    {itemPhotos[item.id] && (
                      <Text style={styles.checkIcon}>✓</Text>
                    )}
                  </View>

                  {!itemPhotos[item.id] ? (
                    <>
                      <View style={styles.photoPlaceholder}>
                        <Text style={styles.cameraIconLarge}>📷</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.captureButton}
                        onPress={() => handleItemPhotoCapture(item.id)}
                      >
                        <Text style={styles.captureButtonText}>Capture Photo</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <View style={styles.photoCaptured}>
                      <Text style={styles.checkIconLarge}>✓</Text>
                      <Text style={styles.photoCapturedText}>Photo Captured!</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>

            {allItemsPhotographed() && (
              <TouchableOpacity
                style={styles.signatureButton}
                onPress={() => setCurrentView('signature')}
              >
                <Text style={styles.penIcon}>✏️</Text>
                <Text style={styles.signatureButtonText}>Get Signature</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Signature */}
        {currentView === 'signature' && (
          <View style={styles.signatureContainer}>
            <TouchableOpacity
              onPress={() => setCurrentView('capture')}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.signatureCard}>
              <Text style={styles.signatureTitle}>Beneficiary Signature</Text>
              
              {!signature ? (
                <>
                  <View style={styles.signaturePlaceholder}>
                    <Text style={styles.signaturePlaceholderText}>Signature Canvas</Text>
                    <Text style={styles.signatureInstructions}>Draw signature here</Text>
                  </View>
                  <View style={styles.signatureButtons}>
                    <TouchableOpacity
                      style={styles.clearButton}
                      onPress={clearSignature}
                    >
                      <Text style={styles.clearButtonText}>Clear</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={saveSignature}
                    >
                      <Text style={styles.saveButtonText}>Save</Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.signatureCaptured}>
                    <Text style={styles.checkIconLarge}>✓</Text>
                    <Text style={styles.signatureCapturedText}>Signature Captured!</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.completeButton}
                    onPress={confirmDistribution}
                  >
                    <Text style={styles.completeButtonText}>Complete Distribution</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <Card style={[styles.bottomNavigation, { backgroundColor: theme.colors.surface }]} elevation={8}>
        <Card.Content style={styles.navContent}>
          {[
            { icon: 'home', label: 'Home', active: currentView === 'home', view: 'home' },
            { icon: 'chart-line', label: 'Stats', active: false },
            { icon: 'file-document-multiple', label: 'Reports', active: false },
            { icon: 'account', label: 'Profile', active: false, action: 'profile' }
          ].map((item, i) => (
            <TouchableOpacity
              key={i}
              style={styles.navItem}
              onPress={() => {
                if (item.action === 'profile') {
                  onNavigateToProfile();
                } else if (item.view) {
                  setCurrentView(item.view);
                }
              }}
            >
              <IconButton
                icon={item.icon}
                size={24}
                iconColor={item.active ? theme.colors.primary : theme.colors.onSurfaceVariant}
                style={styles.navIcon}
              />
              <Paragraph style={[
                styles.navLabel, 
                { color: item.active ? theme.colors.primary : theme.colors.onSurfaceVariant }
              ]}>
                {item.label}
              </Paragraph>
              {item.active && (
                <View style={[styles.navIndicator, { backgroundColor: theme.colors.primary }]} />
              )}
            </TouchableOpacity>
          ))}
        </Card.Content>
      </Card>
    </View>
  );
};

export default HomeScreen;