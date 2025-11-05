/* eslint-disable no-restricted-syntax */
/* eslint-disable no-unused-vars */
import { useState, useEffect, useCallback, useRef } from 'react';
import axiosInstance from '../../../api/axiosInstance';

// API Endpoints
const SERVICE_CATALOGS_ENDPOINT = '/api/service-catalogs';
const SERVICE_EVENTS_ENDPOINT = '/api/service-events';
const BENEFICIARIES_ENDPOINT = '/api/rsbsa/coordinator-beneficiaries/my-beneficiaries';
const INVENTORY_STOCKS_ENDPOINT = '/api/service-inventory/available-stocks';

// Helper to extract array from response
const extractDataArray = (responseData) => {
  if (Array.isArray(responseData)) return responseData;
  if (responseData && typeof responseData === 'object') {
    const keys = ['data', 'events', 'results', 'items', 'records', 'beneficiaries', 'stocks', 'catalogs'];
    for (const key of keys) {
      if (Array.isArray(responseData[key])) return responseData[key];
    }
    if (responseData.data && Array.isArray(responseData.data.data)) return responseData.data.data;
  }
  return [];
};

// Service Events
export const useServiceEvents = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchEvents = useCallback(async (customFilters = {}) => {
    console.log('🔄 [useServiceEvents] Starting to fetch events...');
    console.log('🔍 [useServiceEvents] Filters:', customFilters);
    
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get(SERVICE_EVENTS_ENDPOINT, { 
        params: customFilters 
      });
      
      console.log('📡 [useServiceEvents] Raw API Response:', response);
      console.log('📊 [useServiceEvents] Response Data Structure:', response.data);
      
      // Handle paginated response
      let extracted;
      if (response.data.data && Array.isArray(response.data.data)) {
        extracted = response.data.data;
        console.log('📋 [useServiceEvents] Extracted from paginated response:', extracted);
      } else {
        extracted = extractDataArray(response.data);
        console.log('📋 [useServiceEvents] Extracted from helper function:', extracted);
      }
      
      // Log each event's structure
      if (extracted.length > 0) {
        console.log('🎯 [useServiceEvents] First Event Structure:', extracted[0]);
        console.log('👥 [useServiceEvents] Beneficiaries in first event:', {
          beneficiaries: extracted[0].beneficiaries,
          beneficiaries_count: extracted[0].beneficiaries_count,
          beneficiariesLength: extracted[0].beneficiaries?.length
        });
        console.log('📦 [useServiceEvents] Stocks in first event:', {
          stocks: extracted[0].stocks,
          stocks_count: extracted[0].stocks_count,
          stocksLength: extracted[0].stocks?.length
        });
      }
      
      console.log(`✅ [useServiceEvents] Successfully fetched ${extracted.length} events`);
      setData(extracted);
      return extracted;
    } catch (err) {
      console.error('❌ [useServiceEvents] Error fetching events:', err);
      console.error('📄 [useServiceEvents] Error response:', err.response);
      const msg = err.response?.data?.message || 'Failed to fetch events';
      setError(msg);
      setData([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      if (mounted) {
        console.log('🚀 [useServiceEvents] Initial fetch triggered');
        await fetchEvents();
      }
    };
    fetchData();
    return () => {
      mounted = false;
      console.log('🛑 [useServiceEvents] Component unmounted');
    };
  }, [fetchEvents]);

  const refresh = useCallback(() => {
    console.log('🔄 [useServiceEvents] Manual refresh triggered');
    return fetchEvents();
  }, [fetchEvents]);
  
  return { data, loading, error, refresh, fetchEvents };
};

// Service Catalogs
export const useServiceCatalogs = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCatalogs = useCallback(async (customFilters = {}) => {
    console.log('🔄 [useServiceCatalogs] Starting to fetch catalogs...');
    console.log('🔍 [useServiceCatalogs] Filters:', customFilters);
    
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get(SERVICE_CATALOGS_ENDPOINT, { 
        params: customFilters 
      });
      
      console.log('📡 [useServiceCatalogs] Raw API Response:', response);
      console.log('📊 [useServiceCatalogs] Response Data:', response.data);
      
      const extracted = extractDataArray(response.data);
      console.log(`✅ [useServiceCatalogs] Successfully fetched ${extracted.length} catalogs`);
      
      if (extracted.length > 0) {
        console.log('🎯 [useServiceCatalogs] First Catalog Structure:', extracted[0]);
      }
      
      setData(extracted);
      return extracted;
    } catch (err) {
      console.error('❌ [useServiceCatalogs] Error fetching catalogs:', err);
      const msg = err.response?.data?.message || 'Failed to fetch catalogs';
      setError(msg);
      setData([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      if (mounted) {
        console.log('🚀 [useServiceCatalogs] Initial fetch triggered');
        await fetchCatalogs();
      }
    };
    fetchData();
    return () => {
      mounted = false;
      console.log('🛑 [useServiceCatalogs] Component unmounted');
    };
  }, [fetchCatalogs]);

  const refresh = useCallback(() => {
    console.log('🔄 [useServiceCatalogs] Manual refresh triggered');
    return fetchCatalogs();
  }, [fetchCatalogs]);
  
  return { data, loading, error, refresh, fetchCatalogs };
};

// Beneficiaries
export const useBeneficiaries = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const isMounted = useRef(true);

  const fetchBeneficiaries = useCallback(async (customFilters = {}) => {
    if (!isMounted.current) return [];
    
    console.log('🔄 [useBeneficiaries] Starting to fetch beneficiaries...');
    console.log('🔍 [useBeneficiaries] Filters:', customFilters);
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await axiosInstance.get(BENEFICIARIES_ENDPOINT, { 
        params: customFilters 
      });
      
      console.log('📡 [useBeneficiaries] Raw API Response:', response);
      console.log('📊 [useBeneficiaries] Response Data:', response.data);
      
      const extracted = extractDataArray(response.data);
      
      if (isMounted.current) {
        // ✅ ENHANCED: Transform beneficiaries and ensure proper ID mapping
        const transformed = extracted.map(ben => {
          const firstName = ben.user?.fname || ben.fname || '';
          const lastName = ben.user?.lname || ben.lname || '';
          const fullName = `${firstName} ${lastName}`.trim();
          
          const displayName = fullName || ben.name || `Beneficiary #${ben.id}`;
          
          return {
            ...ben,
            // ✅ Preserve original ID for frontend use
            beneficiary_detail_id: ben.id,
            // ✅ This will be sent to backend and converted to enrollment_id
            beneficiary_id: ben.id,
            displayName,
            displayLabel: `${displayName}${ben.streetPurokBarangay ? ` - ${ben.streetPurokBarangay}` : ''}`
          };
        });
        
        console.log(`✅ [useBeneficiaries] Successfully fetched ${transformed.length} beneficiaries`);
        if (transformed.length > 0) {
          console.log('🎯 [useBeneficiaries] First Beneficiary Structure:', transformed[0]);
          console.log('🔑 [useBeneficiaries] ID Mapping:', {
            id: transformed[0].id,
            beneficiary_id: transformed[0].beneficiary_id,
            beneficiary_detail_id: transformed[0].beneficiary_detail_id
          });
        }
        
        setData(transformed);
        return transformed;
      }
      return [];
    } catch (err) {
      if (isMounted.current) {
        console.error('❌ [useBeneficiaries] Error fetching beneficiaries:', err);
        const msg = err.response?.data?.message || 'Failed to fetch beneficiaries';
        setError(msg);
        setData([]);
      }
      return [];
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      console.log('🛑 [useBeneficiaries] Component unmounted');
    };
  }, []);

  const refresh = useCallback(() => {
    console.log('🔄 [useBeneficiaries] Manual refresh triggered');
    return fetchBeneficiaries();
  }, [fetchBeneficiaries]);
  
  const getBeneficiaryById = useCallback((beneficiaryId) => {
    const found = data.find(ben => 
      ben.id === beneficiaryId || 
      ben.beneficiary_id === beneficiaryId ||
      ben.beneficiary_detail_id === beneficiaryId
    );
    console.log(`🔍 [useBeneficiaries] Looking for beneficiary ID ${beneficiaryId}:`, found);
    return found;
  }, [data]);
  
  return { 
    data, 
    loading, 
    error, 
    refresh, 
    fetchBeneficiaries,
    getBeneficiaryById 
  };
};

// ✅ ENHANCED: Inventory Stocks for Service Events
export const useInventoryStocks = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const isMounted = useRef(true);

  const fetchStocks = useCallback(async (customFilters = {}) => {
    if (!isMounted.current) return [];
    
    console.log('🔄 [useInventoryStocks] Starting to fetch inventory stocks...');
    console.log('🔍 [useInventoryStocks] Filters:', customFilters);
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await axiosInstance.get(INVENTORY_STOCKS_ENDPOINT, { 
        params: customFilters 
      });
      
      console.log('📡 [useInventoryStocks] Raw API Response:', response);
      console.log('📊 [useInventoryStocks] Response Data:', response.data);
      
      // ✅ Response is already an array from backend
      const stocks = Array.isArray(response.data) ? response.data : [];
      
      if (isMounted.current) {
        // ✅ ENHANCED: Ensure inventory_id is always set correctly
        const transformed = stocks.map(stock => {
          // Determine the correct inventory_id
          const inventoryId = stock.inventory_id || stock.id;
          
          return {
            ...stock,
            // ✅ CRITICAL: Ensure these are set correctly for the modal
            id: stock.id || inventoryId,
            inventory_id: inventoryId, // This is what the backend expects
            
            // Basic info
            item_name: stock.item_name,
            unit: stock.unit || 'pcs',
            unit_cost: parseFloat(stock.unit_cost || stock.unit_value || 0),
            unit_value: parseFloat(stock.unit_value || stock.unit_cost || 0),
            
            // Stock availability
            quantity_available: parseFloat(stock.quantity_available || stock.available || 0),
            available: parseFloat(stock.available || stock.quantity_available || 0),
            available_stock: parseFloat(stock.available_stock || stock.available || 0),
            current_stock: parseFloat(stock.current_stock || stock.available || 0),
            on_hand: parseFloat(stock.on_hand || 0),
            reserved: parseFloat(stock.reserved || 0),
            
            // Additional info
            item_type: stock.item_type,
            assistance_category: stock.assistance_category,
            batch_number: stock.batch_number,
            expiry_date: stock.expiry_date,
            description: stock.description,
            
            // Display label
            displayLabel: stock.displayLabel || `${stock.item_name} (${stock.available || 0} ${stock.unit || 'pcs'} available)`,
            displayName: stock.item_name
          };
        });
        
        console.log(`✅ [useInventoryStocks] Successfully fetched ${transformed.length} stocks with availability`);
        if (transformed.length > 0) {
          console.log('🎯 [useInventoryStocks] First Stock Structure:', transformed[0]);
          console.log('📝 [useInventoryStocks] Inventory ID mapping:', {
            id: transformed[0].id,
            inventory_id: transformed[0].inventory_id,
            item_name: transformed[0].item_name
          });
        }
        
        setData(transformed);
        return transformed;
      }
      return [];
    } catch (err) {
      if (isMounted.current) {
        console.error('❌ [useInventoryStocks] Error fetching stocks:', err);
        console.error('📄 [useInventoryStocks] Error response:', err.response);
        const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to fetch stocks';
        setError(msg);
        setData([]);
      }
      return [];
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      console.log('🛑 [useInventoryStocks] Component unmounted');
    };
  }, []);

  const refresh = useCallback(() => {
    console.log('🔄 [useInventoryStocks] Manual refresh triggered');
    return fetchStocks();
  }, [fetchStocks]);
  
  const getStockById = useCallback((stockId) => {
    const found = data.find(stock => 
      stock.id === stockId || 
      stock.inventory_id === stockId || 
      stock.stock_id === stockId
    );
    console.log(`🔍 [useInventoryStocks] Looking for stock ID ${stockId}:`, found);
    return found;
  }, [data]);
  
  const checkAvailability = useCallback((stockId, requestedQuantity) => {
    const stock = getStockById(stockId);
    if (!stock) {
      console.log(`❌ [useInventoryStocks] Stock ${stockId} not found for availability check`);
      return { 
        available: false, 
        message: 'Stock not found' 
      };
    }
    
    const requested = parseFloat(requestedQuantity) || 0;
    const available = parseFloat(stock.quantity_available || stock.available || 0);
    
    console.log(`🔍 [useInventoryStocks] Availability check for stock ${stockId}:`, {
      item_name: stock.item_name,
      inventory_id: stock.inventory_id,
      requested,
      available,
      on_hand: stock.on_hand,
      reserved: stock.reserved,
      canFulfill: requested <= available
    });
    
    if (requested > available) {
      return {
        available: false,
        message: `Only ${available} ${stock.unit} available (${stock.on_hand} on hand, ${stock.reserved} reserved)`,
        maxAvailable: available,
        details: {
          on_hand: stock.on_hand,
          reserved: stock.reserved,
          available: available
        }
      };
    }
    
    return { 
      available: true, 
      maxAvailable: available,
      details: {
        on_hand: stock.on_hand,
        reserved: stock.reserved,
        available: available
      }
    };
  }, [getStockById]);
  
  const calculateTotalCost = useCallback((selectedItems) => {
    const total = selectedItems.reduce((sum, item) => {
      const quantity = parseFloat(item.quantity_used || item.quantity) || 0;
      const cost = parseFloat(item.unit_cost || item.unit_value) || 0;
      return sum + (quantity * cost);
    }, 0);
    
    console.log('💰 [useInventoryStocks] Total cost calculation:', {
      items: selectedItems.length,
      itemDetails: selectedItems.map(i => ({
        item: i.item_name,
        inventory_id: i.inventory_id,
        qty: i.quantity_used || i.quantity,
        cost: i.unit_cost || i.unit_value,
        subtotal: (parseFloat(i.quantity_used || i.quantity) || 0) * (parseFloat(i.unit_cost || i.unit_value) || 0)
      })),
      total: total.toFixed(2)
    });
    
    return total;
  }, []);
    
  return { 
    data, 
    loading, 
    error, 
    refresh, 
    fetchStocks,
    getStockById,
    checkAvailability,
    calculateTotalCost
  };
};

// Create Event
export const useCreateServiceEvent = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createEvent = useCallback(async (data) => {
    console.log('🔄 [useCreateServiceEvent] Starting to create event...');
    console.log('📝 [useCreateServiceEvent] Event data:', data);
    
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.post(SERVICE_EVENTS_ENDPOINT, data);
      
      console.log('📡 [useCreateServiceEvent] Create response:', response);
      console.log('✅ [useCreateServiceEvent] Event created successfully:', response.data);
      
      return response.data.data || response.data;
    } catch (err) {
      console.error('❌ [useCreateServiceEvent] Error creating event:', err);
      console.error('📄 [useCreateServiceEvent] Error response:', err.response);
      const msg = err.response?.data?.errors || err.response?.data?.message || 'Failed to create event';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { createEvent, loading, error };
};

// ✅ FIXED: Create Beneficiary with proper ID handling
export const useCreateBeneficiary = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createBeneficiary = useCallback(async (eventId, data) => {
    console.log('🔄 [useCreateBeneficiary] Starting to create beneficiary...');
    console.log('🎯 [useCreateBeneficiary] Event ID:', eventId);
    console.log('📝 [useCreateBeneficiary] Beneficiary data (raw):', data);
    
    setLoading(true);
    setError(null);
    try {
      // ✅ CRITICAL: Ensure we're sending the beneficiary_detail_id as beneficiary_id
      // The backend controller will convert it to enrollment_id
      const payload = {
        ...data,
        // Use beneficiary_id (which is actually beneficiary_detail_id from frontend)
        beneficiary_id: data.beneficiary_id || data.beneficiary_detail_id || data.id
      };
      
      // Clean up any potential conflicting fields
      delete payload.beneficiary_detail_id;
      delete payload.enrollment_id;
      delete payload.id; // Remove generic id to avoid confusion
      
      console.log('📤 [useCreateBeneficiary] Sending payload to backend:', payload);
      console.log('🔑 [useCreateBeneficiary] beneficiary_id being sent:', payload.beneficiary_id);
      
      const response = await axiosInstance.post(
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/beneficiaries`, 
        payload
      );
      
      console.log('📡 [useCreateBeneficiary] Create response:', response);
      console.log('✅ [useCreateBeneficiary] Beneficiary created successfully:', response.data);
      
      return response.data.data || response.data;
    } catch (err) {
      console.error('❌ [useCreateBeneficiary] Error creating beneficiary:', err);
      console.error('📄 [useCreateBeneficiary] Error response:', err.response);
      console.error('📝 [useCreateBeneficiary] Error details:', err.response?.data);
      
      const msg = err.response?.data?.error || 
                  err.response?.data?.message || 
                  err.response?.data?.errors || 
                  'Failed to add beneficiary';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteBeneficiary = useCallback(async (eventId, beneficiaryId) => {
    console.log('🔄 [useCreateBeneficiary] Starting to delete beneficiary...');
    console.log('🎯 [useCreateBeneficiary] Event ID:', eventId, 'Beneficiary ID:', beneficiaryId);
    
    setLoading(true);
    setError(null);
    try {
      await axiosInstance.delete(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/beneficiaries/${beneficiaryId}`);
      console.log('✅ [useCreateBeneficiary] Beneficiary deleted successfully');
      return true;
    } catch (err) {
      console.error('❌ [useCreateBeneficiary] Error deleting beneficiary:', err);
      const msg = err.response?.data?.message || 'Failed to delete beneficiary';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { createBeneficiary, deleteBeneficiary, loading, error };
};

// ✅ ENHANCED: Create/Delete Service Event Stock
export const useCreateServiceEventStock = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createStock = useCallback(async (eventId, data) => {
    console.log('🔄 [useCreateServiceEventStock] Starting to create stock...');
    console.log('🎯 [useCreateServiceEventStock] Event ID:', eventId);
    console.log('📝 [useCreateServiceEventStock] Stock data:', data);
    
    // ✅ Validate that we have inventory_id
    if (!data.inventory_id) {
      const errorMsg = 'inventory_id is required but was not provided';
      console.error('❌ [useCreateServiceEventStock]', errorMsg);
      console.error('📝 [useCreateServiceEventStock] Received data:', data);
      setError(errorMsg);
      throw new Error(errorMsg);
    }
    
    console.log('✅ [useCreateServiceEventStock] Validated inventory_id:', data.inventory_id);
    
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.post(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/stocks`, data);
      
      console.log('📡 [useCreateServiceEventStock] Create response:', response);
      console.log('✅ [useCreateServiceEventStock] Stock created successfully:', response.data);
      
      return response.data.data || response.data;
    } catch (err) {
      console.error('❌ [useCreateServiceEventStock] Error creating stock:', err);
      console.error('📄 [useCreateServiceEventStock] Error response:', err.response);
      
      // ✅ Better error handling for insufficient stock
      if (err.response?.status === 422 && err.response?.data?.details) {
        const details = err.response.data.details;
        const detailedMsg = `Insufficient stock: ${details.item_name || 'Item'} - ` +
          `Available: ${details.available} ${details.unit || ''}, ` +
          `Requested: ${details.requested}, ` +
          `Shortage: ${details.shortage}`;
        setError(detailedMsg);
        throw new Error(detailedMsg);
      }
      
      const msg = err.response?.data?.error || err.response?.data?.message || 'Failed to link stock';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteStock = useCallback(async (eventId, movementId) => {
    console.log('🔄 [useCreateServiceEventStock] Starting to delete stock...');
    console.log('🎯 [useCreateServiceEventStock] Event ID:', eventId, 'Movement ID:', movementId);
    
    setLoading(true);
    setError(null);
    try {
      await axiosInstance.delete(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/stocks/${movementId}`);
      console.log('✅ [useCreateServiceEventStock] Stock deleted successfully');
      return true;
    } catch (err) {
      console.error('❌ [useCreateServiceEventStock] Error deleting stock:', err);
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to unlink stock';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { createStock, deleteStock, loading, error };
};

// Create Service Catalog
export const useCreateServiceCatalog = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createCatalog = useCallback(async (data) => {
    console.log('🔄 [useCreateServiceCatalog] Starting to create catalog...');
    console.log('📝 [useCreateServiceCatalog] Catalog data:', data);
    
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.post(SERVICE_CATALOGS_ENDPOINT, data);
      
      console.log('📡 [useCreateServiceCatalog] Create response:', response);
      console.log('✅ [useCreateServiceCatalog] Catalog created successfully:', response.data);
      
      return response.data.data || response.data;
    } catch (err) {
      console.error('❌ [useCreateServiceCatalog] Error creating catalog:', err);
      console.error('📄 [useCreateServiceCatalog] Error response:', err.response);
      const msg = err.response?.data?.errors || err.response?.data?.message || 'Failed to create catalog';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { createCatalog, loading, error };
};