// src/dashboard/DashboardContainer.js - UPDATED WITH ADD BENEFICIARY
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, BackHandler } from 'react-native';
import { useTheme } from 'react-native-paper';

// Layout
import DashboardLayout from './layouts/DashboardLayout';

// Main Screens
import HomeScreen from './screens/home';
import ProgramsScreen from './screens/programs';
import BeneficiariesScreen from './screens/beneficiaries';
import BeneficiaryDetailsScreen from './screens/beneficiaries/BeneficiaryDetailsScreen';
import AddBeneficiaryScreen from './screens/beneficiaries/AddBeneficiaryScreen'; // ✅ NEW
import PendingScreen from './screens/pending';
import EnrollmentDetailsScreen from './screens/pending/EnrollmentDetailsScreen';
import DistributionScreen from './screens/distribution';

// Program Distribution Flow
import ProgramDetailsScreen from './screens/programs/ProgramDetailsScreen';
import DistributionListScreen from './screens/programs/DistributionListScreen';
import BeneficiaryDistributionScreen from './screens/programs/BeneficiaryDistributionScreen';
import DistributionCameraScreen from './screens/programs/DistributionCameraScreen';
import SubsidyItemTimelineScreen from './screens/programs/SubsidyItemTimelineScreen';

// Distribution History Screens
import DistributionHistoryScreen from './screens/programs/DistributionHistoryScreen';
import ProgramsHistoryListScreen from './screens/programs/ProgramsHistoryListScreen';

// Item Status Update Screens
import UnclaimedItemScreen from './screens/programs/UnclaimedItemScreen';
import DamagedItemScreen from './screens/programs/DamagedItemScreen';
import FailedDeliveryScreen from './screens/programs/FailedDeliveryScreen';
import RescheduleDistributionScreen from './screens/programs/RescheduleDistributionScreen';
import CancelItemScreen from './screens/programs/CancelItemScreen';
import ReturnToWarehouseScreen from './screens/programs/ReturnToWarehouseScreen';

// Analytics & History
import StatisticsScreen from './screens/statistics';
import HistoryScreen from './screens/history';

// Management
import LocationsScreen from './screens/locations';
import NotificationsScreen from './screens/notifications';

// User & Settings
import ProfileScreen from '../profile/screens/ProfileScreen';
import SettingsScreen from './screens/settings';
import HelpScreen from './screens/help';

/**
 * Main Dashboard Container - UPDATED WITH ADD BENEFICIARY
 */
const DashboardContainer = ({ user, onLogout }) => {
  const theme = useTheme();
  
  const [navigationStack, setNavigationStack] = useState([
    { route: 'home', params: {} }
  ]);

  const currentRoute = navigationStack[navigationStack.length - 1]?.route || 'home';
  const routeParams = navigationStack[navigationStack.length - 1]?.params || {};

  // ============================================
  // Android Back Button Handler
  // ============================================
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress', 
      handleBackPress
    );
    return () => backHandler.remove();
  }, [navigationStack]);

  const handleBackPress = () => {
    if (navigationStack.length > 1) {
      handleNavigateBack();
      return true;
    }
    return false;
  };

  // ============================================
  // Navigation Functions
  // ============================================
  
  const handleNavigate = (route, params = {}) => {
    if (route === currentRoute && Object.keys(params).length === 0) {
      return;
    }

    console.log('🔍 Navigating to:', route, 'with params:', params);

    if (route === 'home') {
      setNavigationStack([{ route: 'home', params: {} }]);
      return;
    }

    setNavigationStack(prev => [
      ...prev,
      { route, params: params || {} }
    ]);
  };

  const handleNavigateBack = () => {
    if (navigationStack.length > 1) {
      const newStack = [...navigationStack];
      const poppedRoute = newStack.pop();
      
      console.log('⬅️ Going back from:', poppedRoute.route);
      console.log('🔍 Returning to:', newStack[newStack.length - 1].route);
      console.log('✅ Preserved params:', newStack[newStack.length - 1].params);
      
      setNavigationStack(newStack);
    }
  };

  const handleNavigateHome = () => {
    console.log('🏠 Navigating to home');
    setNavigationStack([{ route: 'home', params: {} }]);
  };

  // ============================================
  // Screen Title Configuration
  // ============================================
  const getScreenTitle = () => {
    const titles = {
      // Main Screens
      home: 'Dashboard',
      programs: 'Distribution Programs',
      'programs-history-list': 'Programs History',
      'program-details': routeParams.programName || 'Program Details',
      'distribution-history': 'Distribution History',
      'distribution-list': 'Select Beneficiary',
      'beneficiary-distribution': 'Distribution Items',
      'distribution-camera': 'Confirm Distribution',
      'item-timeline': 'Item Timeline',
      
      // Item Status Screens
      'unclaimed-item': 'Mark as Unclaimed',
      'damaged-item': 'Report Damaged Item',
      'failed-delivery': 'Failed Delivery',
      'reschedule-distribution': 'Reschedule Distribution',
      'cancel-item': 'Cancel Distribution',
      'return-to-warehouse': 'Return to Warehouse',
      
      beneficiaries: 'My Beneficiaries',
      'beneficiary-details': routeParams.beneficiaryName || 'Beneficiary Details',
      'add-beneficiary': 'Add Beneficiaries', // ✅ NEW
      pending: 'Enrollment List',
      'enrollment-details': 'Enrollment Details',
      distribution: 'Distribution Management',
      
      // Analytics & History
      statistics: 'Statistics & Reports',
      history: 'Distribution History',
      
      // Management
      locations: 'Locations & Barangays',
      notifications: 'Notifications',
      
      // User & Settings
      profile: 'My Profile',
      settings: 'Settings',
      help: 'Help & Support',
    };
    
    return titles[currentRoute] || 'Dashboard';
  };

  // ============================================
  // Screen Rendering
  // ============================================
  const renderScreen = () => {
    const screenProps = {
      user,
      onNavigate: handleNavigate,
      onNavigateBack: handleNavigateBack,
      canGoBack: navigationStack.length > 1
    };

    console.log('🎨 Rendering:', currentRoute, 'with params:', routeParams);

    switch (currentRoute) {
      // ============ Main Screens ============
      case 'home':
        return <HomeScreen {...screenProps} />;
      
      case 'programs':
        return <ProgramsScreen {...screenProps} />;

      // ============ Program Distribution Flow ============
      
      // Programs History List (shows all completed programs)
      case 'programs-history-list':
        return (
          <ProgramsHistoryListScreen
            {...screenProps}
          />
        );

      case 'program-details':
        return (
          <ProgramDetailsScreen 
            {...screenProps}
            program={routeParams.program}
            programId={routeParams.programId}
          />
        );

      // Distribution History Screen
      case 'distribution-history':
        return (
          <DistributionHistoryScreen
            {...screenProps}
            programId={routeParams.programId}
            programName={routeParams.programName}
          />
        );

      case 'distribution-list':
        return (
          <DistributionListScreen
            {...screenProps}
            programId={routeParams.programId}
            program={routeParams.program}
          />
        );

      case 'beneficiary-distribution':
        return (
          <BeneficiaryDistributionScreen
            {...screenProps}
            programId={routeParams.programId}
            beneficiary={routeParams.beneficiary}
            program={routeParams.program}
          />
        );

      case 'distribution-camera':
        return (
          <DistributionCameraScreen
            {...screenProps}
            programId={routeParams.programId}
            beneficiary={routeParams.beneficiary}
            item={routeParams.item}
            program={routeParams.program}
          />
        );

      case 'item-timeline':
        return (
          <SubsidyItemTimelineScreen
            {...screenProps}
            item={routeParams.item}
            timeline={routeParams.timeline}
            programId={routeParams.programId}
            beneficiary={routeParams.beneficiary}
          />
        );

      // ============ Item Status Update Screens ============
      case 'unclaimed-item':
        return (
          <UnclaimedItemScreen
            {...screenProps}
            item={routeParams.item}
            beneficiary={routeParams.beneficiary}
            programId={routeParams.programId}
          />
        );

      case 'damaged-item':
        return (
          <DamagedItemScreen
            {...screenProps}
            item={routeParams.item}
            beneficiary={routeParams.beneficiary}
            programId={routeParams.programId}
          />
        );

      case 'failed-delivery':
        return (
          <FailedDeliveryScreen
            {...screenProps}
            item={routeParams.item}
            beneficiary={routeParams.beneficiary}
            programId={routeParams.programId}
          />
        );

      case 'reschedule-distribution':
        return (
          <RescheduleDistributionScreen
            {...screenProps}
            item={routeParams.item}
            beneficiary={routeParams.beneficiary}
            programId={routeParams.programId}
          />
        );

      case 'cancel-item':
        return (
          <CancelItemScreen
            {...screenProps}
            item={routeParams.item}
            beneficiary={routeParams.beneficiary}
            programId={routeParams.programId}
          />
        );

      case 'return-to-warehouse':
        return (
          <ReturnToWarehouseScreen
            {...screenProps}
            item={routeParams.item}
            beneficiary={routeParams.beneficiary}
            programId={routeParams.programId}
            onSuccess={async (result) => {
              console.log('✅ Warehouse return recorded:', result);
              // ✅ Trigger refresh by navigating back and then re-navigating to refresh data
              // The BeneficiaryDistributionScreen will auto-refresh on mount
              handleNavigateBack();
            }}
          />
        );
      
      // ============ Beneficiaries ============
      case 'beneficiaries':
        return <BeneficiariesScreen {...screenProps} />;
      
      case 'beneficiary-details':
        return (
          <BeneficiaryDetailsScreen 
            {...screenProps}
            beneficiaryId={routeParams.beneficiaryId}
          />
        );
      
      // ✅ NEW: Add Beneficiary Screen
      case 'add-beneficiary':
        return <AddBeneficiaryScreen {...screenProps} />;
      
      // ============ Pending/Enrollment Screens ============
      case 'pending':
        return <PendingScreen {...screenProps} />;
      
      case 'enrollment-details':
        return (
          <EnrollmentDetailsScreen
            {...screenProps}
            route={{ params: { enrollmentId: routeParams.enrollmentId } }}
          />
        );
      
      // ============ Other Main Screens ============
      case 'distribution':
        return <DistributionScreen {...screenProps} />;
      
      // ============ Analytics & History ============
      case 'statistics':
        return <StatisticsScreen {...screenProps} />;
      
      case 'history':
        return <ProgramsHistoryListScreen {...screenProps} />;
      
      // ============ Management ============
      case 'locations':
        return <LocationsScreen {...screenProps} />;
      
      case 'notifications':
        return <NotificationsScreen {...screenProps} isFocused={currentRoute === 'notifications'} />;
      
      // ============ User & Settings ============
      case 'profile':
        return (
          <ProfileScreen 
            {...screenProps} 
            onLogout={onLogout} 
          />
        );
      
      case 'settings':
        return <SettingsScreen {...screenProps} />;
      
      case 'help':
        return <HelpScreen {...screenProps} />;
      
      // ============ Default ============
      default:
        console.warn(`Unknown route: ${currentRoute}. Redirecting to home.`);
        setNavigationStack([{ route: 'home', params: {} }]);
        return <HomeScreen {...screenProps} />;
    }
  };

  // ============================================
  // Main Render
  // ============================================
  return (
    <DashboardLayout
      user={user}
      onLogout={onLogout}
      onNavigate={handleNavigate}
      title={getScreenTitle()}
      currentRoute={currentRoute}
    >
      {renderScreen()}
    </DashboardLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default DashboardContainer;