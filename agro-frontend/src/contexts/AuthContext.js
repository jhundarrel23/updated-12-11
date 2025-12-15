/* eslint-disable no-unused-vars */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext();

// Role-based dashboard routes
const ROLE_DASHBOARDS = {
  admin: '/dashboards/Admin',
  coordinator: '/coordinator/dashboard',
  beneficiary: '/beneficiary/dashboard',
};

// Public routes that don't require authentication
const PUBLIC_ROUTES = [
  '/',
  '/admin-login',
  '/coordinator-login',
  '/beneficiary-login',
  '/register',
  '/beneficiary-register',
  '/coordinator/force-reset-password',
  '/coordinator/reset-password',
  '/beneficiary-password-reset',
  '/status/404',
  '/status/500',
  '/status/maintenance',
  '/status/coming-soon'
];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionId, setSessionId] = useState(null);
  
  const navigate = useNavigate();

  // Generate unique session ID
  const generateSessionId = () => {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  // Clear all authentication data
  const clearAuthData = useCallback(() => {
    // Clear localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('sessionId');
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    
    // Clear sessionStorage
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('sessionId');
    sessionStorage.removeItem('authToken');
    sessionStorage.removeItem('userData');
    
    // Clear axios default headers
    if (window.axiosInstance) {
      delete window.axiosInstance.defaults.headers.common['Authorization'];
    }
  }, []);

  // Get stored authentication data
  const getStoredAuth = useCallback(() => {
    try {
      // Check localStorage first, then sessionStorage
      let storedToken = localStorage.getItem('token') || sessionStorage.getItem('token');
      let storedUser = localStorage.getItem('user') || sessionStorage.getItem('user');
      let storedSessionId = localStorage.getItem('sessionId') || sessionStorage.getItem('sessionId');

      if (storedToken && storedUser) {
        const userData = JSON.parse(storedUser);
        return {
          token: storedToken,
          user: userData,
          sessionId: storedSessionId
        };
      }
      return { token: null, user: null, sessionId: null };
    } catch (error) {
      console.error('Error parsing stored auth data:', error);
      clearAuthData();
      return { token: null, user: null, sessionId: null };
    }
  }, [clearAuthData]);

  // ✅ FIXED Login function
  const login = useCallback((userData, authToken, rememberMe = false) => {
    const newSessionId = generateSessionId();
    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;
    
    // Clear the OTHER storage (the one we're NOT using)
    otherStorage.removeItem('token');
    otherStorage.removeItem('user');
    otherStorage.removeItem('sessionId');
    otherStorage.removeItem('authToken');
    otherStorage.removeItem('userData');
    
    // Store in the CORRECT storage based on rememberMe
    storage.setItem('token', authToken);
    storage.setItem('user', JSON.stringify(userData));
    storage.setItem('sessionId', newSessionId);

    // Set axios default headers
    if (window.axiosInstance) {
      window.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    }

    // Update state
    setUser(userData);
    setToken(authToken);
    setSessionId(newSessionId);

    // Check for password reset requirement
    const needsPasswordReset = userData.must_reset_password || userData.force_password_reset;
    
    if (userData.role === 'coordinator' && needsPasswordReset) {
      navigate('/coordinator/force-reset-password', { replace: true });
      return;
    }

    // Redirect to appropriate dashboard
    const dashboardRoute = ROLE_DASHBOARDS[userData.role];
    if (dashboardRoute) {
      navigate(dashboardRoute, { replace: true });
    }
  }, [navigate]);

  // Logout function
  const logout = useCallback(() => {
    // Get user role before clearing data
    const currentUser = user;
    const userRole = currentUser?.role;
    
    clearAuthData();
    setUser(null);
    setToken(null);
    setSessionId(null);
    
    // Redirect to appropriate login page based on user role
    const loginRoute = (() => {
      switch (userRole) {
        case 'admin':
          return '/admin-login';
        case 'coordinator':
          return '/coordinator-login';
        case 'beneficiary':
          return '/beneficiary-login';
        default:
          return '/'; // fallback to home page
      }
    })();
    
    navigate(loginRoute, { replace: true });
  }, [navigate, clearAuthData, user]);

  // Initialize authentication state
  useEffect(() => {
    const initializeAuth = () => {
      const storedAuth = getStoredAuth();
      
      if (storedAuth.token && storedAuth.user) {
        setUser(storedAuth.user);
        setToken(storedAuth.token);
        setSessionId(storedAuth.sessionId);
        
        // Set axios headers
        if (window.axiosInstance) {
          window.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${storedAuth.token}`;
        }
      }
      
      setIsLoading(false);
    };

    initializeAuth();
  }, [getStoredAuth]);



  const value = {
    user,
    token,
    isLoading,
    sessionId,
    login,
    logout,
    isAuthenticated: !!user,
    clearAuthData
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;