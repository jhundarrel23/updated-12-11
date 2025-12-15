// src/dashboard/screens/beneficiaries/hooks/useAddBeneficiary.js
import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Custom hook for managing available beneficiaries (enrollment list)
 * Fetches from: /api/rsbsa/coordinator-beneficiaries/enrollments
 * 
 * @returns {Object} Available beneficiaries state and methods
 */
export const useAvailableBeneficiaries = () => {
  const [availableBeneficiaries, setAvailableBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchAvailableBeneficiaries = useCallback(async (search = '') => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching available beneficiaries...', search ? `(Search: ${search})` : '');
      
      const params = {};
      if (search) {
        params.search = search;
      }

      const response = await axiosInstance.get('/api/rsbsa/coordinator-beneficiaries/enrollments', {
        params
      });
      
      console.log('✅ Available beneficiaries fetched:', response.data);
      
      if (response.data.success) {
        // Transform data to match mobile app structure
        const transformedData = response.data.data.map(item => ({
          enrollment_id: item.enrollment_id,
          reference_code: item.reference_code,
          rsbsa_number: item.rsbsa_number,
          rsbsa_status: item.rsbsa_status,
          name: item.name,
          address: item.address,
          contact_number: item.contact_number,
          commodities: item.commodities || [],
          enrollment_year: item.enrollment_year,
          enrollment_type: item.enrollment_type,
          application_status: item.application_status,
          user_status: item.user_status,
          is_inactive: item.is_inactive,
          // Display fields
          displayRsbsa: item.rsbsa_number !== 'N/A' ? item.rsbsa_number : item.reference_code,
          displayAddress: item.address || 'No address',
          displayContact: item.contact_number || 'No contact',
          totalCommodities: item.commodities?.length || 0,
          // Checkbox state
          selected: false,
        }));

        setAvailableBeneficiaries(transformedData);
      }
    } catch (err) {
      console.error('❌ Error fetching available beneficiaries:', err);
      setError(err.response?.data?.message || 'Failed to load available beneficiaries');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAvailableBeneficiaries(searchQuery);
  }, [fetchAvailableBeneficiaries, searchQuery]);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    fetchAvailableBeneficiaries(query);
  }, [fetchAvailableBeneficiaries]);

  useEffect(() => {
    fetchAvailableBeneficiaries();
  }, [fetchAvailableBeneficiaries]);

  return {
    availableBeneficiaries,
    setAvailableBeneficiaries, // For checkbox toggling
    loading,
    refreshing,
    error,
    handleRefresh,
    handleSearch,
    refetch: fetchAvailableBeneficiaries
  };
};

/**
 * Custom hook for assigning beneficiaries to coordinator
 * Calls: POST /api/rsbsa/coordinator-beneficiaries/assign
 * 
 * @returns {Object} Assign beneficiaries state and method
 */
export const useAssignBeneficiaries = () => {
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState(null);

  const assignBeneficiaries = useCallback(async (enrollmentIds) => {
    if (!enrollmentIds || enrollmentIds.length === 0) {
      return {
        success: false,
        message: 'Please select at least one beneficiary to assign'
      };
    }

    try {
      setAssigning(true);
      setAssignError(null);
      
      console.log('📝 Assigning beneficiaries:', enrollmentIds);
      
      const response = await axiosInstance.post('/api/rsbsa/coordinator-beneficiaries/assign', {
        enrollment_ids: enrollmentIds
      });
      
      console.log('✅ Assignment response:', response.data);
      
      if (response.data?.success) {
        return {
          success: true,
          message: response.data.message || 'Beneficiaries assigned successfully',
          data: response.data.data
        };
      } else {
        const errorMsg = response.data?.message || 'Failed to assign beneficiaries';
        setAssignError(errorMsg);
        return {
          success: false,
          message: errorMsg,
          data: response.data.data
        };
      }
    } catch (err) {
      console.error('❌ Error assigning beneficiaries:', err);
      const errorMsg = err.response?.data?.message || 'Failed to assign beneficiaries';
      setAssignError(errorMsg);
      return {
        success: false,
        message: errorMsg
      };
    } finally {
      setAssigning(false);
    }
  }, []);

  return {
    assigning,
    assignError,
    assignBeneficiaries
  };
};

/**
 * Combined hook for Add Beneficiary screen
 * Combines available beneficiaries and assignment functionality
 * 
 * @returns {Object} Combined state and methods
 */
export const useAddBeneficiary = () => {
  const availableHook = useAvailableBeneficiaries();
  const assignHook = useAssignBeneficiaries();
  
  const [selectedCount, setSelectedCount] = useState(0);

  // Toggle single beneficiary selection
  const toggleBeneficiary = useCallback((enrollmentId) => {
    availableHook.setAvailableBeneficiaries(prev => {
      const updated = prev.map(item => 
        item.enrollment_id === enrollmentId 
          ? { ...item, selected: !item.selected }
          : item
      );
      
      // Update selected count
      const count = updated.filter(item => item.selected).length;
      setSelectedCount(count);
      
      return updated;
    });
  }, [availableHook]);

  // Select all beneficiaries
  const selectAll = useCallback(() => {
    availableHook.setAvailableBeneficiaries(prev => {
      const updated = prev.map(item => ({ ...item, selected: true }));
      setSelectedCount(updated.length);
      return updated;
    });
  }, [availableHook]);

  // Deselect all beneficiaries
  const deselectAll = useCallback(() => {
    availableHook.setAvailableBeneficiaries(prev => {
      const updated = prev.map(item => ({ ...item, selected: false }));
      setSelectedCount(0);
      return updated;
    });
  }, [availableHook]);

  // Get selected enrollment IDs
  const getSelectedIds = useCallback(() => {
    return availableHook.availableBeneficiaries
      .filter(item => item.selected)
      .map(item => item.enrollment_id);
  }, [availableHook.availableBeneficiaries]);

  // Assign selected beneficiaries
  const assignSelected = useCallback(async () => {
    const selectedIds = getSelectedIds();
    const result = await assignHook.assignBeneficiaries(selectedIds);
    
    if (result.success) {
      // Clear selection on success
      deselectAll();
      // Refresh the list to remove assigned items
      await availableHook.handleRefresh();
    }
    
    return result;
  }, [assignHook, getSelectedIds, deselectAll, availableHook]);

  return {
    // Available beneficiaries
    availableBeneficiaries: availableHook.availableBeneficiaries,
    loading: availableHook.loading,
    refreshing: availableHook.refreshing,
    error: availableHook.error,
    handleRefresh: availableHook.handleRefresh,
    handleSearch: availableHook.handleSearch,
    
    // Selection
    selectedCount,
    toggleBeneficiary,
    selectAll,
    deselectAll,
    getSelectedIds,
    
    // Assignment
    assigning: assignHook.assigning,
    assignError: assignHook.assignError,
    assignSelected,
  };
};