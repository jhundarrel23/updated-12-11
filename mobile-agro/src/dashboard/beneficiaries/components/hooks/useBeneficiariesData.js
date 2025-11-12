// src/dashboard/screens/beneficiaries/hooks/useBeneficiariesData.js
import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

export const useBeneficiariesData = () => {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Fetch beneficiaries from API
  const fetchBeneficiaries = useCallback(async () => {
    try {
      setError(null);
      const response = await axiosInstance.get('/admin/users', {
        params: { role: 'beneficiary' }
      });

      if (response.data.success) {
        setBeneficiaries(response.data.data || []);
      } else {
        setError('Failed to load beneficiaries');
      }
    } catch (err) {
      console.error('Error fetching beneficiaries:', err);
      setError(err.response?.data?.message || 'Failed to load beneficiaries');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchBeneficiaries();
  }, [fetchBeneficiaries]);

  // Refresh handler
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchBeneficiaries();
  }, [fetchBeneficiaries]);

  // Search/filter beneficiaries
  const filterBeneficiaries = useCallback((searchQuery) => {
    if (!searchQuery) return beneficiaries;

    const searchLower = searchQuery.toLowerCase();
    return beneficiaries.filter(b => {
      const fullName = `${b.fname || ''} ${b.mname || ''} ${b.lname || ''}`.toLowerCase();
      const rsbsa = (b.beneficiary_detail?.rsbsa_number || '').toLowerCase();
      const barangay = (b.beneficiary_detail?.barangay || '').toLowerCase();
      const contact = (b.beneficiary_detail?.contact_number || '').toLowerCase();

      return (
        fullName.includes(searchLower) ||
        rsbsa.includes(searchLower) ||
        barangay.includes(searchLower) ||
        contact.includes(searchLower)
      );
    });
  }, [beneficiaries]);

  // Get beneficiary details
  const getBeneficiaryDetails = useCallback(async (userId) => {
    try {
      const response = await axiosInstance.get(`/admin/users/${userId}`);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error('Failed to fetch beneficiary details');
    } catch (err) {
      console.error('Error fetching beneficiary details:', err);
      throw err;
    }
  }, []);

  // Update beneficiary status
  const toggleBeneficiaryStatus = useCallback(async (userId) => {
    try {
      const response = await axiosInstance.patch(`/admin/users/${userId}/toggle-status`);
      if (response.data.success) {
        // Update local state
        setBeneficiaries(prev =>
          prev.map(b =>
            b.id === userId
              ? { ...b, status: b.status === 'active' ? 'inactive' : 'active' }
              : b
          )
        );
        return response.data.data;
      }
      throw new Error('Failed to update status');
    } catch (err) {
      console.error('Error toggling status:', err);
      throw err;
    }
  }, []);

  return {
    beneficiaries,
    loading,
    refreshing,
    error,
    onRefresh,
    filterBeneficiaries,
    getBeneficiaryDetails,
    toggleBeneficiaryStatus,
  };
};

export default useBeneficiariesData;