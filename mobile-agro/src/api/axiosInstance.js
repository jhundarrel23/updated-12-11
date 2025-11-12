// /src/api/axiosInstance.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const axiosInstance = axios.create({
  baseURL: 'http://192.168.254.101:8000',
  timeout: 30000, // 30 seconds
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// Request Interceptor - Add token and debug
axiosInstance.interceptors.request.use(
  async (config) => {
    try {
      // Get token from AsyncStorage
      const token = await AsyncStorage.getItem('token');
      
      // Debug logging
      console.log('🔍 Request Debug:', {
        url: config.url,
        method: config.method?.toUpperCase(),
        hasToken: !!token,
        tokenPreview: token ? `${token.substring(0, 20)}...` : 'NO TOKEN',
      });
      
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('✅ Token added to request');
      } else {
        console.warn('⚠️ NO TOKEN FOUND - Request will fail if endpoint requires auth');
      }
      
    } catch (error) {
      console.error('❌ Error retrieving token:', error);
    }
    
    return config;
  },
  (error) => {
    console.error('❌ Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response Interceptor - Handle errors
axiosInstance.interceptors.response.use(
  (response) => {
    // Log successful responses
    console.log('✅ Response:', {
      url: response.config.url,
      status: response.status,
      hasData: !!response.data,
    });
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Enhanced error logging
    if (error.response) {
      const { status, data } = error.response;
      
      console.error('❌ API Error:', {
        url: originalRequest?.url,
        method: originalRequest?.method?.toUpperCase(),
        status,
        message: data?.message || data?.error,
        data: JSON.stringify(data).substring(0, 200),
      });

      // Handle 401 Unauthorized
      if (status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;
        
        console.warn('🔐 401 Unauthorized - Token may be expired or invalid');
        
        // Check if token exists
        const token = await AsyncStorage.getItem('token');
        console.log('Token check:', token ? 'EXISTS' : 'MISSING');
        
        // Clear invalid token
        await AsyncStorage.multiRemove(['token', 'userData']);
        console.log('🗑️ Cleared auth data');
        
        // You might want to trigger a logout/redirect to login here
        // Example: navigationRef.current?.navigate('Login');
        
        return Promise.reject({
          ...error,
          message: 'Session expired. Please login again.',
          isAuthError: true,
        });
      }

      // Handle other status codes
      if (status === 403) {
        return Promise.reject({
          ...error,
          message: data?.message || 'Access denied',
          isForbidden: true,
        });
      }

      if (status === 404) {
        return Promise.reject({
          ...error,
          message: data?.message || 'Resource not found',
          isNotFound: true,
        });
      }

      if (status === 422) {
        const errors = data?.errors || {};
        const errorMessages = Object.values(errors).flat().join(', ');
        
        return Promise.reject({
          ...error,
          message: errorMessages || data?.message || 'Validation error',
          validationErrors: errors,
          isValidationError: true,
        });
      }

      if (status >= 500) {
        return Promise.reject({
          ...error,
          message: 'Server error. Please try again later.',
          isServerError: true,
        });
      }

    } else if (error.request) {
      console.error('❌ Network Error:', {
        url: originalRequest?.url,
        message: 'No response from server',
      });

      return Promise.reject({
        ...error,
        message: 'Network error. Check your connection.',
        isNetworkError: true,
      });
    } else {
      console.error('❌ Setup Error:', error.message);
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
