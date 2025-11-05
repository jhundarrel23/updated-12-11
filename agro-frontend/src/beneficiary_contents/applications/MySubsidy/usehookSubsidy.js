import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';

const useSubsidy = () => {
  const [subsidyPrograms, setSubsidyPrograms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notRegistered, setNotRegistered] = useState(false);

  const fetchSubsidyPrograms = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      setError('');
      setNotRegistered(false);

      console.log('🔄 Fetching subsidy programs...');
      const response = await axiosInstance.get('/api/subsidy-programs/my-programs');
      
      console.log('✅ API Response:', response);
      console.log('📦 Response Data:', response.data);
      
      // Handle successful response
      const programs = response.data.programs?.data || response.data.programs || [];
      
      console.log('📋 Extracted Programs:', programs);
      console.log('📊 Total Programs:', programs.length);
      
      // Log each program's structure
      if (programs.length > 0) {
        console.log('🔍 First Program Structure:', programs[0]);
        console.log('🏘️ First Program Barangay:', programs[0]?.barangay);
        
        // Log all barangays
        const barangays = programs.map(p => p.barangay).filter(Boolean);
        console.log('📍 All Barangays:', barangays);
      }
      
      setSubsidyPrograms(programs);
      
    } catch (err) {
      console.error('❌ Error fetching subsidy programs:', err);
      console.error('❌ Error Response:', err.response);
      console.error('❌ Error Data:', err.response?.data);
      
      // Check if it's a 404 error with beneficiary not registered message
      if (err.response?.status === 404 && 
          err.response?.data?.message === 'You are not registered as a beneficiary.') {
        console.warn('⚠️ User not registered as beneficiary');
        setNotRegistered(true);
        setSubsidyPrograms(err.response.data.programs || []);
        setError('');
      } else {
        // Handle other errors
        const message = err.response?.data?.message || err.message || 'Failed to fetch subsidy programs';
        console.error('❌ Error Message:', message);
        setError(message);
        setSubsidyPrograms([]);
        setNotRegistered(false);
      }
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    console.log('🔃 Refreshing subsidy programs...');
    setRefreshing(true);
    await fetchSubsidyPrograms(false);
    setRefreshing(false);
  }, [fetchSubsidyPrograms]);

  const fetchProgramDetails = useCallback(async (programId) => {
    try {
      console.log(`🔍 Fetching program details for ID: ${programId}`);
      const response = await axiosInstance.get(`/api/subsidy-programs/my-programs/${programId}`);
      
      console.log('✅ Program Details Response:', response.data);
      console.log('🏘️ Program Barangay:', response.data?.program?.barangay);
      
      return response.data;
    } catch (err) {
      console.error('❌ Error fetching program details:', err);
      
      if (err.response?.status === 404 && 
          err.response?.data?.message === 'You are not registered as a beneficiary.') {
        throw new Error('You are not registered as a beneficiary.');
      }
      throw new Error(err.response?.data?.message || err.message || 'Failed to fetch program details');
    }
  }, []);

  useEffect(() => {
    console.log('🎯 useSubsidy Hook Mounted - Initial Fetch');
    fetchSubsidyPrograms();
  }, [fetchSubsidyPrograms]);

  // Log state changes
  useEffect(() => {
    console.log('📊 Subsidy Programs State Updated:', {
      totalPrograms: subsidyPrograms.length,
      programs: subsidyPrograms,
      loading,
      error,
      notRegistered
    });
  }, [subsidyPrograms, loading, error, notRegistered]);

  const totalPrograms = subsidyPrograms.length;
  const hasPrograms = totalPrograms > 0;

  return {
    subsidyPrograms,
    totalPrograms,
    hasPrograms,
    loading,
    refreshing,
    error,
    notRegistered,
    fetchSubsidyPrograms,
    refresh: refresh,
    refetch: fetchSubsidyPrograms, // Alias for refetch
    fetchProgramDetails,
    clearError: () => {
      console.log('🧹 Clearing errors');
      setError('');
      setNotRegistered(false);
    }
  };
};

export default useSubsidy;