/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Alert
} from '@mui/material';
import PackageIcon from '@mui/icons-material/Inventory';
import WarningIcon from '@mui/icons-material/Warning';
import ScheduleIcon from '@mui/icons-material/Schedule';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import axiosInstance from '../../../api/axiosInstance';
import StatsCard from './components/StatsCard';
import QuickActions from './components/QuickActions';
import RecentActivity from './components/RecentActivity';
import LowStockAlert from './components/LowStockAlert';
import ExpiringItems from './components/ExpiringItems';
import PropTypes from 'prop-types';

function Dashboard({ onTabChange }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalItems: 0,
    lowStock: 0,
    expiringItems: 0,
    totalValue: 0
  });

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch inventory items
      const itemsResponse = await axiosInstance.get('/api/inventory/items');
      const items = Array.isArray(itemsResponse.data) 
        ? itemsResponse.data 
        : itemsResponse.data.data || [];

      // Calculate stats
      const totalItems = items.length;
      const lowStockCount = items.filter(item => {
        const available = item?.available ?? item?.available_stock ?? item?.current_stock ?? item?.on_hand ?? 0;
        return available > 0 && available < 50;
      }).length;
      
      const expiringCount = items.filter(item => {
        // Check if item has batches with expiry dates
        if (item.batches && Array.isArray(item.batches)) {
          const now = new Date();
          const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          return item.batches.some(batch => {
            if (!batch.expiry_date) return false;
            const expiryDate = new Date(batch.expiry_date);
            return expiryDate <= thirtyDaysFromNow && expiryDate > now;
          });
        }
        return false;
      }).length;

      const totalValue = items.reduce((sum, item) => {
        return sum + (parseFloat(item.total_value) || 0);
      }, 0);

      setStats({
        totalItems,
        lowStock: lowStockCount,
        expiringItems: expiringCount,
        totalValue
      });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Total Items"
            value={stats.totalItems}
            icon={<PackageIcon />}
            color="blue"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Low Stock Alert"
            value={stats.lowStock}
            icon={<WarningIcon />}
            color="yellow"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Expiring Soon"
            value={stats.expiringItems}
            icon={<ScheduleIcon />}
            color="red"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Total Value"
            value={`₱${stats.totalValue.toLocaleString(undefined, { 
              minimumFractionDigits: 2, 
              maximumFractionDigits: 2 
            })}`}
            icon={<AttachMoneyIcon />}
            color="green"
          />
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ mb: 3 }}>
        <QuickActions onTabChange={onTabChange} />
      </Box>

      {/* Recent Activity and Alerts */}
      <Grid container spacing={3}>
        <Grid item xs={12} lg={6}>
          <RecentActivity />
        </Grid>
        <Grid item xs={12} lg={6}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <LowStockAlert />
            <ExpiringItems />
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}

Dashboard.propTypes = {
  onTabChange: PropTypes.func
};

export default Dashboard;

