import { useState, useEffect } from 'react';
import axiosInstance from '../../api/axiosInstance';

const useDashboardStats = () => {
  const [stats, setStats] = useState({
    activePrograms: 0,
    pendingDistributions: 0,
    completedToday: 0,
    totalValue: 0,
    loading: true,
    error: null,
  });

  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      setStats(prev => ({ ...prev, loading: true, error: null }));
      
      // Fetch coordinator analytics data
      const analyticsResponse = await axiosInstance.get('/api/coordinator/analytics');
      const analyticsData = analyticsResponse.data;
      
      // Fetch subsidy programs for the coordinator
      const programsResponse = await axiosInstance.get('/api/subsidy-programs/');
      const programsData = programsResponse.data;
      
      // Calculate stats from real data
      const activePrograms = programsData.data?.filter(program => 
        program.status === 'ongoing' || program.status === 'pending'
      ).length || 0;
      
      // Get pending distributions (items with status 'pending')
      const pendingDistributions = programsData.data?.reduce((total, program) => {
        return total + (program.beneficiaries?.reduce((beneficiaryTotal, beneficiary) => {
          return beneficiaryTotal + (beneficiary.items?.filter(item => item.status === 'pending').length || 0);
        }, 0) || 0);
      }, 0) || 0;
      
      // Get completed today (items distributed today)
      const today = new Date().toISOString().split('T')[0];
      const completedToday = programsData.data?.reduce((total, program) => {
        return total + (program.beneficiaries?.reduce((beneficiaryTotal, beneficiary) => {
          return beneficiaryTotal + (beneficiary.items?.filter(item => {
            if (item.distributed_at) {
              const distributedDate = new Date(item.distributed_at).toISOString().split('T')[0];
              return distributedDate === today;
            }
            return false;
          }).length || 0);
        }, 0) || 0);
      }, 0) || 0;
      
      // Calculate total value of distributed items
      const totalValue = programsData.data?.reduce((total, program) => {
        return total + (program.beneficiaries?.reduce((beneficiaryTotal, beneficiary) => {
          return beneficiaryTotal + (beneficiary.items?.reduce((itemTotal, item) => {
            return itemTotal + (item.status === 'distributed' ? (item.total_value || 0) : 0);
          }, 0) || 0);
        }, 0) || 0);
      }, 0) || 0;
      
      setStats({
        activePrograms,
        pendingDistributions,
        completedToday,
        totalValue,
        loading: false,
        error: null,
      });
      
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      setStats(prev => ({
        ...prev,
        loading: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch dashboard statistics',
      }));
    }
  };

  const refreshStats = async () => {
    setRefreshing(true);
    await fetchStats();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    stats,
    refreshing,
    refreshStats,
    refetch: fetchStats,
  };
};

export default useDashboardStats;
