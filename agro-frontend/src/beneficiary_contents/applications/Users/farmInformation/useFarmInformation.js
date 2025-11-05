import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

const useFarmInformation = (userId) => {
  const [farmParcels, setFarmParcels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchFarmInformation = useCallback(async (showLoading = true) => {
    // Resolve effective user id
    let effectiveUserId = userId;
    if (!effectiveUserId) {
      try {
        const storedUserRaw = localStorage.getItem('user') || sessionStorage.getItem('user');
        if (storedUserRaw) {
          const storedUser = JSON.parse(storedUserRaw);
          effectiveUserId = storedUser?.id || storedUser?.user_id || effectiveUserId;
        }
      } catch (e) { /* ignore parse errors */ }
    }
    if (!effectiveUserId) {
      try {
        const rsbsaFormRaw = localStorage.getItem('rsbsa_form_data') || sessionStorage.getItem('rsbsa_form_data');
        if (rsbsaFormRaw) {
          const rsbsaForm = JSON.parse(rsbsaFormRaw);
          effectiveUserId = rsbsaForm?.beneficiaryDetails?.user_id || effectiveUserId;
        }
      } catch (e) { /* ignore parse errors */ }
    }
    if (!effectiveUserId) {
      setError('User ID is required');
      console.warn(' No userId provided to useFarmInformation hook');
      return;
    }

    try {
      if (showLoading) setLoading(true);
      setError('');

      console.log(`📡 Fetching farm information for userId: ${effectiveUserId}...`);

      const response = await axiosInstance.get(`/api/rsbsa/farm-parcels/user/${effectiveUserId}`);

      console.log('✅ Raw API response:', response.data);

      if (response.data?.success) {
        const fetchedData = response.data.data || [];
        console.log(' Farm parcels fetched:', fetchedData);
        setFarmParcels(Array.isArray(fetchedData) ? fetchedData : []);
      } else {
        const msg = response.data?.message || 'Failed to fetch farm information';
        console.error(' API returned error:', msg);
        setError(msg);
        setFarmParcels([]);
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 
                          err.message || 
                          'Failed to fetch farm information';
      console.error('🚨 Error fetching farm information:', err);
      setError(errorMessage);
      setFarmParcels([]);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [userId]);

  const refresh = useCallback(async () => {
    console.log('🔄 Refreshing farm information...');
    setRefreshing(true);
    await fetchFarmInformation(false);
    setRefreshing(false);
  }, [fetchFarmInformation]);


  useEffect(() => {
    // Always try to fetch; the hook resolves user id internally
    fetchFarmInformation();
  }, [fetchFarmInformation]);


  const totalArea = farmParcels.reduce((sum, parcel) => 
    sum + (Number(parcel.total_farm_area) || 0), 0
  );

  const totalCommodities = farmParcels.reduce((sum, parcel) => 
    sum + ((parcel.commodities || []).length), 0
  );

  const hasData = farmParcels.length > 0;

  return {

    farmParcels,
    totalArea,
    totalCommodities,
    hasData,
    

    loading,
    error,
    refreshing,
    
  
    fetchFarmInformation,
    refresh,
    

    clearError: () => setError('')
  };
};

export default useFarmInformation;
