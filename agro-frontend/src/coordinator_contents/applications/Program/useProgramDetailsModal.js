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
      const response = await axiosInstance.get(`/api/subsidy-programs/${programId}`);
      setProgram(response.data.program);
    } catch (err) {
      console.error('Error fetching program details:', err);
      if (err.response) {
        setError(err.response.data?.message || 'Failed to load program details');
      } else if (err.request) {
        setError('Cannot connect to server. Please check your internet connection.');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Open program details modal
  const openModal = useCallback(async (programData) => {
    setOpen(true);
    if (programData?.id) {
      await fetchProgramDetails(programData.id);
    }
  }, [fetchProgramDetails]);

  // Close program details modal
  const closeModal = useCallback(() => {
    setOpen(false);
    setProgram(null);
    setError(null);
  }, []);

  // Handle distribute action
  const handleDistribute = useCallback(async (itemId) => {
    try {
      setError(null);
      await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/distribute`);
      if (program?.id) {
        await fetchProgramDetails(program.id);
      }
      return { success: true };
    } catch (err) {
      console.error('Error distributing item:', err);
      const errorMessage = err.response?.data?.error || 'Failed to distribute item';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, [program, fetchProgramDetails]);

  // Handle unclaim action
  const handleUnclaim = useCallback(async (itemId, reason) => {
    try {
      setError(null);
      await axiosInstance.post(`/api/subsidy-programs/items/${itemId}/unclaim`, { reason });
      if (program?.id) {
        await fetchProgramDetails(program.id);
      }
      return { success: true };
    } catch (err) {
      console.error('Error unclaiming item:', err);
      const errorMessage = err.response?.data?.error || 'Failed to unclaim item';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, [program, fetchProgramDetails]);

  // NEW: Handle complete program action
  const handleCompleteProgram = useCallback(async (programId) => {
    console.log('🟢 handleCompleteProgram in HOOK called');
    console.log('🟢 programId:', programId);
    console.log('🟢 Current program state:', program);
    
    try {
      setError(null);
      console.log('🟢 Making API call to:', `/api/subsidy-programs/${programId}/complete`);
      
      const response = await axiosInstance.post(`/api/subsidy-programs/${programId}/complete`);
      console.log('✅ API Response:', response);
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
      console.error('❌ Error in handleCompleteProgram (HOOK):', err);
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

  // Fetch item distribution trail/timeline
  const fetchItemTrail = useCallback(async (itemId) => {
    try {
      setTrailLoading(true);
      setTrailError(null);
      
      const response = await axiosInstance.get(`/api/mobile/items/${itemId}/distribution-trail`);
      
      setItemTrail(response.data.item);
      return { success: true, data: response.data.item };
    } catch (err) {
      console.error('Error fetching item trail:', err);
      const errorMessage = err.response?.data?.error || 'Failed to load distribution trail';
      setTrailError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setTrailLoading(false);
    }
  }, []);

  // Open item movement timeline modal
  const openTrailModal = useCallback(async (itemId) => {
    setTrailModalOpen(true);
    await fetchItemTrail(itemId);
  }, [fetchItemTrail]);

  // Close item movement timeline modal
  const closeTrailModal = useCallback(() => {
    setTrailModalOpen(false);
    setItemTrail(null);
    setTrailError(null);
  }, []);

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
    handleCompleteProgram, // NEW: Export complete program handler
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