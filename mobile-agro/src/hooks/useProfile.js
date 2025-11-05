/**
 * Modern Profile Hook
 * Custom hook for profile management with caching, error handling, and optimistic updates
 */

import { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import ApiService from '../services/ApiService';

export const useProfile = () => {
  const { 
    profile, 
    stats, 
    loading, 
    error, 
    setProfile, 
    setStats, 
    setLoading, 
    setError, 
    clearError,
    addNotification 
  } = useApp();

  const [refreshing, setRefreshing] = useState(false);

  /**
   * Fetch profile data with modern error handling
   */
  const fetchProfile = useCallback(async (forceRefresh = false) => {
    if (loading.profile && !forceRefresh) return;

    try {
      setLoading('profile', true);
      clearError();

      const response = await ApiService.get('/user/profile');
      
      if (response.success) {
        setProfile(response.data);
        addNotification({
          type: 'success',
          message: 'Profile loaded successfully'
        });
      } else {
        throw new Error(response.message || 'Failed to fetch profile');
      }
    } catch (error) {
      const errorMessage = error.message || 'Failed to fetch profile';
      setError(errorMessage);
      addNotification({
        type: 'error',
        message: errorMessage
      });
    } finally {
      setLoading('profile', false);
    }
  }, [loading.profile, setProfile, setLoading, setError, clearError, addNotification]);

  /**
   * Fetch user statistics
   */
  const fetchStats = useCallback(async (forceRefresh = false) => {
    if (loading.stats && !forceRefresh) return;

    try {
      setLoading('stats', true);
      clearError();

      const response = await ApiService.get('/user/stats');
      
      if (response.success) {
        setStats(response.data);
      } else {
        throw new Error(response.message || 'Failed to fetch statistics');
      }
    } catch (error) {
      const errorMessage = error.message || 'Failed to fetch statistics';
      setError(errorMessage);
      addNotification({
        type: 'error',
        message: errorMessage
      });
    } finally {
      setLoading('stats', false);
    }
  }, [loading.stats, setStats, setLoading, setError, clearError, addNotification]);

  /**
   * Update profile with optimistic updates
   */
  const updateProfile = useCallback(async (updates) => {
    if (!profile) return { success: false, error: 'No profile to update' };

    // Optimistic update
    const previousProfile = { ...profile };
    setProfile({ ...profile, ...updates });

    try {
      setLoading('profile', true);
      clearError();

      const response = await ApiService.put('/user/profile', updates);
      
      if (response.success) {
        setProfile(response.data);
        addNotification({
          type: 'success',
          message: 'Profile updated successfully'
        });
        return { success: true, data: response.data };
      } else {
        throw new Error(response.message || 'Failed to update profile');
      }
    } catch (error) {
      // Revert optimistic update
      setProfile(previousProfile);
      const errorMessage = error.message || 'Failed to update profile';
      setError(errorMessage);
      addNotification({
        type: 'error',
        message: errorMessage
      });
      return { success: false, error: errorMessage };
    } finally {
      setLoading('profile', false);
    }
  }, [profile, setProfile, setLoading, setError, clearError, addNotification]);

  /**
   * Refresh all profile data
   */
  const refreshProfile = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchProfile(true),
        fetchStats(true)
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [fetchProfile, fetchStats]);

  /**
   * Load initial data
   */
  useEffect(() => {
    if (!profile) {
      fetchProfile();
    }
    if (!stats) {
      fetchStats();
    }
  }, [profile, stats, fetchProfile, fetchStats]);

  /**
   * Get formatted profile data
   */
  const getFormattedProfile = useCallback(() => {
    if (!profile) return null;

    return {
      id: profile.id,
      name: profile.coordinatorDetail?.full_name || 
            `${profile.fname || ''} ${profile.mname || ''} ${profile.lname || ''}`.trim() || 'Unknown User',
      firstName: profile.fname || '',
      lastName: profile.lname || '',
      email: profile.email || '',
      username: profile.username || '',
      role: profile.role || 'user',
      status: profile.status || 'active',
      forcePasswordReset: profile.force_password_reset || false,
      location: profile.beneficiaryDetail?.barangay 
        ? `${profile.beneficiaryDetail.barangay}, ${profile.beneficiaryDetail.municipality || ''}`
        : profile.coordinatorDetail?.sector?.sector_name || 
          (profile.role === 'coordinator' ? 'Sector not assigned' : 'Location not set'),
      phone: profile.beneficiaryDetail?.contact_number || '',
      avatar: profile.avatar || null,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
      // Role-specific data
      sector: profile.coordinatorDetail?.sector,
      beneficiaryDetail: profile.beneficiaryDetail,
      coordinatorDetail: profile.coordinatorDetail,
      adminDetail: profile.adminDetail
    };
  }, [profile]);

  /**
   * Get formatted statistics
   */
  const getFormattedStats = useCallback(() => {
    if (!stats) return null;

    return {
      totalPrograms: stats.total_programs || 0,
      totalBeneficiaries: stats.total_beneficiaries || 0,
      totalDistributions: stats.total_distributions || 0
    };
  }, [stats]);

  return {
    // Data
    profile: getFormattedProfile(),
    stats: getFormattedStats(),
    
    // Loading states
    loading: loading.profile || loading.stats,
    refreshing,
    
    // Error state
    error,
    
    // Actions
    fetchProfile,
    fetchStats,
    updateProfile,
    refreshProfile,
    clearError
  };
};

export default useProfile;
