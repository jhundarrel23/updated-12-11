import { useState, useEffect } from 'react';
import { Card, Typography, Box, Chip, CircularProgress } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import axiosInstance from '../../../../api/axiosInstance';

function LowStockAlert() {
  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLowStockItems = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get('/api/inventory/items');
        
        const items = Array.isArray(response.data) 
          ? response.data 
          : response.data?.data || [];

        // Filter low stock items (available < 50)
        const lowStock = items
          .filter(item => {
            const available = item?.available ?? item?.available_stock ?? item?.current_stock ?? item?.on_hand ?? 0;
            return available > 0 && available < 50;
          })
          .slice(0, 5)
          .map(item => {
            const available = item?.available ?? item?.available_stock ?? item?.current_stock ?? item?.on_hand ?? 0;
            return {
              id: item.id,
              name: item.item_name,
              current: available,
              minimum: 50,
              unit: item.unit_of_measure || 'units'
            };
          });

        setLowStockItems(lowStock);
      } catch (err) {
        console.error('Error fetching low stock items:', err);
        setLowStockItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLowStockItems();
  }, []);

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
      <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6" fontWeight="600" sx={{ fontSize: '1.125rem' }}>
          Low Stock Alert
        </Typography>
        {lowStockItems.length > 0 && (
          <Chip 
            label={`${lowStockItems.length} items`}
            size="small"
            sx={{
              backgroundColor: '#fef3c7',
              color: '#92400e',
              fontWeight: 500,
              fontSize: '0.75rem',
              height: '24px'
            }}
          />
        )}
      </Box>
      {loading ? (
        <Box display="flex" justifyContent="center" py={2}>
          <CircularProgress size={24} />
        </Box>
      ) : lowStockItems.length === 0 ? (
        <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>
          No low stock items
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {lowStockItems.map((item) => (
            <Box
              key={item.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                p: 1.5,
                backgroundColor: '#fffbeb',
                borderRadius: 2,
                border: '1px solid',
                borderColor: '#fde68a'
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight="medium" sx={{ mb: 0.5, fontSize: '0.875rem' }}>
                  {item.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                  {item.current} {item.unit} remaining
                </Typography>
              </Box>
              <WarningAmberIcon sx={{ color: '#f59e0b', ml: 1, fontSize: '1.25rem' }} />
            </Box>
          ))}
        </Box>
      )}
    </Card>
  );
}

export default LowStockAlert;

