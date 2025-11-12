// src/hooks/useInventory.js
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import axiosInstance from "../../../api/axiosInstance";

export const useInventory = () => {
  const [inventoryOptions, setInventoryOptions] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState(null);
  
  // ✅ NEW: Store batch metadata (summary info from getAvailableBatches)
  const [batchSummaries, setBatchSummaries] = useState({});

  const isMounted = useRef(true);

  // ═══════════════════════════════════════════════════════════
  // ✅ COMPUTE BATCHES BY INVENTORY (Still useful for quick access)
  // ═══════════════════════════════════════════════════════════
  const batchesByInventory = useMemo(() => {
    const result = {};
    inventoryOptions.forEach((item) => {
      result[item.id] = item.batches || [];
    });
    return result;
  }, [inventoryOptions]);

  // ═══════════════════════════════════════════════════════════
  // ✅ FETCH ALL INVENTORY ITEMS (Using SubsidyProgramController)
  // Builds inventory list by aggregating batch data from all available inventories
  // ═══════════════════════════════════════════════════════════
  const fetchInventoryItems = useCallback(async () => {
    if (!isMounted.current) return;

    console.log(
      "%c[useInventory] 🚀 Fetching inventory items from SubsidyProgramController...",
      "color: cyan; font-weight: bold;"
    );

    setInventoryLoading(true);
    setInventoryError(null);

    try {
      // ✅ First, get all inventory IDs (we still need a source for this)
      // Options: 
      // 1. Use a minimal endpoint that just returns inventory IDs and names
      // 2. Or fetch batch data for all known inventories
      // For now, let's fetch from the available-inventories endpoint
      const inventoriesUrl = "/api/subsidy-programs/available-inventories";
      console.log(`[useInventory] GET → ${inventoriesUrl}`);
      
      const inventoriesResponse = await axiosInstance.get(inventoriesUrl);
      const inventoryList = Array.isArray(inventoriesResponse.data)
        ? inventoriesResponse.data
        : inventoriesResponse.data?.data || [];

      console.log(`[useInventory] ✅ Found ${inventoryList.length} inventory items`);

      if (!Array.isArray(inventoryList) || inventoryList.length === 0) {
        console.warn("[useInventory] No inventory items found");
        setInventoryOptions([]);
        return;
      }

      // ✅ Now fetch batch data for each inventory using SubsidyProgramController
      const inventoryPromises = inventoryList.map(async (item) => {
        try {
          const batchUrl = `/api/subsidy-programs/inventory/${item.id}/available-batches`;
          console.log(`[useInventory] Fetching batches for inventory ${item.id}...`);
          
          const batchResponse = await axiosInstance.get(batchUrl);
          const { batches, summary } = batchResponse.data;

          // ✅ Transform batches
          const transformedBatches = (batches || []).map(batch => ({
            id: batch.id,
            batch_number: batch.batch_number,
            current_balance: parseFloat(batch.current_balance || 0),
            available_balance: parseFloat(batch.current_balance || 0),
            unit_cost: parseFloat(batch.unit_cost || 0),
            expiry_date: batch.expiry_date,
            date_received: batch.date_received,
            is_expired: batch.is_expired || false,
            source: batch.source,
            location_id: batch.inventory_location_id || batch.location?.id,
            location_name: batch.location?.name || "Unknown",
            inventory_id: batch.inventory_id || item.id,
            days_until_expiry: batch.days_until_expiry,
          }));

          // ✅ Calculate stock from batch data
          // NOTE: summary.total_available already accounts for pending allocations
          // from SubsidyProgramController, so no need to subtract reserved again
          const totalAvailable = summary?.total_available || 0;
          const available = Math.max(0, totalAvailable);
          
          // Get the current_stock from batches (before any allocations)
          const currentStock = transformedBatches.reduce(
            (sum, batch) => sum + batch.current_balance,
            0
          );
          
          // Reserved is the difference between current stock and available
          const reserved = Math.max(0, currentStock - totalAvailable);

          // ✅ Store batch summary
          setBatchSummaries(prev => ({
            ...prev,
            [item.id]: summary || {
              total_batches: transformedBatches.length,
              total_available: totalAvailable,
              expiring_soon: 0,
            }
          }));

          return {
            id: item.id,
            item_name: item.item_name,
            item_code: item.item_code,
            unit: item.unit_of_measure || "",
            unit_of_measure: item.unit_of_measure || "",
            item_type: item.item_type || "raw_material",
            category: item.category || "general",
            assistance_category: item.assistance_category || "aid",

            // ✅ Stock values (calculated from batches)
            available,
            available_stock: available,
            current_stock: currentStock,
            on_hand: currentStock,
            reserved,

            // ✅ Batch information (from SubsidyProgramController)
            batch_count: transformedBatches.length,
            has_available_batches: transformedBatches.length > 0,
            batches: transformedBatches,

            // ✅ Tracking
            is_trackable_stock: item.is_trackable_stock !== false,

            // ✅ Total value (calculated from batches)
            total_value: transformedBatches.reduce(
              (sum, batch) => sum + (batch.current_balance * batch.unit_cost),
              0
            ),
          };
        } catch (error) {
          console.error(`[useInventory] ❌ Failed to fetch batches for inventory ${item.id}:`, error);
          
          // ✅ Return item with no batches on error
          return {
            id: item.id,
            item_name: item.item_name,
            item_code: item.item_code,
            unit: item.unit_of_measure || "",
            unit_of_measure: item.unit_of_measure || "",
            item_type: item.item_type || "raw_material",
            category: item.category || "general",
            assistance_category: item.assistance_category || "aid",
            available: 0,
            available_stock: 0,
            current_stock: 0,
            on_hand: 0,
            reserved: 0,
            batch_count: 0,
            has_available_batches: false,
            batches: [],
            is_trackable_stock: item.is_trackable_stock !== false,
            total_value: 0,
          };
        }
      });

      const transformedInventory = await Promise.all(inventoryPromises);

      if (isMounted.current) {
        console.log(
          `[useInventory] ✅ Loaded ${transformedInventory.length} inventory items with batches from SubsidyProgramController`
        );
        setInventoryOptions(transformedInventory);
      }
    } catch (error) {
      if (!isMounted.current) return;
      console.error("[useInventory] ❌ Error fetching inventory:", error);

      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to load inventory items";

      setInventoryError(message);
      setInventoryOptions([]);
    } finally {
      if (isMounted.current) {
        setInventoryLoading(false);
        console.log("[useInventory] ✅ Inventory fetch complete");
      }
    }
  }, []);

  // ═══════════════════════════════════════════════════════════
  // ✅ NEW: FETCH AVAILABLE BATCHES FROM SUBSIDY PROGRAM CONTROLLER
  // This is the ACCURATE source for allocation-ready batches
  // ═══════════════════════════════════════════════════════════
  const fetchAvailableBatches = useCallback(async (inventoryId) => {
    if (!inventoryId) return null;

    console.log(
      `%c[useInventory] 🎯 Fetching allocation-ready batches for inventory ${inventoryId}...`,
      "color: lime; font-weight: bold;"
    );

    try {
      const url = `/api/subsidy-programs/inventory/${inventoryId}/available-batches`;
      console.log(`[useInventory] GET → ${url}`);

      const response = await axiosInstance.get(url);
      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Failed to fetch batches");
      }

      const { batches, summary } = data;

      console.log(`[useInventory] ✅ Loaded ${batches.length} batches for inventory ${inventoryId}`);
      console.log(`[useInventory] 📊 Summary:`, summary);

      // ✅ Transform batches from SubsidyProgramController format
      const transformedBatches = batches.map(batch => ({
        id: batch.id,
        batch_number: batch.batch_number,
        current_balance: parseFloat(batch.current_balance || 0),
        available_balance: parseFloat(batch.current_balance || 0),
        unit_cost: parseFloat(batch.unit_cost || 0),
        expiry_date: batch.expiry_date,
        date_received: batch.date_received,
        is_expired: batch.is_expired || false,
        source: batch.source,
        location_id: batch.inventory_location_id || batch.location?.id,
        location_name: batch.location?.name || "Unknown",
        inventory_id: batch.inventory_id || inventoryId,
        days_until_expiry: batch.days_until_expiry,
      }));

      // ✅ Update inventory item with batches
      if (isMounted.current) {
        const totalAvailable = summary?.total_available || 0;
        
        setInventoryOptions(prev =>
          prev.map(inv => {
            if (inv.id === inventoryId) {
              const currentStock = transformedBatches.reduce(
                (sum, batch) => sum + batch.current_balance,
                0
              );
              const reserved = Math.max(0, currentStock - totalAvailable);
              
              return {
                ...inv,
                batches: transformedBatches,
                batch_count: transformedBatches.length,
                has_available_batches: transformedBatches.length > 0,
                available: totalAvailable,
                available_stock: totalAvailable,
                current_stock: currentStock,
                on_hand: currentStock,
                reserved,
              };
            }
            return inv;
          })
        );

        // ✅ Store batch summary metadata
        setBatchSummaries(prev => ({
          ...prev,
          [inventoryId]: summary,
        }));
      }

      return {
        batches: transformedBatches,
        summary,
      };
    } catch (error) {
      console.error(`[useInventory] ❌ Error fetching batches for inventory ${inventoryId}:`, error);
      
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to load available batches";

      throw new Error(message);
    }
  }, []);

  // ═══════════════════════════════════════════════════════════
  // ✅ GET INVENTORY ITEM BY ID (cached lookup)
  // ═══════════════════════════════════════════════════════════
  const getInventoryById = useCallback(
    (inventoryId) => {
      return inventoryOptions.find((item) => item.id === inventoryId);
    },
    [inventoryOptions]
  );

  // ═══════════════════════════════════════════════════════════
  // ✅ GET BATCHES FOR SPECIFIC INVENTORY
  // Now with on-demand loading from SubsidyProgramController
  // ═══════════════════════════════════════════════════════════
  const getBatchesForInventory = useCallback(
    async (inventoryId, forceRefresh = false) => {
      const item = getInventoryById(inventoryId);
      
      if (!item) {
        console.warn(`[useInventory] Inventory ${inventoryId} not found`);
        return [];
      }

      // ✅ Return cached batches if available and not forcing refresh
      if (item.batches?.length > 0 && !forceRefresh) {
        console.log(`[useInventory] 📦 Returning ${item.batches.length} cached batches for inventory ${inventoryId}`);
        return item.batches;
      }

      // ✅ Fetch fresh batches from SubsidyProgramController
      try {
        const result = await fetchAvailableBatches(inventoryId);
        return result?.batches || [];
      } catch (error) {
        console.error(`[useInventory] Failed to load batches for inventory ${inventoryId}:`, error);
        return [];
      }
    },
    [getInventoryById, fetchAvailableBatches]
  );

  // ═══════════════════════════════════════════════════════════
  // ✅ GET BATCH SUMMARY FOR INVENTORY
  // Returns allocation-specific metadata
  // ═══════════════════════════════════════════════════════════
  const getBatchSummary = useCallback(
    (inventoryId) => {
      return batchSummaries[inventoryId] || {
        total_batches: 0,
        total_available: 0,
        expiring_soon: 0,
      };
    },
    [batchSummaries]
  );

  // ═══════════════════════════════════════════════════════════
  // ✅ CHECK IF ITEM HAS SUFFICIENT STOCK
  // ═══════════════════════════════════════════════════════════
  const hasAvailableStock = useCallback(
    (inventoryId, requiredQuantity = 0) => {
      const item = getInventoryById(inventoryId);
      if (!item) return false;
      return item.available >= requiredQuantity;
    },
    [getInventoryById]
  );

  // ═══════════════════════════════════════════════════════════
  // ✅ REFRESH A SINGLE INVENTORY ITEM
  // Re-fetch item batches from SubsidyProgramController only
  // ═══════════════════════════════════════════════════════════
  const refreshInventoryItem = useCallback(async (inventoryId) => {
    if (!inventoryId) return;

    console.log(`[useInventory] 🔄 Refreshing inventory item ${inventoryId} from SubsidyProgramController...`);
    
    try {
      // ✅ Refresh batches from SubsidyProgramController
      const batchData = await fetchAvailableBatches(inventoryId);

      if (!batchData || !isMounted.current) return;

      const { batches, summary } = batchData;

      // ✅ Calculate stock from batch data
      const totalAvailable = summary?.total_available || 0;
      const currentStock = batches.reduce(
        (sum, batch) => sum + batch.current_balance,
        0
      );
      const reserved = Math.max(0, currentStock - totalAvailable);

      setInventoryOptions((prev) =>
        prev.map((inv) =>
          inv.id === inventoryId
            ? {
                ...inv,
                available: totalAvailable,
                available_stock: totalAvailable,
                current_stock: currentStock,
                on_hand: currentStock,
                reserved,
                batch_count: batches.length,
                batches: batches,
                has_available_batches: batches.length > 0,
                total_value: batches.reduce(
                  (sum, batch) => sum + (batch.current_balance * batch.unit_cost),
                  0
                ),
              }
            : inv
        )
      );

      console.log(`[useInventory] ✅ Refreshed inventory item ${inventoryId} from SubsidyProgramController`);
    } catch (error) {
      console.error(`[useInventory] ❌ Failed to refresh inventory ${inventoryId}:`, error);
    }
  }, [fetchAvailableBatches]);

  // ═══════════════════════════════════════════════════════════
  // ✅ PRELOAD BATCHES FOR MULTIPLE INVENTORIES
  // Useful when entering program creation flow
  // ═══════════════════════════════════════════════════════════
  const preloadBatches = useCallback(async (inventoryIds) => {
    if (!Array.isArray(inventoryIds) || inventoryIds.length === 0) return;

    console.log(`[useInventory] 🔄 Preloading batches for ${inventoryIds.length} inventories...`);

    const promises = inventoryIds.map(id => 
      fetchAvailableBatches(id).catch(error => {
        console.error(`[useInventory] Failed to preload batches for ${id}:`, error);
        return null;
      })
    );

    await Promise.all(promises);
    console.log(`[useInventory] ✅ Batch preloading complete`);
  }, [fetchAvailableBatches]);

  // ═══════════════════════════════════════════════════════════
  // ✅ AUTO-FETCH INVENTORY ON MOUNT
  // ═══════════════════════════════════════════════════════════
  useEffect(() => {
    console.log(
      "%c[useInventory] Component mounted → Fetching initial inventory",
      "color: green; font-weight: bold;"
    );
    isMounted.current = true;
    fetchInventoryItems();

    return () => {
      console.log(
        "%c[useInventory] Component unmounted → Cleanup",
        "color: red; font-weight: bold;"
      );
      isMounted.current = false;
    };
  }, [fetchInventoryItems]);

  // ═══════════════════════════════════════════════════════════
  // ✅ RETURN HOOK STATE AND ACTIONS
  // ═══════════════════════════════════════════════════════════
  console.log("[useInventory] Hook state snapshot:", {
    inventoryCount: inventoryOptions.length,
    inventoryLoading,
    inventoryError,
    batchesTracked: Object.keys(batchesByInventory).length,
    summariesCached: Object.keys(batchSummaries).length,
    sampleInventory: inventoryOptions[0],
  });

  return {
    // Inventory data
    inventoryOptions,
    inventoryLoading,
    inventoryError,

    // Inventory actions
    fetchInventoryItems,
    refreshInventory: fetchInventoryItems,
    refreshInventoryItem,

    // ✅ NEW: Batch-specific actions (SubsidyProgramController)
    fetchAvailableBatches,
    preloadBatches,
    getBatchSummary,

    // Batch data access
    batchesByInventory,
    getBatchesForInventory,

    // Utilities
    getInventoryById,
    hasAvailableStock,
  };
};