/**
 * Modern API Service Layer
 * Centralized API management with proper error handling, caching, and response formatting
 */

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API Configuration
const API_CONFIG = {
  baseURL: 'http://192.168.254.100:8000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
};

// Create axios instance
const apiClient = axios.create(API_CONFIG);

// Request interceptor for authentication
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Failed to get auth token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      await AsyncStorage.removeItem('auth_token');
      // You might want to redirect to login here
    }
    return Promise.reject(error);
  }
);

/**
 * Modern API Service Class
 */
class ApiService {
  /**
   * Generic request method with modern error handling
   */
  static async request(method, endpoint, data = null, options = {}) {
    try {
      const config = {
        method,
        url: endpoint,
        ...options
      };

      if (data) {
        config.data = data;
      }

      const response = await apiClient(config);
      return this.formatResponse(response.data);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Format API responses consistently
   */
  static formatResponse(data) {
    return {
      success: data.success ?? true,
      data: data.data ?? data,
      message: data.message ?? 'Success',
      meta: data.meta ?? null
    };
  }

  /**
   * Modern error handling with user-friendly messages
   */
  static handleError(error) {
    const errorResponse = {
      message: 'An unexpected error occurred',
      code: 'UNKNOWN_ERROR',
      status: 500,
      details: null
    };

    if (error.response) {
      // Server responded with error status
      errorResponse.status = error.response.status;
      errorResponse.message = error.response.data?.message || this.getErrorMessage(error.response.status);
      errorResponse.code = error.response.data?.code || 'SERVER_ERROR';
      errorResponse.details = error.response.data?.errors || null;
    } else if (error.request) {
      // Network error
      errorResponse.message = 'Network connection failed';
      errorResponse.code = 'NETWORK_ERROR';
    } else {
      // Other error
      errorResponse.message = error.message || 'Request failed';
      errorResponse.code = 'REQUEST_ERROR';
    }

    return new Error(JSON.stringify(errorResponse));
  }

  /**
   * Get user-friendly error messages
   */
  static getErrorMessage(status) {
    const messages = {
      400: 'Invalid request. Please check your input.',
      401: 'Authentication required. Please log in.',
      403: 'Access denied. You don\'t have permission.',
      404: 'Resource not found.',
      422: 'Validation failed. Please check your input.',
      429: 'Too many requests. Please try again later.',
      500: 'Server error. Please try again later.',
      503: 'Service unavailable. Please try again later.'
    };
    return messages[status] || 'An error occurred';
  }

  // HTTP Methods
  static get(endpoint, options = {}) {
    return this.request('GET', endpoint, null, options);
  }

  static post(endpoint, data, options = {}) {
    return this.request('POST', endpoint, data, options);
  }

  static put(endpoint, data, options = {}) {
    return this.request('PUT', endpoint, data, options);
  }

  static patch(endpoint, data, options = {}) {
    return this.request('PATCH', endpoint, data, options);
  }

  static delete(endpoint, options = {}) {
    return this.request('DELETE', endpoint, null, options);
  }

  // File upload with progress
  static async uploadFile(endpoint, file, onProgress = null) {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiClient.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: onProgress
      });
      return this.formatResponse(response.data);
    } catch (error) {
      throw this.handleError(error);
    }
  }
}

export default ApiService;
