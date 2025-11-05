import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const AuthPageGuard = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  console.log('AuthPageGuard - Debug:', {
    isLoading,
    isAuthenticated,
    user: user?.role,
    hasToken: !!(localStorage.getItem('token') || sessionStorage.getItem('token')),
    hasUser: !!(localStorage.getItem('user') || sessionStorage.getItem('user'))
  });

  // Show loading state while auth is being checked
  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        {/* Loading spinner */}
      </div>
    );
  }

  // If user is already logged in, redirect to their dashboard
  if (isAuthenticated && user?.role) {
    console.log('AuthPageGuard - User already logged in, redirecting to dashboard');
    
    const dashboardRoute = (() => {
      switch (user.role) {
        case 'beneficiary':
          return '/beneficiary/dashboard';
        case 'coordinator':
          return '/coordinator/dashboard';
        case 'admin':
          return '/dashboards/Admin';
        default:
          return '/';
      }
    })();

    return <Navigate to={dashboardRoute} replace />;
  }

  // User is not logged in, allow access to auth pages
  return children;
};

export default AuthPageGuard;
