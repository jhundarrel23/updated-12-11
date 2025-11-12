// src/dashboard/screens/beneficiaries/hooks/useBeneficiariesData.js
import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Custom hook for managing beneficiaries list data
 * Fetches from Laravel API: /api/rsbsa/coordinator-beneficiaries/my-beneficiaries
 * 
 * @returns {Object} Beneficiaries state and methods
 * @property {Array} beneficiaries - List of beneficiaries
 * @property {Object} statistics - Sector statistics
 * @property {Object} coordinatorInfo - Coordinator information
 * @property {boolean} loading - Initial loading state
 * @property {boolean} refreshing - Pull-to-refresh state
 * @property {string|null} error - Error message if any
 * @property {Function} handleRefresh - Refresh data function
 * @property {Function} refetch - Manual refetch function
 */
export const useBeneficiaries = () => {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [coordinatorInfo, setCoordinatorInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchBeneficiaries = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching beneficiaries list...');
      
      // ✅ Correct endpoint from Laravel routes
      const response = await axiosInstance.get('/api/rsbsa/coordinator-beneficiaries/my-beneficiaries');
      
      console.log('✅ Beneficiaries fetched:', response.data);
      
      if (response.data.success) {
        // Transform Laravel data to match mobile app structure
        const transformedData = response.data.data.map(beneficiary => ({
          id: beneficiary.id,
          beneficiary_id: beneficiary.beneficiary_id,
          assignment_id: beneficiary.assignment_id,
          name: beneficiary.name,
          rsbsa_number: beneficiary.rsbsaNumber || beneficiary.systemGeneratedRsbaNumber || 'N/A',
          barangay: beneficiary.streetPurokBarangay || 'N/A',
          municipality: beneficiary.municipality || 'Opol',
          contact_number: beneficiary.contactNo || 'N/A',
          total_items: beneficiary.commodities?.length || 0,
          distributed_items: 0, // This might need to come from another endpoint
          pending_items: beneficiary.commodities?.length || 0,
          // Additional data from Laravel
          sex: beneficiary.sex,
          province: beneficiary.province,
          region: beneficiary.region,
          commodities: beneficiary.commodities,
          farm_area: beneficiary.farmArea,
          farm_types: beneficiary.farmTypes,
          status: beneficiary.status,
          user_status: beneficiary.user_status,
          is_inactive: beneficiary.is_inactive,
          created_at: beneficiary.createdAt,
          updated_at: beneficiary.updatedAt,
        }));

        setBeneficiaries(transformedData);
        setStatistics(response.data.statistics || null);
        setCoordinatorInfo(response.data.coordinator_info || null);
      }
    } catch (err) {
      console.error('❌ Error fetching beneficiaries:', err);
      setError(err.response?.data?.message || 'Failed to load beneficiaries');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchBeneficiaries();
  }, [fetchBeneficiaries]);

  useEffect(() => {
    fetchBeneficiaries();
  }, [fetchBeneficiaries]);

  return {
    beneficiaries,
    statistics,
    coordinatorInfo,
    loading,
    refreshing,
    error,
    handleRefresh,
    refetch: fetchBeneficiaries
  };
};

/**
 * Custom hook for fetching single beneficiary details
 * Fetches from Laravel API: /api/rsbsa/coordinator-beneficiaries/{id}
 * 
 * @param {number|string} beneficiaryId - The beneficiary ID to fetch
 * @returns {Object} Beneficiary details state
 * @property {Object|null} beneficiary - Beneficiary details
 * @property {boolean} loading - Loading state
 * @property {string|null} error - Error message if any
 * @property {Function} refetch - Manual refetch function
 */
export const useBeneficiaryDetails = (beneficiaryId) => {
  const [beneficiary, setBeneficiary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBeneficiaryDetails = useCallback(async () => {
    if (!beneficiaryId) {
      setError('No beneficiary ID provided');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching beneficiary details for ID:', beneficiaryId);
      
      // Fetch from Laravel API - same endpoint as web
      const response = await axiosInstance.get(
        `/api/rsbsa/coordinator-beneficiaries/${beneficiaryId}`
      );

      console.log('✅ Beneficiary details fetched:', response.data);

      if (response.data.success) {
        setBeneficiary(response.data.data);
      } else {
        setError(response.data.message || 'Failed to load beneficiary details');
      }
    } catch (err) {
      console.error('❌ Error fetching beneficiary details:', err);
      
      if (err.response?.status === 404) {
        setError('Beneficiary not found or not assigned to you');
      } else if (err.response?.status === 403) {
        setError('Access denied. You do not have permission to view this beneficiary.');
      } else {
        setError(err.response?.data?.message || 'Failed to load beneficiary details');
      }
    } finally {
      setLoading(false);
    }
  }, [beneficiaryId]);

  useEffect(() => {
    fetchBeneficiaryDetails();
  }, [fetchBeneficiaryDetails]);

  return {
    beneficiary,
    loading,
    error,
    refetch: fetchBeneficiaryDetails
  };
};

/**
 * Custom hook for removing a beneficiary
 * Calls Laravel API: DELETE /api/rsbsa/coordinator-beneficiaries/{id}
 * 
 * @returns {Object} Remove beneficiary state and method
 * @property {boolean} removing - Removing state
 * @property {string|null} removeError - Error message if any
 * @property {Function} removeBeneficiary - Function to remove a beneficiary
 */
export const useRemoveBeneficiary = () => {
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState(null);

  const removeBeneficiary = useCallback(async (beneficiaryId) => {
    if (!beneficiaryId) {
      return {
        success: false,
        message: 'No beneficiary ID provided'
      };
    }

    try {
      setRemoving(true);
      setRemoveError(null);
      
      console.log('🗑️ Removing beneficiary:', beneficiaryId);
      
      const response = await axiosInstance.delete(
        `/api/rsbsa/coordinator-beneficiaries/${beneficiaryId}`
      );
      
      console.log('✅ Beneficiary removed:', response.data);
      
      if (response.data?.success) {
        return {
          success: true,
          message: response.data.message || 'Beneficiary removed successfully'
        };
      } else {
        const errorMsg = response.data?.message || 'Failed to remove beneficiary';
        setRemoveError(errorMsg);
        return {
          success: false,
          message: errorMsg
        };
      }
    } catch (err) {
      console.error('❌ Error removing beneficiary:', err);
      const errorMsg = err.response?.data?.message || 'Failed to remove beneficiary';
      setRemoveError(errorMsg);
      return {
        success: false,
        message: errorMsg
      };
    } finally {
      setRemoving(false);
    }
  }, []);

  return {
    removing,
    removeError,
    removeBeneficiary
  };
};