// ProtectedRoute.js
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const location = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();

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

  console.log('ProtectedRoute - Debug:', {
    currentPath: location.pathname,
    isAuthenticated,
    userRole: user?.role,
    allowedRoles
  });

  // Not logged in - redirect to appropriate login page
  if (!isAuthenticated || !user?.role) {
    console.log('ProtectedRoute - No auth, redirecting to login');
    
    // Determine login page based on current URL path
    let loginRoute = '/beneficiary-login'; // default fallback
    
    if (location.pathname.includes('/dashboards') || location.pathname.includes('/management')) {
      loginRoute = '/admin-login';
    } else if (location.pathname.includes('/coordinator')) {
      loginRoute = '/coordinator-login';
    } else if (location.pathname.includes('/beneficiary')) {
      loginRoute = '/beneficiary-login';
    }
    
    console.log('ProtectedRoute - Redirecting to:', loginRoute);
    return <Navigate to={loginRoute} replace state={{ from: location }} />;
  }

  // Role not allowed for this route
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    console.log('ProtectedRoute - Role not allowed:', user.role, 'allowed:', allowedRoles);
    
    // Redirect to appropriate dashboard based on user's actual role
    const dashboardRoute = (() => {
      switch (user.role) {
        case 'beneficiary':
          return '/beneficiary/dashboard';
        case 'coordinator':
          return '/coordinator/dashboard';
        case 'admin':
          return '/dashboards/Admin'; // Based on your router config
        default:
          console.warn('Unknown user role:', user.role);
          return '/status/404';
      }
    })();

    console.log('ProtectedRoute - Redirecting to dashboard:', dashboardRoute);
    return <Navigate to={dashboardRoute} replace />;
  }

  console.log('ProtectedRoute - Access granted for:', user.role);
  // User is authenticated and has correct role
  return children;
};

export default ProtectedRoute;