import { useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../../api/axiosInstance';

export const usePasswordRecovery = () => {
  const [resetEmail, setResetEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = useCallback((email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email?.trim());
  }, []);

  const handleForgotPassword = async (email = resetEmail) => {
    clearMessages();
    setIsLoading(true);

    if (!email?.trim()) {
      setError('Please enter your email address.');
      setIsLoading(false);
      return false;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      setIsLoading(false);
      return false;
    }

    try {
      const { data } = await axiosInstance.post('/api/coordinator/forgot-password', {
        email: email.trim().toLowerCase(),
      });

      if (data?.success || data?.message) {
        setSuccess('If account exists, reset instructions were sent.');
        setResetEmail('');
        return true;
      }
    } catch (err) {
      handleErrorResponse(err, 'forgot-password');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPasswordWithToken = async ({ token, email, password, password_confirmation }) => {
    clearMessages();
    setIsLoading(true);

    if (!token?.trim() || !email?.trim()) {
      setError('Invalid or expired reset link.');
      setIsLoading(false);
      return false;
    }

    if (!password || !password_confirmation) {
      setError('Please fill in all password fields.');
      setIsLoading(false);
      return false;
    }

    if (password !== password_confirmation) {
      setError('Passwords do not match.');
      setIsLoading(false);
      return false;
    }

    try {
      const { data } = await axiosInstance.post(
        '/api/coordinator/reset-password',
        {
          token: token.trim(),
          email: email.trim().toLowerCase(),
          password,
          password_confirmation,
        },
        { withCredentials: false }
      );

      if (data?.success || data?.message) {
        setSuccess('Password reset successful! Please log in.');
        return true;
      }
    } catch (err) {
      handleErrorResponse(err, 'reset-password');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleErrorResponse = (err, context) => {
    if (err.code === 'ECONNABORTED') {
      setError('Request timed out. Please try again.');
    } else if (err.response?.status === 400) {
      if (context === 'reset-password') {
        setError('Invalid or expired reset link.');
      } else {
        setError(err.response.data?.message || 'Invalid request.');
      }
    } else if (err.response?.status === 404) {
      setError('No account found with this email.');
    } else if (err.response?.status === 429) {
      setError('Too many requests. Please wait.');
    } else if (err.message === 'Network Error') {
      setError('Network error. Check your connection.');
    } else {
      setError('Unable to process request.');
    }
  };

  const clearMessages = useCallback(() => {
    setError('');
    setSuccess('');
  }, []);

  return {
    resetEmail,
    setResetEmail,
    error,
    success,
    isLoading,
    handleForgotPassword,
    handleResetPasswordWithToken,
    clearMessages,
  };
};