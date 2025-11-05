import PropTypes from 'prop-types';
import { Box } from '@mui/material';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const BaseLayout = ({ children }) => {
  const { isLoading } = useAuth();

  // Show loading state while auth is being checked
  if (isLoading) {
    return (
      <Box
        sx={{
          flex: 1,
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {/* Loading spinner or skeleton */}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flex: 1,
        height: '100%',
      }}
    >
      {children || <Outlet />}
    </Box>
  );
};

BaseLayout.propTypes = {
  children: PropTypes.node,
};

export default BaseLayout;