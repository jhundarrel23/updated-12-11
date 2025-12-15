/* eslint-disable no-restricted-globals */
import { useState, useCallback } from 'react';
import axiosInstance from '../../../../api/axiosInstance';

/**
 * Hook to fetch damaged items for a specific program
 * Optional filters:
 *  - beneficiary_name
 *  - rsbsa_number
 *  - only_pending_return (boolean)
 */
const useProgramDamagedItems = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDamagedItems = useCallback(async (programId, params = {}) => {
    if (!programId) {
      setItems([]);
      return { success: false, error: 'Program ID is required' };
    }

    setLoading(true);
    setError(null);

    try {
      const response = await axiosInstance.get(
        `/api/stock-room/programs/${programId}/damaged-items`,
        { params }
      );

      const data = Array.isArray(response.data?.data)
        ? response.data.data
        : [];

      setItems(data);

      return {
        success: true,
        data,
        count: response.data?.count ?? data.length,
      };
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to fetch damaged items';

      console.error('Error fetching program damaged items:', err);
      setError(message);
      setItems([]);

      return {
        success: false,
        error: message,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    items,
    loading,
    error,
    fetchDamagedItems,
  };
};

export default useProgramDamagedItems;


