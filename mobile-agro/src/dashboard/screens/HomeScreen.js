  import React, { useState, useRef } from 'react';
  import { 
    View, 
    ScrollView, 
    Alert,
    RefreshControl,
    Text,
    TouchableOpacity,
    Image
  } from 'react-native';
  import { 
    TextInput, 
    Card, 
    Title, 
    Paragraph, 
    Avatar,
    useTheme,
    IconButton,
    Badge,
    Chip
  } from 'react-native-paper';
  import { MaterialCommunityIcons } from '@expo/vector-icons';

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
    const [signature, setSignature] = useState(null);
    const theme = useTheme();

    // Use custom hooks
    const { stats, refreshing, refreshStats } = useDashboardStats();
    const { programs, beneficiaries, loading, error, refreshData } = useDashboardData();
    const { 
      loading: distributionLoading, 
      error: distributionError, 
      confirmDistribution: confirmDistributionAPI,
      completeDistribution 
    } = useDistribution();

    // Get user initials for avatar
    const getUserInitials = () => {
      if (user?.fname && user?.lname) {
        return `${user.fname[0]}${user.lname[0]}`.toUpperCase();
      }
      return 'U';
    };

    const handleProgramPress = (program) => {
      setSelectedProgram(program);
      // Filter beneficiaries for this program
      const programBeneficiaries = beneficiaries.filter(b => 
        b.programId === program.id
      );
      setCurrentView('beneficiaries');
    };

    const handleBeneficiaryPress = (beneficiary) => {
      setSelectedBeneficiary(beneficiary);
      // If we can find the program for this beneficiary, show program details
      const program = programs.find(p => p.id === beneficiary.programId);
      if (program) {
        setSelectedProgram(program);
        setCurrentView('beneficiaries');
      } else {
        // Fallback: open distribution flow if program not found
        setCurrentView('distribute');
      }
    };

    const handleDistribute = () => {
      setCurrentView('capture');
      setItemPhotos({});
    };

    const handleItemPhotoCapture = (itemId) => {
      // In real app, this would open camera
      setItemPhotos(prev => ({
        ...prev,
        [itemId]: `data:image/jpeg;base64,captured-photo-${itemId}`
      }));
    };

    const allItemsPhotographed = () => {
      if (!selectedBeneficiary?.items) return false;
      return selectedBeneficiary.items.every(item => itemPhotos[item.id]);
    };

    const saveSignature = () => {
      // In real app, this would capture signature
      setSignature('data:image/png;base64,signature-captured');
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

        if (!allItemsPhotographed()) {
          Alert.alert('Error', 'Please capture photos of all items');
          return;
        }

        if (!signature) {
          Alert.alert('Error', 'Please capture beneficiary signature');
          return;
        }

        // Distribute each item
        const distributionPromises = selectedBeneficiary.items.map(item => 
          confirmDistributionAPI(item.id, {
            photo_proof: itemPhotos[item.id],
            signature: signature,
            remarks: `Distributed to ${selectedBeneficiary.name}`
          })
        );

        const results = await Promise.all(distributionPromises);
        
        const allSuccessful = results.every(r => r.success);
        
        if (allSuccessful) {
          Alert.alert(
            'Distribution Complete',
            '✅ All items distributed successfully!',
            [
              {
                text: 'OK',
                onPress: () => {
                  setCurrentView('home');
                  setItemPhotos({});
                  setSignature(null);
                  setSelectedBeneficiary(null);
                  setSelectedProgram(null);
                  refreshData();
                  refreshStats();
                }
              }
            ]
          );
        } else {
          Alert.alert('Error', 'Some items failed to distribute. Please try again.');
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

    const getProgramBeneficiaries = () => {
      if (!selectedProgram) return [];
      return beneficiaries.filter(b => b.programId === selectedProgram.id);
    };

    const filteredBeneficiaries = getProgramBeneficiaries().filter(beneficiary =>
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
                        Distribution Dashboard
                      </Title>
                      <View style={styles.locationContainer}>
                        <IconButton
                          icon="map-marker"
                          size={16}
                          iconColor={theme.colors.onSurfaceVariant}
                          style={styles.locationIcon}
                        />
                        <Paragraph style={[styles.locationText, { color: theme.colors.onSurfaceVariant }]}>
                          {user?.sector?.sector_name || 'All Sectors'}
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
                        label={getUserInitials()} 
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
                subtitle="Distribution Stats"
                description={`${stats.completedToday || 0} distributions completed today`}
                buttonText="View Details"
                onPress={() => Alert.alert('Details', 'Distribution details coming soon!')}
                icon="chart-bar"
              />

              {/* Quick Stats */}
              <QuickStats stats={{
                activePrograms: stats.activePrograms || 0,
                pendingEnrollments: stats.pendingEnrollments || 0,
                completedToday: stats.completedToday || 0,
                totalValue: stats.totalValue || 0
              }} />

              {/* Programs Section */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Active Programs</Text>
                  <TouchableOpacity>
                    <Text style={styles.seeAllText}>See All ({programs.length})</Text>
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
                    <Text style={styles.emptyStateSubtext}>
                      {searchQuery ? 'Try a different search term' : 'Programs will appear here when available'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Recent Beneficiaries */}
              <RecentActivity
                beneficiaries={beneficiaries.slice(0, 5)}
                onBeneficiaryPress={handleBeneficiaryPress}
                onSeeAllPress={() => Alert.alert('All Beneficiaries', `Total: ${beneficiaries.length} beneficiaries`)}
              />
            </>
          )}

          {/* Beneficiaries List View */}
          {currentView === 'beneficiaries' && (
            <View style={styles.beneficiariesContainer}>
              <TouchableOpacity
                onPress={() => {
                  setCurrentView('home');
                  setSelectedProgram(null);
                }}
                style={styles.backButton}
              >
                <IconButton icon="arrow-left" size={20} />
                <Text style={styles.backButtonText}>Back to Programs</Text>
              </TouchableOpacity>

              {selectedProgram && (
                <View style={styles.programInfo}>
                  <View style={styles.programInfoHeader}>
                    <Text style={styles.programInfoIcon}>{selectedProgram.icon}</Text>
                    <View style={styles.programInfoText}>
                      <Text style={styles.programTitle}>{selectedProgram.title}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <MaterialCommunityIcons name="map-marker" size={14} color="#64748b" />
                        <Text style={styles.programLocation}>{selectedProgram.barangay}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.programStats}>
                    <Chip icon="account-group" style={styles.statChip}>
                      {selectedProgram.totalBeneficiaries} Beneficiaries
                    </Chip>
                    <Chip icon="package-variant" style={styles.statChip}>
                      {selectedProgram.pending} Pending
                    </Chip>
                  </View>
                </View>
              )}

              <ScrollView style={styles.beneficiariesList}>
                {filteredBeneficiaries.length > 0 ? (
                  filteredBeneficiaries.map(beneficiary => (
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
                          <Text style={styles.beneficiaryRsbsa}>RSBSA: {beneficiary.rsbsaNumber}</Text>
                          <View style={styles.beneficiaryLocation}>
                            <MaterialCommunityIcons name="map-marker" size={14} color="#64748b" />
                            <Text style={styles.beneficiaryBarangay}>{beneficiary.barangay}</Text>
                          </View>
                        </View>
                        <View style={styles.beneficiaryStatus}>
                          <Badge
                            style={[
                              styles.statusBadge,
                              beneficiary.status === 'distributed' 
                                ? styles.distributedBadge 
                                : styles.pendingBadge
                            ]}
                          >
                            {beneficiary.status === 'distributed' ? 'Done' : 'Pending'}
                          </Badge>
                        </View>
                      </View>

                      <View style={styles.itemsContainer}>
                        <Text style={styles.itemsTitle}>Items ({beneficiary.items?.length || 0}):</Text>
                        {beneficiary.items?.map((item, i) => (
                          <View key={i} style={styles.itemRow}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            <Text style={styles.itemQuantity}>
                              {item.quantity} {item.unit}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No beneficiaries found</Text>
                    <Text style={styles.emptyStateSubtext}>
                      {searchQuery ? 'Try a different search term' : 'No beneficiaries in this program'}
                    </Text>
                  </View>
                )}
              </ScrollView>
            </View>
          )}

          {/* Distribution Details View */}
          {currentView === 'distribute' && selectedBeneficiary && (
            <View style={styles.distributionContainer}>
              <TouchableOpacity
                onPress={() => setCurrentView('beneficiaries')}
                style={styles.backButton}
              >
                <IconButton icon="arrow-left" size={20} />
                <Text style={styles.backButtonText}>Back to List</Text>
              </TouchableOpacity>

              <View style={styles.distributionCard}>
                <View style={styles.beneficiaryHeader}>
                  <View style={styles.beneficiaryAvatarLarge}>
                    <Text style={styles.beneficiaryAvatarLargeText}>
                      {selectedBeneficiary.avatar}
                    </Text>
                  </View>
                  <View style={styles.beneficiaryInfo}>
                    <Text style={styles.beneficiaryNameLarge}>{selectedBeneficiary.name}</Text>
                    <Text style={styles.beneficiaryRsbsaLarge}>
                      RSBSA: {selectedBeneficiary.rsbsaNumber}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <MaterialCommunityIcons name="map-marker" size={14} color="#64748b" />
                      <Text style={styles.beneficiaryLocation}>
                        {selectedBeneficiary.barangay}, {selectedBeneficiary.municipality}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.itemsSummary}>
                  <Text style={styles.itemsSummaryTitle}>Items to Distribute:</Text>
                  {selectedBeneficiary.items?.map((item, i) => (
                    <View key={i} style={styles.itemSummaryRow}>
                      <View style={styles.itemSummaryLeft}>
                        <Text style={styles.itemSummaryName}>{item.name}</Text>
                        <Text style={styles.itemSummaryQuantity}>
                          {item.quantity} {item.unit}
                        </Text>
                      </View>
                      <Text style={styles.itemSummaryValue}>
                        ₱{item.value?.toLocaleString() || '0'}
                      </Text>
                    </View>
                  ))}
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total Value:</Text>
                    <Text style={styles.totalValue}>
                      ₱{selectedBeneficiary.items?.reduce((sum, item) => sum + (item.value || 0), 0).toLocaleString()}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.startDistributionButton}
                  onPress={handleDistribute}
                >
                  <IconButton icon="camera" size={24} iconColor="#fff" />
                  <Text style={styles.startDistributionText}>Start Distribution</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Photo Capture View */}
          {currentView === 'capture' && selectedBeneficiary && (
            <View style={styles.captureContainer}>
              <TouchableOpacity
                onPress={() => setCurrentView('distribute')}
                style={styles.backButton}
              >
                <IconButton icon="arrow-left" size={20} />
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>Photo Progress</Text>
                  <Text style={styles.progressValue}>
                    {Object.keys(itemPhotos).length}/{selectedBeneficiary.items?.length || 0}
                  </Text>
                </View>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill,
                      { 
                        width: `${((Object.keys(itemPhotos).length / (selectedBeneficiary.items?.length || 1)) * 100)}%` 
                      }
                    ]}
                  />
                </View>
              </View>

              <ScrollView style={styles.itemsCaptureList}>
                {selectedBeneficiary.items?.map((item, index) => (
                  <View key={item.id} style={styles.itemCaptureCard}>
                    <View style={styles.itemCaptureHeader}>
                      <View style={styles.itemNumber}>
                        <Text style={styles.itemNumberText}>{index + 1}</Text>
                      </View>
                      <View style={styles.itemCaptureInfo}>
                        <Text style={styles.itemCaptureName}>{item.name}</Text>
                        <Text style={styles.itemCaptureQuantity}>
                          {item.quantity} {item.unit}
                        </Text>
                      </View>
                      {itemPhotos[item.id] && (
                        <IconButton icon="check-circle" size={24} iconColor="#10b981" />
                      )}
                    </View>

                    {!itemPhotos[item.id] ? (
                      <>
                        <View style={styles.photoPlaceholder}>
                          <IconButton icon="camera" size={48} iconColor="#9ca3af" />
                          <Text style={styles.photoPlaceholderText}>Tap to capture</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.captureButton}
                          onPress={() => handleItemPhotoCapture(item.id)}
                        >
                          <Text style={styles.captureButtonText}>📷 Capture Photo</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <View style={styles.photoCaptured}>
                        <IconButton icon="check-circle" size={48} iconColor="#10b981" />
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
                  <IconButton icon="draw" size={24} iconColor="#fff" />
                  <Text style={styles.signatureButtonText}>Get Signature</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Signature View */}
          {currentView === 'signature' && (
            <View style={styles.signatureContainer}>
              <TouchableOpacity
                onPress={() => setCurrentView('capture')}
                style={styles.backButton}
              >
                <IconButton icon="arrow-left" size={20} />
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              <View style={styles.signatureCard}>
                <Text style={styles.signatureTitle}>Beneficiary Signature</Text>
                
                {!signature ? (
                  <>
                    <View style={styles.signaturePlaceholder}>
                      <IconButton icon="draw" size={48} iconColor="#9ca3af" />
                      <Text style={styles.signaturePlaceholderText}>Signature Area</Text>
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
                        <Text style={styles.saveButtonText}>Save Signature</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.signatureCaptured}>
                      <IconButton icon="check-circle" size={48} iconColor="#10b981" />
                      <Text style={styles.signatureCapturedText}>Signature Captured!</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.completeButton}
                      onPress={confirmDistribution}
                      disabled={distributionLoading}
                    >
                      <Text style={styles.completeButtonText}>
                        {distributionLoading ? 'Processing...' : '✓ Complete Distribution'}
                      </Text>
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
                    setSelectedProgram(null);
                    setSelectedBeneficiary(null);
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