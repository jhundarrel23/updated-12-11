import { useState, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';

const useProgramDetailsModal = () => {
  // Program Details Modal State
  const [open, setOpen] = useState(false);
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Item Movement Timeline Modal State
  const [trailModalOpen, setTrailModalOpen] = useState(false);
  const [itemTrail, setItemTrail] = useState(null);
  const [trailLoading, setTrailLoading] = useState(false);
  const [trailError, setTrailError] = useState(null);

  // Fetch program details
  const fetchProgramDetails = useCallback(async (programId) => {
    try {
      setLoading(true);
      setError(null);
      console.log('📥 Fetching program details for ID:', programId);
      
      const response = await axiosInstance.get(`/api/subsidy-programs/${programId}`);
      
      console.log('✅ Program details received:', response.data);
      setProgram(response.data.program);
    } catch (err) {
      console.error('❌ Error fetching program details:', err);
      if (err.response) {
        console.error('❌ Response error:', err.response.data);
        setError(err.response.data?.message || 'Failed to load program details');
      } else if (err.request) {
        console.error('❌ Network error - no response received');
        setError('Cannot connect to server. Please check your internet connection.');
      } else {
        console.error('❌ Unexpected error:', err.message);
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Open program details modal
  const openModal = useCallback(async (programData) => {
    console.log('🔓 Opening program modal with data:', programData);
    setOpen(true);
    if (programData?.id) {
      await fetchProgramDetails(programData.id);
    }
  }, [fetchProgramDetails]);

  // Close program details modal
  const closeModal = useCallback(() => {
    console.log('🔒 Closing program modal');
    setOpen(false);
    setProgram(null);
    setError(null);
  }, []);

  // Handle distribute action
  const handleDistribute = useCallback(async (itemId) => {
    try {
      setError(null);
      console.log('📦 Distributing item:', itemId);
      
      await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/distribute`);
      
      console.log('✅ Item distributed successfully');
      
      if (program?.id) {
        await fetchProgramDetails(program.id);
      }
      return { success: true };
    } catch (err) {
      console.error('❌ Error distributing item:', err);
      console.error('❌ Error response:', err.response?.data);
      const errorMessage = err.response?.data?.error || 'Failed to distribute item';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, [program, fetchProgramDetails]);

  // Handle unclaim action
  const handleUnclaim = useCallback(async (itemId, reason) => {
    try {
      setError(null);
      console.log('❌ Unclaiming item:', itemId, 'Reason:', reason);
      
      await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/unclaim`, { reason });
      
      console.log('✅ Item unclaimed successfully');
      
      if (program?.id) {
        await fetchProgramDetails(program.id);
      }
      return { success: true };
    } catch (err) {
      console.error('❌ Error unclaiming item:', err);
      console.error('❌ Error response:', err.response?.data);
      const errorMessage = err.response?.data?.error || 'Failed to unclaim item';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, [program, fetchProgramDetails]);

  // Handle complete program action
  const handleCompleteProgram = useCallback(async (programId) => {
    console.log('🟢 handleCompleteProgram called with ID:', programId);
    console.log('🟢 Current program state:', program);
    
    try {
      setError(null);
      console.log('🟢 Making API call to:', `/api/subsidy-programs/${programId}/complete`);
      
      const response = await axiosInstance.post(`/api/subsidy-programs/${programId}/complete`);
      
      console.log('✅ Complete program API response:', response);
      console.log('✅ Response data:', response.data);
      
      // Refresh program details to show updated status
      if (program?.id) {
        console.log('🟢 Refreshing program details...');
        await fetchProgramDetails(program.id);
        console.log('✅ Program details refreshed');
      }
      
      const successResult = { 
        success: true, 
        message: response.data?.message || 'Program marked as completed successfully' 
      };
      console.log('✅ Returning success result:', successResult);
      return successResult;
    } catch (err) {
      console.error('❌ Error in handleCompleteProgram:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error response data:', err.response?.data);
      console.error('❌ Error message:', err.message);
      
      const errorMessage = err.response?.data?.message || 'Failed to complete program';
      console.log('❌ Setting error:', errorMessage);
      setError(errorMessage);
      
      const errorResult = { success: false, error: errorMessage };
      console.log('❌ Returning error result:', errorResult);
      return errorResult;
    }
  }, [program, fetchProgramDetails]);

  // ✅ UPDATED: Fetch item distribution trail with enhanced logging
  const fetchItemTrail = useCallback(async (itemId) => {
    try {
      setTrailLoading(true);
      setTrailError(null);
      
      console.log('📥 Fetching distribution trail for item ID:', itemId);
      console.log('🔗 API endpoint:', `/api/mobile/items/${itemId}/distribution-trail`);
      
      const response = await axiosInstance.get(`/api/mobile/items/${itemId}/distribution-trail`);
      
      console.log('✅ RAW API Response:', response);
      console.log('✅ Response data structure:', response.data);
      
      // ✅ Enhanced validation and logging
      if (!response.data) {
        throw new Error('Empty response data received');
      }
      
      // Log each major component
      console.log('📋 Item data:', response.data.item);
      console.log('📋 Beneficiary data:', response.data.beneficiary);
      console.log('📋 Program data:', response.data.program);
      console.log('📋 Batches data:', response.data.batches);
      console.log('📋 Timeline data:', response.data.timeline);
      console.log('📋 Timeline event count:', response.data.timeline?.length || 0);
      console.log('📋 Statistics:', response.data.statistics);
      
      // ✅ Validate critical data
      if (response.data.timeline && Array.isArray(response.data.timeline)) {
        console.log('✅ Timeline is valid array');
        response.data.timeline.forEach((event, idx) => {
          console.log(`  Event ${idx + 1}:`, {
            id: event.id,
            status: event.movement_status,
            occurred_at: event.occurred_at,
            batch: event.batch_number
          });
        });
      } else {
        console.warn('⚠️ Timeline is not an array or is missing');
      }
      
      // Store complete response data
      setItemTrail(response.data);
      
      console.log('✅ Item trail state updated successfully');
      
      return { success: true, data: response.data };
    } catch (err) {
      console.error('❌ Error fetching item trail:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error response data:', err.response?.data);
      console.error('❌ Error message:', err.message);
      console.error('❌ Error stack:', err.stack);
      
      const errorMessage = err.response?.data?.error 
        || err.response?.data?.message 
        || err.message 
        || 'Failed to load distribution trail';
      
      console.log('❌ Setting trail error:', errorMessage);
      setTrailError(errorMessage);
      
      return { success: false, error: errorMessage };
    } finally {
      setTrailLoading(false);
      console.log('📊 Trail loading finished');
    }
  }, []);

  // Open item movement timeline modal
  const openTrailModal = useCallback(async (itemId) => {
    console.log('🔓 Opening trail modal for item:', itemId);
    setTrailModalOpen(true);
    const result = await fetchItemTrail(itemId);
    console.log('🔓 Trail modal opened, fetch result:', result);
  }, [fetchItemTrail]);

  // Close item movement timeline modal
  const closeTrailModal = useCallback(() => {
    console.log('🔒 Closing trail modal');
    console.log('🔒 Current itemTrail before close:', itemTrail);
    setTrailModalOpen(false);
    setItemTrail(null);
    setTrailError(null);
  }, [itemTrail]);

  return {
    // Program Details Modal
    open,
    program,
    loading,
    error,
    openModal,
    closeModal,
    handleDistribute,
    handleUnclaim,
    handleCompleteProgram,
    refreshProgram: () => program?.id && fetchProgramDetails(program.id),
    
    // Item Movement Timeline Modal
    trailModalOpen,
    itemTrail,
    trailLoading,
    trailError,
    openTrailModal,
    closeTrailModal,
    fetchItemTrail
  };
};

export default useProgramDetailsModal;