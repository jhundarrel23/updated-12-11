import React from 'react';
import { Box, Tooltip } from '@mui/material';
import NotificationBell from './NotificationBell';

const HeaderNotification = () => {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <Tooltip title="Notifications">
        <NotificationBell />
      </Tooltip>
    </Box>
  );
};

export default HeaderNotification;
