/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
import { Card, CardContent, Typography, Box, CircularProgress, Chip } from '@mui/material';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import axiosInstance from '../../../../api/axiosInstance';

function RecentActivity() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecentActivity = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get('/api/inventory/stocks', {
          params: {
            per_page: 20,
            sort_by: 'created_at',
            sort_order: 'desc',
            movement_type: 'stock_in,stock_out'
          }
        });

        const data = Array.isArray(response.data) 
          ? response.data 
          : response.data?.data || [];

        // Filter out initial stocks and transfers
        const filtered = data.filter(stock => {
          // Only include stock_in and stock_out
          if (!['stock_in', 'stock_out'].includes(stock.movement_type)) {
            return false;
          }
          
          // Exclude transfers
          if (stock.transaction_type === 'transfer') {
            return false;
          }
          
          // Exclude initial stocks (check remarks or transaction_type)
          const remarks = (stock.remarks || '').toLowerCase();
          if (
            stock.transaction_type === 'initial' ||
            remarks.includes('initial stock') ||
            remarks.includes('initial setup') ||
            remarks.includes('seed data')
          ) {
            return false;
          }
          
          return true;
        });

        // Transform to activity format - match sample-inventory structure
        const transformed = filtered.slice(0, 5).map(stock => {
          // Match sample-inventory icon names: arrow-down-circle, arrow-up-circle, truck
          const typeIcons = {
            stock_in: <ArrowDownwardIcon />,
            stock_out: <ArrowUpwardIcon />,
            distribution: <LocalShippingIcon />
          };

          // Match sample-inventory badge classes: badge-success, badge-warning, badge-info
          const statusBadgeClasses = {
            completed: { color: 'success', bg: '#d1fae5', text: '#065f46' },
            pending: { color: 'warning', bg: '#fef3c7', text: '#92400e' },
            approved: { color: 'info', bg: '#dbeafe', text: '#1e40af' }
          };

          // Format time - match sample-inventory format
          const timeAgo = stock.created_at 
            ? formatTimeAgo(new Date(stock.created_at))
            : 'Recently';

          const badgeStyle = statusBadgeClasses[stock.status] || statusBadgeClasses.pending;

          const itemName = stock.inventory?.name || stock.inventory?.item_name || 'Unknown Item';
          const transactedBy =
            stock.transacted_by?.name ||
            stock.transactor?.name ||
            stock.transacted_by_user?.name ||
            'System';

          return {
            id: stock.id,
            type: stock.movement_type,
            item: itemName,
            quantity: stock.quantity,
            user: transactedBy,
            time: timeAgo,
            status: stock.status,
            icon: typeIcons[stock.movement_type] || typeIcons.stock_in,
            badgeStyle: badgeStyle
          };
        });

        setActivities(transformed);
      } catch (err) {
        console.error('Error fetching recent activity:', err);
        setActivities([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentActivity();
  }, []);

  const formatTimeAgo = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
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
        Recent Activity
      </Typography>
      {loading ? (
        <Box display="flex" justifyContent="center" py={3}>
          <CircularProgress size={24} />
        </Box>
      ) : activities.length === 0 ? (
        <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
          No recent activity
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {activities.map((activity) => (
            <Box
              key={activity.id}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 2,
                p: 2,
                borderRadius: 2,
                backgroundColor: 'grey.50',
                transition: 'background-color 0.2s',
                '&:hover': {
                  backgroundColor: 'grey.100'
                }
              }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: 'grey.100',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Box sx={{ color: 'text.secondary', fontSize: '1.125rem' }}>{activity.icon}</Box>
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight="medium" sx={{ mb: 0.5, fontSize: '0.875rem' }}>
                  {activity.item}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5, fontSize: '0.75rem' }}>
                  Qty: {activity.quantity} • By {activity.user}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem', color: 'grey.400' }}>
                  {activity.time}
                </Typography>
              </Box>
              <Chip
                label={activity.status}
                size="small"
                sx={{
                  textTransform: 'capitalize',
                  backgroundColor: activity.badgeStyle.bg,
                  color: activity.badgeStyle.text,
                  fontWeight: 500,
                  fontSize: '0.75rem',
                  height: '24px'
                }}
              />
            </Box>
          ))}
        </Box>
      )}
    </Card>
  );
}

export default RecentActivity;

