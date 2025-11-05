import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import PageHeader from './ServiceEventsPageHeader';
import PageTitleWrapper from 'src/components/PageTitleWrapper';
import { Grid, Container, CircularProgress, Box, Alert, Button } from '@mui/material';
import Footer from 'src/components/Footer';
import ServiceEvents from './ServiceEvents';
import { History } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Custom hook for user management
const useUser = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadUser = () => {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          console.log('Logged-in user:', parsedUser);
        } else {
          console.log('No user found in localStorage');
          setError('Please log in to access this page');
        }
      } catch (error) {
        console.error('Failed to parse user from localStorage', error);
        setError('Failed to load user data. Please log in again.');
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    loadUser();

    // Listen for storage changes (e.g., login/logout in another tab)
    const handleStorageChange = (e) => {
      if (e.key === 'user') {
        loadUser();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return { user, loading, error, setUser };
};

function ServiceEventsManagement() {
  const { user, loading, error } = useUser();
  const navigate = useNavigate();

  // Show loading spinner while checking user authentication
  if (loading) {
    return (
      <Box 
        display="flex" 
        justifyContent="center" 
        alignItems="center" 
        minHeight="70vh"
        flexDirection="column"
        gap={2}
      >
        <CircularProgress size={40} sx={{ color: '#1976d2' }} />
        <Box sx={{ color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>
          Loading user data...
        </Box>
      </Box>
    );
  }

  // Show error if user data couldn't be loaded
  if (error && !user) {
    return (
      <Container maxWidth="lg">
        <Box 
          display="flex" 
          justifyContent="center" 
          alignItems="center" 
          minHeight="50vh"
        >
          <Alert 
            severity="warning" 
            sx={{ 
              maxWidth: 400,
              borderRadius: 2,
              '& .MuiAlert-message': { fontSize: '0.875rem' }
            }}
          >
            {error}
          </Alert>
        </Box>
      </Container>
    );
  }

  const handleViewHistory = () => {
    // Navigate to service history page
    // Route: /management/services-history (as defined in routes.js)
    navigate('/management/services-history');
  };

  return (
    <>
      <Helmet>
        <title>Service Events Management</title>
      </Helmet>
      
      <PageTitleWrapper>
        <Box 
          display="flex" 
          justifyContent="space-between" 
          alignItems="center"
          flexWrap="wrap"
          gap={2}
        >
          <PageHeader user={user} />
          
          {/* View History Button */}
          <Button
            variant="outlined"
            startIcon={<History size={18} />}
            onClick={handleViewHistory}
            sx={{
              borderColor: '#1976d2',
              color: '#1976d2',
              fontWeight: 600,
              textTransform: 'none',
              px: 3,
              py: 1,
              borderRadius: 2,
              borderWidth: 1.5,
              '&:hover': {
                borderColor: '#1565c0',
                bgcolor: 'rgba(25, 118, 210, 0.08)',
                borderWidth: 1.5,
                transform: 'translateY(-1px)',
                boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)'
              },
              transition: 'all 0.2s ease-in-out'
            }}
          >
            View History
          </Button>
        </Box>
      </PageTitleWrapper>
      
      <Container maxWidth="xl">
        {error && user && (
          <Box mb={2}>
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              {error}
            </Alert>
          </Box>
        )}
        
        <Grid
          container
          direction="row"
          justifyContent="center"
          alignItems="stretch"
          spacing={3}
          sx={{ mb: 4 }}
        >
          <Grid item xs={12}>
            <ServiceEvents user={user} />
          </Grid>
        </Grid>
      </Container>
      
      <Footer />
    </>
  );
}

export default ServiceEventsManagement;