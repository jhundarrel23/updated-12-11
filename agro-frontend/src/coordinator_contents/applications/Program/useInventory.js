// src/hooks/useInventory.js
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import axiosInstance from "../../../api/axiosInstance";

export const useInventory = () => {
  const [inventoryOptions, setInventoryOptions] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState(null);

  const isMounted = useRef(true);

  // ═══════════════════════════════════════════════════════════
  // ✅ COMPUTE BATCHES BY INVENTORY (just a lookup helper)
  // ═══════════════════════════════════════════════════════════
  const batchesByInventory = useMemo(() => {
    const result = {};
    inventoryOptions.forEach((item) => {
      result[item.id] = item.batches || [];
    });
    return result;
  }, [inventoryOptions]);

  // ═══════════════════════════════════════════════════════════
  // ✅ FETCH ALL INVENTORY ITEMS - SIMPLIFIED (TRUST BACKEND!)
  // ═══════════════════════════════════════════════════════════
  const fetchInventoryItems = useCallback(async () => {
    if (!isMounted.current) return;

    console.log("[useInventory] 🚀 Fetching inventory items...");

    setInventoryLoading(true);
    setInventoryError(null);

    try {
      const response = await axiosInstance.get("/api/subsidy-programs/available-inventories");
      const inventoryList = Array.isArray(response.data)
        ? response.data
        : response.data?.data || [];

      console.log(`[useInventory] ✅ Loaded ${inventoryList.length} inventory items`);

      if (!Array.isArray(inventoryList) || inventoryList.length === 0) {
        console.warn("[useInventory] No inventory items found");
        setInventoryOptions([]);
        return;
      }

      // ✅ Fetch batches for each inventory
      const inventoryPromises = inventoryList.map(async (item) => {
        try {
          const batchResponse = await axiosInstance.get(
            `/api/subsidy-programs/inventory/${item.id}/available-batches`
          );
          
          const { batches = [], summary = {} } = batchResponse.data;

          console.log(`[useInventory] 📦 ${item.item_name}:`, {
            batches: batches.length,
            available: summary.total_available || 0
          });

          // ✅ TRUST BACKEND - Just store what it sends!
          return {
            id: item.id,
            item_name: item.item_name,
            item_code: item.item_code,
            unit: item.unit_of_measure || "",
            unit_of_measure: item.unit_of_measure || "",
            
            // ✅ BACKEND VALUES - No recalculation!
            available: summary.total_available || 0,
            current_stock: summary.total_current_balance || 0,
            reserved: summary.total_reserved || 0,
            locked: summary.total_locked || 0,
            
            // ✅ Just store batch data as-is
            batches: batches.map(b => ({
              id: b.id,
              batch_number: b.batch_number,
              current_balance: parseFloat(b.current_balance || 0),
              available_quantity: parseFloat(b.available_quantity || 0),
              reserved_quantity: parseFloat(b.reserved_quantity || 0),
              locked_quantity: parseFloat(b.locked_quantity || 0),
              unit_cost: parseFloat(b.unit_cost || 0),
              expiry_date: b.expiry_date,
              is_expired: b.is_expired || false,
              is_locked: b.is_locked || false,
              is_reserved: b.is_reserved || false,
              location_name: b.location?.name || "Unknown",
            })),
            
            batch_count: batches.length,
          };
        } catch (error) {
          console.error(`[useInventory] ❌ Failed to fetch batches for ${item.id}:`, error);
          
          return {
            id: item.id,
            item_name: item.item_name,
            item_code: item.item_code,
            unit: item.unit_of_measure || "",
            available: 0,
            current_stock: 0,
            reserved: 0,
            locked: 0,
            batches: [],
            batch_count: 0,
          };
        }
      });

      const transformedInventory = await Promise.all(inventoryPromises);

      if (isMounted.current) {
        console.log(`[useInventory] ✅ Loaded ${transformedInventory.length} items`);
        setInventoryOptions(transformedInventory);
      }
    } catch (error) {
      if (!isMounted.current) return;
      
      console.error("[useInventory] ❌ Error:", error);
      
      const message = error.response?.data?.message || error.message || "Failed to load inventory";
      setInventoryError(message);
      setInventoryOptions([]);
    } finally {
      if (isMounted.current) {
        setInventoryLoading(false);
      }
    }
  }, []);

  // ═══════════════════════════════════════════════════════════
  // ✅ REFRESH SINGLE INVENTORY ITEM
  // ═══════════════════════════════════════════════════════════
  const refreshInventoryItem = useCallback(async (inventoryId) => {
    if (!inventoryId) return;

    console.log(`[useInventory] 🔄 Refreshing inventory ${inventoryId}...`);
    
    try {
      const response = await axiosInstance.get(
        `/api/subsidy-programs/inventory/${inventoryId}/available-batches`
      );
      
      const { batches = [], summary = {} } = response.data;

      if (!isMounted.current) return;

      setInventoryOptions((prev) =>
        prev.map((inv) =>
          inv.id === inventoryId
            ? {
                ...inv,
                available: summary.total_available || 0,
                current_stock: summary.total_current_balance || 0,
                reserved: summary.total_reserved || 0,
                locked: summary.total_locked || 0,
                batches: batches.map(b => ({
                  id: b.id,
                  batch_number: b.batch_number,
                  current_balance: parseFloat(b.current_balance || 0),
                  available_quantity: parseFloat(b.available_quantity || 0),
                  reserved_quantity: parseFloat(b.reserved_quantity || 0),
                  locked_quantity: parseFloat(b.locked_quantity || 0),
                  unit_cost: parseFloat(b.unit_cost || 0),
                  expiry_date: b.expiry_date,
                  is_expired: b.is_expired || false,
                  is_locked: b.is_locked || false,
                  is_reserved: b.is_reserved || false,
                  location_name: b.location?.name || "Unknown",
                })),
                batch_count: batches.length,
              }
            : inv
        )
      );

      console.log(`[useInventory] ✅ Refreshed inventory ${inventoryId}`);
    } catch (error) {
      console.error(`[useInventory] ❌ Failed to refresh:`, error);
    }
  }, []);

  // ═══════════════════════════════════════════════════════════
  // ✅ SIMPLE HELPER METHODS (NO CALCULATIONS!)
  // ═══════════════════════════════════════════════════════════
  const getInventoryById = useCallback(
    (inventoryId) => {
      return inventoryOptions.find((item) => item.id === inventoryId);
    },
    [inventoryOptions]
  );

  const getBatchesForInventory = useCallback(
    (inventoryId) => {
      return batchesByInventory[inventoryId] || [];
    },
    [batchesByInventory]
  );

  // ✅ Simple check - just compare numbers
  const hasAvailableStock = useCallback(
    (inventoryId, requiredQuantity = 0) => {
      const item = getInventoryById(inventoryId);
      if (!item) return false;
      return item.available >= requiredQuantity;
    },
    [getInventoryById]
  );

  // ═══════════════════════════════════════════════════════════
  // ✅ MOUNT/UNMOUNT
  // ═══════════════════════════════════════════════════════════
  useEffect(() => {
    console.log("[useInventory] Component mounted");
    isMounted.current = true;
    fetchInventoryItems();

    return () => {
      console.log("[useInventory] Component unmounted");
      isMounted.current = false;
    };
  }, [fetchInventoryItems]);

  // ═══════════════════════════════════════════════════════════
  // ✅ RETURN API
  // ═══════════════════════════════════════════════════════════
  return {
    // State
    inventoryOptions,
    inventoryLoading,
    inventoryError,
    batchesByInventory,
    
    // Actions
    refreshInventory: fetchInventoryItems,
    refreshInventoryItem,
    
    // Helpers
    getInventoryById,
    getBatchesForInventory,
    hasAvailableStock,
  };
};