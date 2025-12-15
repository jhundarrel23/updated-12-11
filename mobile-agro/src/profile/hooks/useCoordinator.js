// useCoordinator.js
import { useState } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useCoordinator = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const changePassword = async (passwordData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.post('/api/coordinators/change-password', passwordData);
      
      return {
        success: true,
        message: response.data.message || 'Password changed successfully',
        data: response.data
      };
    } catch (error) {
      console.error('Error changing password:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to change password';
      
      setError(errorMessage);
      
      return {
        success: false,
        error: errorMessage
      };
    } finally {
      setLoading(false);
    }
  };

  return {
    changePassword,
    loading,
    error
  };
};

export default useCoordinator;