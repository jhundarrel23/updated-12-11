// useProfileData.js
import { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useProfileData = () => {
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch user profile data
      const profileResponse = await axiosInstance.get('/api/user/profile');
      const profile = profileResponse.data.data; // The actual profile data is nested under 'data'
      
      // Debug: Log the profile data to see what we're getting
      console.log('Profile data received:', profile);

      // Fetch user statistics for all user types
      let stats = {
        totalPrograms: 0,
        totalBeneficiaries: 0,
        totalDistributions: 0
      };

      try {
        const statsResponse = await axiosInstance.get('/api/user/stats');
        const statsData = statsResponse.data.data; // The stats are nested under 'data'
        
        stats = {
          totalPrograms: statsData.total_programs || 0,
          totalBeneficiaries: statsData.total_beneficiaries || 0,
          totalDistributions: statsData.total_distributions || 0
        };
      } catch (statsError) {
        console.warn('Could not fetch user stats:', statsError);
        // Keep default stats (all 0) if fetch fails
      }

      // Transform profile data
      const transformedProfile = {
        id: profile.id,
        name: profile.coordinator_detail?.full_name || profile.full_name ||
              `${profile.fname || ''} ${profile.mname || ''} ${profile.lname || ''}`.trim() || 'Unknown User',
        firstName: profile.fname || '',
        lastName: profile.lname || '',
        email: profile.email || '',
        username: profile.username || '',
        role: profile.role || 'user',
        status: profile.status || 'active',
        forcePasswordReset: profile.force_password_reset || false,
        location: profile.beneficiary_detail?.barangay 
          ? `${profile.beneficiary_detail.barangay}, ${profile.beneficiary_detail.municipality || ''}`
          : profile.coordinator_detail?.sector?.sector_name || 
            (profile.role === 'coordinator' ? 'Sector not assigned' : 'Location not set'),
        phone: profile.beneficiary_detail?.contact_number || '',
        bio: profile.bio || '',
        avatar: profile.avatar || null,
        createdAt: profile.created_at,
        updatedAt: profile.updated_at,
        // Role-specific data
        sector: profile.coordinator_detail?.sector,
        beneficiaryDetail: profile.beneficiary_detail,
        coordinatorDetail: profile.coordinator_detail,
        adminDetail: profile.admin_detail,
        ...stats
      };

      setProfileData(transformedProfile);
    } catch (error) {
      console.error('Error fetching profile data:', error);
      setError(error.response?.data?.message || error.message || 'Failed to fetch profile data');
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    await fetchProfileData();
  };

  const updateProfile = async (updatedData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.put('/api/user/profile', updatedData);
      
      // Update local state with new data
      setProfileData(prev => ({
        ...prev,
        ...updatedData
      }));

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Error updating profile:', error);
      setError(error.response?.data?.message || error.message || 'Failed to update profile');
      
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update profile'
      };
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  return {
    profileData,
    loading,
    error,
    refreshProfile,
    updateProfile,
    refetch: fetchProfileData
  };
};

export default useProfileData;