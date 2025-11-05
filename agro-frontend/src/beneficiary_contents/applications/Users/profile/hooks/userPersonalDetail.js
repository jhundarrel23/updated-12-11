import { useState, useEffect } from 'react';
import axiosInstance from '../../../../../api/axiosInstance';

/**
 * Custom hook to fetch and manage beneficiary personal details
 * @param {number|string} userId - The user ID to fetch details for
 * @returns {Object} - Contains formData, loading state, error, and refresh function
 */
const usePersonalDetails = (userId) => {
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPersonalDetails = async () => {
    // Resolve an effective userId from multiple sources if not provided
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
        const rsbsaFormRaw = localStorage.getItem('rsbsa_form_data');
        if (rsbsaFormRaw) {
          const rsbsaForm = JSON.parse(rsbsaFormRaw);
          effectiveUserId = rsbsaForm?.beneficiaryDetails?.user_id || effectiveUserId;
        }
      } catch (e) { /* ignore parse errors */ }
    }
    if (!effectiveUserId) {
      console.warn('usePersonalDetails: No userId could be resolved');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log(`Fetching personal details for user ID: ${userId}`);

      // Fetch beneficiary details by user ID
      // Using the correct endpoint from your API routes
      const response = await axiosInstance.get(
        `/api/rsbsa/beneficiary-details/user/${effectiveUserId}`
      );

      console.log('Personal details response:', response.data);

      if (response.data?.success && response.data?.data) {
        const beneficiaryData = response.data.data;
        
        // Map the beneficiary data to form data structure
        const mappedData = {
          // User information
          first_name: beneficiaryData.user?.fname || '',
          middle_name: beneficiaryData.user?.mname || '',
          last_name: beneficiaryData.user?.lname || '',
          extension_name: beneficiaryData.user?.extension_name || '',
          email: beneficiaryData.user?.email || '',
          
          // RSBSA Information
          rsbsa_number: beneficiaryData.rsbsa_number || '',
          
          // Location Information
          barangay: beneficiaryData.barangay || '',
          municipality: beneficiaryData.municipality || '',
          province: beneficiaryData.province || '',
          region: beneficiaryData.region || '',
          
          // Contact Information
          contact_number: beneficiaryData.contact_number || '',
          emergency_contact_number: beneficiaryData.emergency_contact_number || '',
          
          // Personal Information
          birth_date: beneficiaryData.birth_date || '',
          place_of_birth: beneficiaryData.place_of_birth || '',
          sex: beneficiaryData.sex || '',
          civil_status: beneficiaryData.civil_status || '',
          name_of_spouse: beneficiaryData.name_of_spouse || '',
          mothers_maiden_name: beneficiaryData.mothers_maiden_name || '',
          
          // Educational & Demographic
          highest_education: beneficiaryData.highest_education || '',
          religion: beneficiaryData.religion || '',
          is_pwd: beneficiaryData.is_pwd || false,
          
          // Government ID
          has_government_id: beneficiaryData.has_government_id || 'no',
          gov_id_type: beneficiaryData.gov_id_type || '',
          gov_id_number: beneficiaryData.gov_id_number || '',
          
          // Association
          is_association_member: beneficiaryData.is_association_member || 'no',
          association_name: beneficiaryData.association_name || '',
          
          // Household
          is_household_head: beneficiaryData.is_household_head || false,
          household_head_name: beneficiaryData.household_head_name || '',
          
          // Additional data
          beneficiary_id: beneficiaryData.id || null,
          user_id: beneficiaryData.user_id || userId,
          data_source: beneficiaryData.data_source || '',
          created_at: beneficiaryData.created_at || '',
          updated_at: beneficiaryData.updated_at || '',
          
          // Related data
          livelihoods: beneficiaryData.beneficiary_livelihoods || [],
          farm_profiles: beneficiaryData.farm_profiles || [],
          enrollments: beneficiaryData.rsbsa_enrollments || []
        };

        setFormData(mappedData);
        
        // Optionally cache to localStorage
        try {
          localStorage.setItem(
            `personal_details_${effectiveUserId}`,
            JSON.stringify(mappedData)
          );
        } catch (storageError) {
          console.warn('Failed to cache personal details:', storageError);
        }
      } else {
        console.warn('No beneficiary data found for user:', userId);
        setFormData({});
      }
    } catch (err) {
      console.error('Error fetching personal details:', err);
      
      const errorMessage = err.response?.data?.message || 
                          err.message || 
                          'Failed to fetch personal details';
      
      setError(errorMessage);
      
      // Try to load from localStorage cache as fallback
      try {
        // 1) Prefer previously cached mapped data
        const cachedData = localStorage.getItem(`personal_details_${effectiveUserId}`);
        if (cachedData) {
          console.log('Using cached personal details');
          setFormData(JSON.parse(cachedData));
          return;
        }

        // 2) Fallback to rsbsa_form_data if available (maps on the fly)
        const rsbsaFormRaw = localStorage.getItem('rsbsa_form_data');
        if (rsbsaFormRaw) {
          const rsbsaForm = JSON.parse(rsbsaFormRaw);
          const beneficiaryData = rsbsaForm?.beneficiaryDetails;
          if (beneficiaryData) {
            const mappedData = {
              first_name: beneficiaryData.user?.fname || '',
              middle_name: beneficiaryData.user?.mname || '',
              last_name: beneficiaryData.user?.lname || '',
              extension_name: beneficiaryData.user?.extension_name || '',
              email: beneficiaryData.user?.email || '',
              rsbsa_number: beneficiaryData.rsbsa_number || '',
              barangay: beneficiaryData.barangay || '',
              municipality: beneficiaryData.municipality || '',
              province: beneficiaryData.province || '',
              region: beneficiaryData.region || '',
              contact_number: beneficiaryData.contact_number || '',
              emergency_contact_number: beneficiaryData.emergency_contact_number || '',
              birth_date: beneficiaryData.birth_date || '',
              place_of_birth: beneficiaryData.place_of_birth || '',
              sex: beneficiaryData.sex || '',
              civil_status: beneficiaryData.civil_status || '',
              name_of_spouse: beneficiaryData.name_of_spouse || '',
              mothers_maiden_name: beneficiaryData.mothers_maiden_name || '',
              highest_education: beneficiaryData.highest_education || '',
              religion: beneficiaryData.religion || '',
              is_pwd: beneficiaryData.is_pwd || false,
              has_government_id: beneficiaryData.has_government_id || 'no',
              gov_id_type: beneficiaryData.gov_id_type || '',
              gov_id_number: beneficiaryData.gov_id_number || '',
              is_association_member: beneficiaryData.is_association_member || 'no',
              association_name: beneficiaryData.association_name || '',
              is_household_head: beneficiaryData.is_household_head || false,
              household_head_name: beneficiaryData.household_head_name || '',
              beneficiary_id: beneficiaryData.id || null,
              user_id: beneficiaryData.user_id || effectiveUserId,
              data_source: beneficiaryData.data_source || 'self_registration',
              created_at: beneficiaryData.created_at || '',
              updated_at: beneficiaryData.updated_at || '',
              livelihoods: beneficiaryData.beneficiary_livelihoods || [],
              farm_profiles: beneficiaryData.farm_profiles || [],
              enrollments: beneficiaryData.rsbsa_enrollments || []
            };
            setFormData(mappedData);
          }
        }
      } catch (cacheError) {
        console.warn('Failed to load cached data:', cacheError);
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch data on mount and when userId changes
  useEffect(() => {
    fetchPersonalDetails();
  }, [userId]);

  const refresh = () => {
    fetchPersonalDetails();
  };

  return {
    formData,
    loading,
    error,
    refresh,
    setFormData 
  };
};

export default usePersonalDetails;