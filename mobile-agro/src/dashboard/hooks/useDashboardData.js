// ================================================================
// useDashboardData.js - Fetch coordinator's programs and beneficiaries
// ================================================================

import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useDashboardData = () => {
  const [programs, setPrograms] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // Transform program data for UI consumption
  const transformProgram = useCallback((program) => {
    const getIcon = (title) => {
      const text = title.toLowerCase();
      if (text.includes('rice') || text.includes('seed')) return '🌾';
      if (text.includes('livestock') || text.includes('vaccination')) return '🐄';
      if (text.includes('equipment') || text.includes('machinery')) return '🚜';
      if (text.includes('fertilizer')) return '🌱';
      return '📦';
    };

    return {
      id: program.id,
      title: program.title,
      description: program.description,
      startDate: program.start_date,
      endDate: program.end_date,
      status: program.status,
      approvalStatus: program.approval_status,
      barangay: program.barangay || 'Multiple',
      totalBeneficiaries: program.total_beneficiaries || 0,
      totalItems: program.total_items || 0,
      distributed: program.distributed_items || 0,
      pending: program.pending_items || 0,
      progressPercentage: program.progress_percentage || 0,
      icon: getIcon(program.title),
      createdBy: program.created_by || 'Unknown'
    };
  }, []);

  // Transform beneficiary data for UI consumption
  const transformBeneficiary = useCallback((beneficiary) => {
    const name = beneficiary.name || 'Unknown';
    const avatar = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    
    const items = beneficiary.items?.map(item => ({
      id: item.id,
      name: item.item_name,
      quantity: item.quantity,
      unit: item.unit,
      value: item.total_value || 0,
      status: item.status,
      distributedAt: item.distributed_at
    })) || [];
    
    const allDistributed = items.length > 0 && items.every(item => item.status === 'distributed');
    const status = allDistributed ? 'distributed' : 'pending';
    
    return {
      id: beneficiary.id,
      beneficiaryId: beneficiary.beneficiary_id,
      programId: beneficiary.program_id,
      name,
      rsbsaNumber: beneficiary.rsbsa_number || 'N/A',
      barangay: beneficiary.barangay || 'Unknown',
      municipality: beneficiary.municipality || 'Unknown',
      contactNumber: beneficiary.contact_number || 'N/A',
      items,
      totalItems: beneficiary.total_items || items.length,
      distributedItems: beneficiary.distributed_items || items.filter(i => i.status === 'distributed').length,
      pendingItems: beneficiary.pending_items || items.filter(i => i.status === 'pending').length,
      status,
      avatar
    };
  }, []);

  // Fetch programs from coordinator endpoint
  const fetchPrograms = useCallback(async () => {
    try {
      setError(null);
      
      // Use coordinator-specific endpoint
      const response = await axiosInstance.get('/api/mobile/coordinator/programs');
      
      if (!response.data || !response.data.success) {
        throw new Error(response.data?.message || 'Failed to fetch programs');
      }

      const programsData = response.data.data || [];
      
      // Transform programs
      const transformedPrograms = programsData.map(transformProgram);
      setPrograms(transformedPrograms);
      
      // Extract all beneficiaries from all programs
      const allBeneficiaries = [];
      programsData.forEach(program => {
        program.beneficiaries?.forEach(b => {
          allBeneficiaries.push({
            ...b,
            program_id: program.id // Add program reference
          });
        });
      });
      
      // Transform beneficiaries
      const transformedBeneficiaries = allBeneficiaries.map(transformBeneficiary);
      setBeneficiaries(transformedBeneficiaries);
      
      // Reset retry count on success
      setRetryCount(0);
      
    } catch (error) {
      console.error('Error fetching programs:', error);
      
      let errorMessage = 'Failed to fetch programs';
      
      if (error.response) {
        // Server responded with error
        errorMessage = error.response.data?.message || 
                      error.response.data?.error || 
                      `Server error: ${error.response.status}`;
      } else if (error.request) {
        // Request made but no response
        errorMessage = 'No response from server. Check your connection.';
      } else {
        // Something else happened
        errorMessage = error.message || 'An unexpected error occurred';
      }
      
      setError(errorMessage);
      
      // Keep existing data on error (don't clear)
      // This provides better UX - user can still see cached data
    }
  }, [transformProgram, transformBeneficiary]);

  // Main fetch function
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    
    try {
      await fetchPrograms();
    } catch (error) {
      console.error('Error in fetchAllData:', error);
      setError('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  }, [fetchPrograms]);

  // Manual refresh function
  const refreshData = useCallback(async () => {
    setRetryCount(prev => prev + 1);
    await fetchAllData();
  }, [fetchAllData]);

  // Retry with exponential backoff
  const retryWithBackoff = useCallback(async () => {
    const delay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Max 10 seconds
    
    console.log(`Retrying in ${delay}ms (attempt ${retryCount + 1})`);
    
    setTimeout(() => {
      refreshData();
    }, delay);
  }, [retryCount, refreshData]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Initial load
  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Auto-retry on error (max 3 attempts)
  useEffect(() => {
    if (error && retryCount < 3 && programs.length === 0) {
      retryWithBackoff();
    }
  }, [error, retryCount, programs.length, retryWithBackoff]);

  return {
    programs,
    beneficiaries,
    loading,
    error,
    retryCount,
    refreshData,
    clearError,
    hasData: programs.length > 0 || beneficiaries.length > 0
  };
};

export default useDashboardData;