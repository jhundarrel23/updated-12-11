import { Typography } from '@mui/material';
import { useState, useEffect } from 'react';

function PageHeader() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Try sessionStorage first
    let userData = sessionStorage.getItem('user');
    
    // If not in sessionStorage, try localStorage
    if (!userData) {
      userData = localStorage.getItem('user');
    }

    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  const fullName = user 
    ? `${user.fname} ${user.lname}`.trim() 
    : 'User';

  return (
    <>
      <Typography variant="h3" component="h3" gutterBottom>
        User Settings
      </Typography>
      <Typography variant="subtitle2">
        {fullName}, manage your account settings here.
      </Typography>
    </>
  );
}

export default PageHeader;