import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../../api/axiosInstance';

export const useForcePasswordReset = () => {
  const [formData, setFormData] = useState({
    new_password: '',
    new_password_confirmation: '',
  });
  const [showPassword, setShowPassword] = useState({
    new_password: false,
    confirmation: false,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userStr = await AsyncStorage.getItem('user');

      if (!token || !userStr) {
        return false;
      }

      const user = JSON.parse(userStr);
      if (!user?.must_reset_password) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Auth check error:', error);
      return false;
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.new_password) {
      newErrors.new_password = 'New password is required';
    } else if (formData.new_password.length < 8) {
      newErrors.new_password = 'Password must be at least 8 characters';
    }
    if (!formData.new_password_confirmation) {
      newErrors.new_password_confirmation = 'Password confirmation is required';
    } else if (formData.new_password !== formData.new_password_confirmation) {
      newErrors.new_password_confirmation = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getPasswordStrength = (password) => {
    if (!password) return 0;
    if (password.length < 6) return 25;
    if (password.length < 8) return 50;
    if (password.length < 12) return 75;
    return 100;
  };

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setErrors({});

    try {
      const response = await axiosInstance.post(
        '/api/coordinator/force-reset-password',
        formData
      );

      if ([200, 201].includes(response.status)) {
        const userStr = await AsyncStorage.getItem('user');
        if (userStr) {
          const user = JSON.parse(userStr);
          user.must_reset_password = false;
          await AsyncStorage.setItem('user', JSON.stringify(user));
        }
        setSuccess(true);
        return true;
      }
    } catch (error) {
      if (error.response?.status === 401) {
        setErrors({ general: 'Session expired. Please log in again.' });
      } else {
        setErrors({
          general: error.response?.data?.message || 'Password reset failed.',
        });
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(formData.new_password);
  const passwordsMatch =
    formData.new_password &&
    formData.new_password_confirmation &&
    formData.new_password === formData.new_password_confirmation;

  return {
    formData,
    showPassword,
    setShowPassword,
    loading,
    errors,
    success,
    passwordStrength,
    passwordsMatch,
    handleInputChange,
    handleSubmit,
  };
};