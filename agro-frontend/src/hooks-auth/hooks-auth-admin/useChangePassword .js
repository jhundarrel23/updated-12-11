/* eslint-disable camelcase */
import { useState } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useChangePassword = () => {
  const [formData, setFormData] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));

    // Clear errors when user starts typing
    if (error) {
      setError('');
    }
    if (success) {
      setSuccess('');
    }
  };

  const handleChangePassword = async () => {
    console.log('🔄 Starting password change process...');
    setError('');
    setSuccess('');
    setIsLoading(true);

    const { current_password, new_password, new_password_confirmation } = formData;

    console.log('📝 Form data:', {
      current_password: current_password ? '***' : 'empty',
      new_password: new_password ? '***' : 'empty',
      new_password_confirmation: new_password_confirmation ? '***' : 'empty',
    });

    // Validation
    if (!current_password || !new_password || !new_password_confirmation) {
      console.log('❌ Validation failed: Missing fields');
      setError('Please fill in all fields.');
      setIsLoading(false);
      return;
    }

    if (new_password !== new_password_confirmation) {
      console.log('❌ Validation failed: Passwords do not match');
      setError('New password and confirmation do not match.');
      setIsLoading(false);
      return;
    }

    if (new_password.length < 6) {
      console.log('❌ Validation failed: Password too short');
      setError('New password must be at least 6 characters long.');
      setIsLoading(false);
      return;
    }

    console.log('✅ Validation passed, sending request...');

    try {
      const response = await axiosInstance.post(
        '/api/admin/change-password',
        {
          current_password,
          new_password,
          new_password_confirmation,
        }
      );

      console.log('✅ Password change successful:', response.data);

      setSuccess(response.data.message || 'Password changed successfully!');
      
      // Clear form after success
      setFormData({
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
      });

      console.log('✅ Form cleared');

    } catch (err) {
      console.error('❌ Password change failed:', err);
      
      if (err.response) {
        const { status, data } = err.response;
        console.error('❌ Error response:', { status, data });
        
        if (status === 401) {
          setError(data?.message || 'Current password is incorrect.');
        } else if (status === 422) {
          setError('Validation failed. Please check your input.');
        } else {
          setError(`Unexpected error: ${data?.message || status}`);
        }
      } else {
        console.error('❌ Network error:', err.message);
        setError('Network error. Please try again.');
      }
    } finally {
      setIsLoading(false);
      console.log('🏁 Password change process completed');
    }
  };

  const resetForm = () => {
    console.log('🔄 Resetting form...');
    setFormData({
      current_password: '',
      new_password: '',
      new_password_confirmation: '',
    });
    setError('');
    setSuccess('');
    console.log('✅ Form reset complete');
  };

  return {
    formData,
    setFormData,
    handleChange,
    handleChangePassword,
    error,
    success,
    isLoading,
    resetForm,
  };
};

export default useChangePassword;