import { Card, Box, Typography } from '@mui/material';
import PropTypes from 'prop-types';

function StatsCard({ title, value, icon, color = 'primary' }) {
  // Match sample-inventory color scheme: blue, yellow, red, green
  const colorMap = {
    blue: { bg: '#dbeafe', color: '#2563eb' },      // bg-blue-100 text-blue-600
    yellow: { bg: '#fef3c7', color: '#f59e0b' },   // bg-yellow-100 text-yellow-600
    red: { bg: '#fee2e2', color: '#ef4444' },       // bg-red-100 text-red-600
    green: { bg: '#d1fae5', color: '#10b981' },   // bg-green-100 text-green-600
    // Material-UI defaults for backward compatibility
    primary: { bg: '#e3f2fd', color: '#1976d2' },
    warning: { bg: '#fff3e0', color: '#ed6c02' },
    error: { bg: '#ffebee', color: '#d32f2f' },
    success: { bg: '#e8f5e9', color: '#2e7d32' }
  };

  const colors = colorMap[color] || colorMap.primary;

  return (
    <Card 
      sx={{ 
        borderRadius: 2, 
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid',
        borderColor: 'grey.200',
        p: 3,
        transition: 'all 0.2s',
        '&:hover': {
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          transform: 'translateY(-2px)'
        }
      }}
    >
      <Box display="flex" alignItems="flex-start" justifyContent="space-between">
        <Box flex={1}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontSize: '0.875rem' }}>
            {title}
          </Typography>
          <Typography 
            variant="h4" 
            fontWeight="bold" 
            color="text.primary"
            sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }}
          >
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            backgroundColor: colors.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ml: 2,
            flexShrink: 0
          }}
        >
          <Box sx={{ color: colors.color, fontSize: '1.25rem' }}>{icon}</Box>
        </Box>
      </Box>
    </Card>
  );
}

StatsCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  icon: PropTypes.node.isRequired,
  color: PropTypes.oneOf(['primary', 'warning', 'error', 'success'])
};

export default StatsCard;

