// /src/api/axiosInstance.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
a
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://maoopolagroconnect.online';

console.log('📡 Axios Instance - API_URL:', API_URL);

const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  // For HTTPS connections, ensure proper SSL handling
  // Note: In Expo Go, SSL validation is handled by the system
  // If you get SSL errors, ensure your certificate is valid and trusted
  validateStatus: function (status) {
    return status >= 200 && status < 500; // Accept all status codes < 500
  },
});

// Request Interceptor - Add token
axiosInstance.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      console.log('🔑 Request Interceptor - Token:', token ? 'Present' : 'None');
      console.log('📤 Request:', config.method?.toUpperCase(), config.url);
      
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('❌ Request Interceptor Error:', error);
    }
    return config;
  },
  (error) => {
    console.error('❌ Request Interceptor Failed:', error);
    return Promise.reject(error);
  }
);

// Response Interceptor - Handle errors
axiosInstance.interceptors.response.use(
  (response) => {
    console.log('✅ Response:', response.status, response.config.url);
    return response;
  },
  async (error) => {
    console.log('🔴 Response Error Interceptor Triggered');
    
    const originalRequest = error.config;

    if (error.response) {
      const { status, data } = error.response;
      console.log('📥 Error Response:', status, data);

      if (status === 401 && !originalRequest._retry) {
        console.log('🔒 401 Unauthorized - Clearing auth data');
        originalRequest._retry = true;

        await AsyncStorage.multiRemove(['token', 'userData']);

        return Promise.reject({
          ...error,
          message: 'Session expired. Please login again.',
          isAuthError: true,
        });
      }

      if (status === 403) {
        console.log('🚫 403 Forbidden');
        return Promise.reject({
          ...error,
          message: data?.message || 'Access denied',
          isForbidden: true,
        });
      }

      if (status === 404) {
        console.log('🔍 404 Not Found');
        return Promise.reject({
          ...error,
          message: data?.message || 'Resource not found',
          isNotFound: true,
        });
      }

      if (status === 422) {
        console.log('⚠️ 422 Validation Error:', data?.errors);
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
        console.log('💥 Server Error:', status);
        return Promise.reject({
          ...error,
          message: 'Server error. Please try again later.',
          isServerError: true,
        });
      }
    }

    if (error.request) {
      console.log('🌐 Network Error');
      
      // Check for SSL/Certificate errors
      if (error.message && (
        error.message.includes('cert') || 
        error.message.includes('SSL') || 
        error.message.includes('Trust anchor') ||
        error.message.includes('Certificate')
      )) {
        console.error('🔒 SSL Certificate Error:', error.message);
        return Promise.reject({
          ...error,
          message: 'SSL Certificate Error: Unable to verify server certificate. Please ensure your API uses a valid SSL certificate.',
          isSSLError: true,
          isNetworkError: true,
        });
      }
      
      return Promise.reject({
        ...error,
        message: 'Network error. Check your connection.',
        isNetworkError: true,
      });
    }
    
    // Check for SSL errors in the error message
    if (error.message && (
      error.message.includes('cert') || 
      error.message.includes('SSL') || 
      error.message.includes('Trust anchor') ||
      error.message.includes('Certificate') ||
      error.message.includes('CertPathValidatorException')
    )) {
      console.error('🔒 SSL Certificate Error:', error.message);
      return Promise.reject({
        ...error,
        message: 'SSL Certificate Error: Unable to verify server certificate. Please ensure your API uses a valid SSL certificate from a trusted Certificate Authority (CA).',
        isSSLError: true,
        isNetworkError: true,
      });
    }

    console.error('❓ Unknown Error:', error);
    return Promise.reject(error);
  }
);

export default axiosInstance;