import { useState, useEffect } from 'react';
import { Card, Typography, Box, Chip, CircularProgress } from '@mui/material';
import axiosInstance from '../../../../api/axiosInstance';

function ExpiringItems() {
  const [expiringItems, setExpiringItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExpiringItems = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get('/api/inventory/batches', {
          params: {
            near_expiry: true,
            per_page: 5
          }
        });

        const batches = Array.isArray(response.data) 
          ? response.data 
          : response.data?.data || [];

        // Filter batches expiring in next 30 days
        const now = new Date();
        const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

        const expiring = batches
          .filter(batch => {
            if (!batch.expiry_date) return false;
            const expiryDate = new Date(batch.expiry_date);
            return expiryDate <= thirtyDaysFromNow && expiryDate > now;
          })
          .slice(0, 5)
          .map(batch => {
            const expiryDate = new Date(batch.expiry_date);
            const daysLeft = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
            return {
              id: batch.id,
              name: `${batch.inventory?.item_name || 'Unknown'} - Batch #${batch.batch_number}`,
              expiryDate: batch.expiry_date,
              daysLeft: daysLeft
            };
          });

        setExpiringItems(expiring);
      } catch (err) {
        console.error('Error fetching expiring items:', err);
        // If batches endpoint fails, try to get from items
        try {
          const itemsResponse = await axiosInstance.get('/api/inventory/items');
          const items = Array.isArray(itemsResponse.data) 
            ? itemsResponse.data 
            : itemsResponse.data?.data || [];

          const expiring = [];
          items.forEach(item => {
            if (item.batches && Array.isArray(item.batches)) {
              const now = new Date();
              const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
              item.batches.forEach(batch => {
                if (batch.expiry_date) {
                  const expiryDate = new Date(batch.expiry_date);
                  if (expiryDate <= thirtyDaysFromNow && expiryDate > now) {
                    const daysLeft = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
                    expiring.push({
                      id: batch.id,
                      name: `${item.item_name} - Batch #${batch.batch_number}`,
                      expiryDate: batch.expiry_date,
                      daysLeft: daysLeft
                    });
                  }
                }
              });
            }
          });
          setExpiringItems(expiring.slice(0, 5));
        } catch (err2) {
          console.error('Error fetching items with batches:', err2);
          setExpiringItems([]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExpiringItems();
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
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
      <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6" fontWeight="600" sx={{ fontSize: '1.125rem' }}>
          Expiring Soon
        </Typography>
        {expiringItems.length > 0 && (
          <Chip 
            label={`${expiringItems.length} items`}
            size="small"
            sx={{
              backgroundColor: '#fee2e2',
              color: '#991b1b',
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
      ) : expiringItems.length === 0 ? (
        <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>
          No items expiring soon
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {expiringItems.map((item) => (
            <Box
              key={item.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                p: 1.5,
                backgroundColor: '#fef2f2',
                borderRadius: 2,
                border: '1px solid',
                borderColor: '#fecaca'
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight="medium" sx={{ mb: 0.5, fontSize: '0.875rem' }}>
                  {item.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                  Expires: {formatDate(item.expiryDate)}
                </Typography>
              </Box>
              <Typography 
                variant="caption" 
                fontWeight="medium" 
                sx={{ 
                  color: '#b91c1c',
                  fontSize: '0.75rem'
                }}
              >
                {item.daysLeft} days
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Card>
  );
}

export default ExpiringItems;

