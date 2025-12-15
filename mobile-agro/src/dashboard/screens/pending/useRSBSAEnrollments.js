import { useEffect, useState, useCallback } from 'react';
import axiosInstance from '../../../api/axiosInstance';

/**
 * Hook for managing RSBSA interview enrollments
 * @param {Object} user - Current user object with role
 * @returns {Object} Enrollment state and handler functions
 */
export const useRSBSAEnrollments = (user) => {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch enrollments function
  const fetchEnrollments = useCallback(async (isRefreshing = false) => {
    try {
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      
      const { data } = await axiosInstance.get('/api/rsbsa/enrollments');
      const enrollmentData = data?.data || data || [];
      setEnrollments(enrollmentData);
      
      return { success: true, data: enrollmentData };
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Unable to load interview data.';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Complete interview function
  const completeInterview = useCallback(
    async (enrollmentId) => {
      if (!enrollmentId) {
        return { success: false, message: 'No enrollment ID provided' };
      }

      try {
        const response = await axiosInstance.post(
          `/api/rsbsa/enrollments/${enrollmentId}/interview/complete`
        );

        // Update local state to reflect the completion
        setEnrollments((prev) =>
          prev.map((enrollment) =>
            enrollment.id === enrollmentId
              ? {
                  ...enrollment,
                  interview_completed_at: new Date().toISOString(),
                  reviewed_by: user?.id,
                }
              : enrollment
          )
        );

        const successMessage = response.data?.message || 'Interview verified successfully!';
        return {
          success: true,
          message: successMessage,
        };
      } catch (error) {
        const errorMessage = error.response?.data?.message || 
                            error.response?.data?.error || 
                            'Failed to complete interview. Please try again.';
        
        return { 
          success: false, 
          message: errorMessage 
        };
      }
    },
    [user?.id]
  );

  // Reject application function
  const rejectApplication = useCallback(
    async (enrollmentId) => {
      if (!enrollmentId) {
        return { success: false, message: 'No enrollment ID provided' };
      }

      try {
        const response = await axiosInstance.post(
          `/api/rsbsa/enrollments/${enrollmentId}/reject`
        );

        // Update local state to reflect the rejection
        setEnrollments((prev) =>
          prev.map((enrollment) =>
            enrollment.id === enrollmentId
              ? {
                  ...enrollment,
                  application_status: 'rejected',
                  rejected_at: new Date().toISOString(),
                }
              : enrollment
          )
        );

        const successMessage = response.data?.message || 'Application rejected successfully';

        return {
          success: true,
          message: successMessage,
        };
      } catch (error) {
        const errorMessage = error.response?.data?.message || 
                            error.response?.data?.error || 
                            'Failed to reject application. Please try again.';
        
        return { 
          success: false, 
          message: errorMessage 
        };
      }
    },
    []
  );

  // Initial fetch on mount
  useEffect(() => {
    if (user?.role === 'coordinator') {
      fetchEnrollments();
    }
  }, [fetchEnrollments, user]);

  // Listen for enrollment updates (for event-driven updates)
  useEffect(() => {
    const handleEnrollmentUpdated = () => {
      fetchEnrollments();
    };

    // You can use EventEmitter or React Native's DeviceEventEmitter here
    // window.addEventListener('enrollmentUpdated', handleEnrollmentUpdated);

    return () => {
      // window.removeEventListener('enrollmentUpdated', handleEnrollmentUpdated);
    };
  }, [fetchEnrollments]);

  return {
    enrollments,
    loading,
    error,
    refreshing,
    fetchEnrollments,
    completeInterview,
    rejectApplication,
    refetch: () => fetchEnrollments(true),
  };
};

/**
 * Hook for managing interview details modal state
 * @returns {Object} Modal state and handler functions
 */
export const useInterviewModal = () => {
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = useCallback((interview) => {
    setSelectedInterview(interview);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    // Delay clearing selected interview to allow modal animation
    setTimeout(() => {
      setSelectedInterview(null);
    }, 300);
  }, []);

  return {
    selectedInterview,
    isModalOpen,
    openModal,
    closeModal,
    setSelectedInterview,
  };
};

/**
 * Hook for authorization check
 * @param {Object} user - Current user object
 * @param {string} requiredRole - Required role to access feature
 * @returns {Object} Authorization state
 */
export const useAuthorization = (user, requiredRole = 'coordinator') => {
  const isAuthorized = user?.role === requiredRole;
  const isLoading = !user;

  return {
    isAuthorized,
    isLoading,
    user,
  };
};