import { Card, Typography, Grid, Button, Box } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import DescriptionIcon from '@mui/icons-material/Description';
import PropTypes from 'prop-types';

function QuickActions({ onTabChange }) {
  // Match sample-inventory: package-plus, package-minus, truck, file-text
  const actions = [
    { 
      icon: <AddCircleOutlineIcon />, 
      label: 'Stock In', 
      color: 'blue',
      onClick: () => {
        // Switch to Inventory List tab (tab index 1)
        if (onTabChange) onTabChange(1);
        console.log('Stock In clicked');
      }
    },
    { 
      icon: <RemoveCircleOutlineIcon />, 
      label: 'Stock Out', 
      color: 'red',
      onClick: () => {
        // Switch to Inventory List tab (tab index 1)
        if (onTabChange) onTabChange(1);
        console.log('Stock Out clicked');
      }
    },
    { 
      icon: <LocalShippingIcon />, 
      label: 'Distribution', 
      color: 'purple',
      onClick: () => {
        // Distribution tracking - disabled for now
        console.log('Distribution clicked - Feature coming soon');
      }
    },
    { 
      icon: <DescriptionIcon />, 
      label: 'View Reports', 
      color: 'green',
      onClick: () => {
        // Switch to Reports tab (tab index 4)
        if (onTabChange) onTabChange(4);
        console.log('View Reports clicked');
      }
    }
  ];

  const colorStyles = {
    blue: {
      hoverBg: '#eff6ff',
      hoverBorder: '#2563eb',
      hoverColor: '#2563eb'
    },
    red: {
      hoverBg: '#fef2f2',
      hoverBorder: '#ef4444',
      hoverColor: '#ef4444'
    },
    purple: {
      hoverBg: '#faf5ff',
      hoverBorder: '#9333ea',
      hoverColor: '#9333ea'
    },
    green: {
      hoverBg: '#f0fdf4',
      hoverBorder: '#10b981',
      hoverColor: '#10b981'
    }
  };

  return (
    <Card 
      sx={{ 
        borderRadius: 2, 
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid',
        borderColor: 'grey.200',
        p: 3
      }}
    >
      <Typography variant="h6" fontWeight="600" sx={{ mb: 3, fontSize: '1.125rem' }}>
        Quick Actions
      </Typography>
      <Grid container spacing={2}>
        {actions.map((action, index) => {
          const styles = colorStyles[action.color] || colorStyles.blue;
          return (
            <Grid item xs={6} sm={3} key={index}>
              <Button
                fullWidth
                variant="outlined"
                onClick={action.onClick}
                sx={{
                  p: 2,
                  borderColor: 'grey.300',
                  border: '1px solid',
                  color: 'text.primary',
                  textTransform: 'none',
                  fontWeight: 500,
                  borderRadius: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  '&:hover': {
                    borderColor: styles.hoverBorder,
                    backgroundColor: styles.hoverBg,
                    color: styles.hoverColor,
                    '& .action-icon': {
                      backgroundColor: styles.hoverBorder,
                      color: 'white'
                    }
                  },
                  transition: 'all 0.2s'
                }}
              >
                <Box
                  className="action-icon"
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'grey.100',
                    color: 'text.secondary',
                    transition: 'all 0.2s',
                    '& svg': {
                      fontSize: '1.25rem'
                    }
                  }}
                >
                  {action.icon}
                </Box>
                <Typography variant="body2" fontWeight="medium">
                  {action.label}
                </Typography>
              </Button>
            </Grid>
          );
        })}
      </Grid>
    </Card>
  );
}

QuickActions.propTypes = {
  onTabChange: PropTypes.func
};

export default QuickActions;

