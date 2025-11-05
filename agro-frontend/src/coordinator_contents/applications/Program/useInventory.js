
import { useState, useRef, useCallback, useEffect } from 'react';
import axiosInstance from '../../../api/axiosInstance';

export const useInventory = () => {
  const [inventoryOptions, setInventoryOptions] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState(null);
  const isMounted = useRef(true);

  const fetchInventoryItems = useCallback(async () => {
    if (!isMounted.current) return;

    console.log('[useInventory] Fetching inventory items...');
    setInventoryLoading(true);
    setInventoryError(null);

    try {
      const response = await axiosInstance.get('/api/inventory/items');
      console.log('[useInventory] API response (raw):', response.data);

      // ✅ FIX: Backend returns { data: [...] }, so access response.data.data
      const inventoryData = response.data?.data || response.data;
      
      if (isMounted.current && Array.isArray(inventoryData)) {
        const transformedInventory = inventoryData.map(item => {
          const onHand = parseFloat(item.on_hand) || 0;
          const reserved = parseFloat(item.reserved) || 0;
          const available = Math.max(0, onHand - reserved); 

          // ✅ FIX: Map unit_of_measure to unit for frontend compatibility
          // ✅ Note: Inventory doesn't have assistance_category, default to 'aid'
          const transformed = {
            id: item.id,
            item_name: item.item_name,
            unit: item.unit_of_measure || item.unit || '', // Map unit_of_measure to unit
            unit_of_measure: item.unit_of_measure || item.unit || '',
            item_type: item.item_type,
            category: item.category,
            assistance_category: item.assistance_category || 'aid', // Default to 'aid' if not set
            is_trackable_stock: item.is_trackable_stock,
            on_hand: onHand,
            reserved: reserved,
            available: available,
            available_stock: available,
            current_stock: available
          };

          console.log(
            `[useInventory] Item ${item.item_name} (ID: ${item.id}) → On hand: ${onHand}, Reserved: ${reserved}, Available: ${available}`
          );

          return transformed;
        });

        console.log('[useInventory] Transformed inventory list:', transformedInventory);
        setInventoryOptions(transformedInventory);
      } else if (isMounted.current) {
        console.warn('[useInventory] Unexpected response shape:', response.data);
        setInventoryOptions([]);
      }
    } catch (error) {
      if (!isMounted.current) return;
      console.error('[useInventory] Error fetching inventory items:', error);
      setInventoryError('Failed to load inventory items');
      setInventoryOptions([]);
    } finally {
      if (isMounted.current) setInventoryLoading(false);
    }
  }, []);

  // ✅ Hook manages its own lifecycle with isMounted ref
  // No need for manual reset - component unmounts and remounts handle cleanup
  useEffect(() => {
    isMounted.current = true;
    fetchInventoryItems();
    return () => {
      isMounted.current = false;
    };
  }, [fetchInventoryItems]);

  return {
    inventoryOptions,
    inventoryLoading,
    inventoryError,
    fetchInventoryItems,
    refreshInventory: fetchInventoryItems
  };
};