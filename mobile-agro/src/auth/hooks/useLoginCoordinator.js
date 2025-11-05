import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../../api/axiosInstance';

export const useLoginCoordinator = () => {
  const [formData, setFormData] = useState({
    emailOrUsername: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (name, value) => {
    console.log('🔄 Input Changed:', { field: name, value });
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleLogin = async (loginData) => {
    console.log('🔐 LOGIN ATTEMPT STARTED');
    console.log('📝 Form Data:', {
      emailOrUsername: loginData.emailOrUsername,
      hasPassword: !!loginData.password,
      rememberMe: loginData.rememberMe,
    });

    setError('');
    setSuccess('');
    setIsLoading(true);

    const { emailOrUsername, password, rememberMe } = loginData;

    // Validation
    if (!emailOrUsername || !password) {
      console.log('❌ Validation Failed: Missing fields');
      setError('Please fill in all fields.');
      setIsLoading(false);
      return { success: false };
    }

    try {
      console.log('🌐 Sending request to API:', {
        endpoint: '/api/coordinator/login',
        emailOrUsername: emailOrUsername,
      });

      const response = await axiosInstance.post('/api/coordinator/login', {
        emailOrUsername,
        password,
      });

      console.log('✅ API Response Received:', {
        status: response.status,
        hasToken: !!response.data?.token,
        hasData: !!response.data?.data,
      });

      if (!response.data || !response.data.token) {
        console.log('❌ No token in response');
        throw new Error('Invalid response from server.');
      }

      const { token, data: user } = response.data;
      const needsPasswordReset = response.data.must_reset_password || user.force_password_reset || false;

      console.log('👤 User Data:', {
        userId: user?.id,
        userName: user?.name,
        userEmail: user?.email,
        userRole: user?.role,
        needsPasswordReset,
      });

      const userToStore = {
        ...user,
        must_reset_password: needsPasswordReset,
      };

      // Store in AsyncStorage
      console.log('💾 Storing data in AsyncStorage...');
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(userToStore));

      console.log('✅ Token stored:', token.substring(0, 20) + '...');
      console.log('✅ User stored:', userToStore);

      if (rememberMe) {
        await AsyncStorage.setItem('rememberMe', 'true');
        console.log('✅ Remember me enabled');
      }

      // Verify storage
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      console.log('🔍 Storage Verification:', {
        tokenStored: !!storedToken,
        userStored: !!storedUser,
      });

      setSuccess('Login successful!');
      console.log('✅ LOGIN SUCCESSFUL');

      return { 
        success: true, 
        user: userToStore, 
        needsPasswordReset 
      };
    } catch (err) {
      console.log('❌ LOGIN ERROR:', err);
      console.log('Error Code:', err.code);
      console.log('Error Message:', err.message);
      console.log('Error Response:', err.response?.data);
      console.log('Error Status:', err.response?.status);

      handleErrorResponse(err);
      return { success: false };
    } finally {
      setIsLoading(false);
      console.log('🏁 LOGIN PROCESS COMPLETED');
    }
  };

  const handleErrorResponse = (err) => {
    console.log('⚠️ Handling Error Response');

    let errorMessage = 'Unable to reach server. Check connection.';

    if (err.code === 'ECONNABORTED') {
      errorMessage = 'Request timed out. Please try again.';
      console.log('⏱️ Timeout Error');
    } else if (err.response?.status === 401 || err.response?.status === 422) {
      errorMessage = 'Invalid email/username or password.';
      console.log('🔓 Authentication Error - 401/422');
    } else if (err.response?.status === 403) {
      errorMessage = 'Access denied. Not authorized.';
      console.log('🚫 Forbidden Error - 403');
    } else if (err.response?.status === 429) {
      errorMessage = 'Too many requests. Please wait.';
      console.log('⚡ Rate Limited - 429');
    } else if (err.message === 'Network Error') {
      errorMessage = 'Network error. Check your connection.';
      console.log('🌐 Network Error');
    }

    console.log('📢 Error Message Set:', errorMessage);
    setError(errorMessage);
  };

  const clearMessages = () => {
    console.log('🗑️ Clearing messages');
    setError('');
    setSuccess('');
  };

  return {
    formData,
    handleChange,
    handleLogin,
    error,
    success,
    isLoading,
    clearMessages,
  };
};