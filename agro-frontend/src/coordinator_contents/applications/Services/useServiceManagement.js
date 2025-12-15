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
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get(SERVICE_EVENTS_ENDPOINT, { 
        params: customFilters 
      });
      // Handle paginated response
      let extracted;
      if (response.data.data && Array.isArray(response.data.data)) {
        extracted = response.data.data;
      } else {
        extracted = extractDataArray(response.data);
      }
      
      // Log each event's structure
      if (extracted.length > 0) {
        console.debug('[useServiceEvents] Sample event payload:', extracted[0]);
      }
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
        await fetchEvents();
      }
    };
    fetchData();
    return () => {
      mounted = false;
    };
  }, [fetchEvents]);

  const refresh = useCallback(() => {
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
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get(SERVICE_CATALOGS_ENDPOINT, { 
        params: customFilters 
      });
      const extracted = extractDataArray(response.data);
      if (extracted.length > 0) {
        console.debug('[useServiceCatalogs] Sample catalog payload:', extracted[0]);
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
        await fetchCatalogs();
      }
    };
    fetchData();
    return () => {
      mounted = false;
    };
  }, [fetchCatalogs]);

  const refresh = useCallback(() => {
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
    setLoading(true);
    setError(null);
    
    try {
      const response = await axiosInstance.get(BENEFICIARIES_ENDPOINT, { 
        params: customFilters 
      });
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
        if (transformed.length > 0) {
          console.debug('[useBeneficiaries] Sample transformed beneficiary:', transformed[0]);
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
    };
  }, []);

  const refresh = useCallback(() => {
    return fetchBeneficiaries();
  }, [fetchBeneficiaries]);
  
  const getBeneficiaryById = useCallback((beneficiaryId) => {
    const found = data.find(ben => 
      ben.id === beneficiaryId || 
      ben.beneficiary_id === beneficiaryId ||
      ben.beneficiary_detail_id === beneficiaryId
    );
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
    setLoading(true);
    setError(null);
    
    try {
      const response = await axiosInstance.get(INVENTORY_STOCKS_ENDPOINT, { 
        params: customFilters 
      });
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
        if (transformed.length > 0) {
          console.debug('[useInventoryStocks] Sample stock record:', transformed[0]);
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
    };
  }, []);

  const refresh = useCallback(() => {
    return fetchStocks();
  }, [fetchStocks]);
  
  const getStockById = useCallback((stockId) => {
    const found = data.find(stock => 
      stock.id === stockId || 
      stock.inventory_id === stockId || 
      stock.stock_id === stockId
    );
    return found;
  }, [data]);
  
  const checkAvailability = useCallback((stockId, requestedQuantity) => {
    const stock = getStockById(stockId);
    if (!stock) {
      return { 
        available: false, 
        message: 'Stock not found' 
      };
    }
    
    const requested = parseFloat(requestedQuantity) || 0;
    const available = parseFloat(stock.quantity_available || stock.available || 0);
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
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.post(SERVICE_EVENTS_ENDPOINT, data);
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
    console.log('[useCreateBeneficiary] Incoming payload:', data);
    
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
      const response = await axiosInstance.post(
        `${SERVICE_EVENTS_ENDPOINT}/${eventId}/beneficiaries`, 
        payload
      );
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
    setLoading(true);
    setError(null);
    try {
      await axiosInstance.delete(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/beneficiaries/${beneficiaryId}`);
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
    // ✅ Validate that we have inventory_id
    if (!data.inventory_id) {
      const errorMsg = 'inventory_id is required but was not provided';
      console.error('❌ [useCreateServiceEventStock]', errorMsg);
      console.error('📝 [useCreateServiceEventStock] Received data:', data);
      setError(errorMsg);
      throw new Error(errorMsg);
    }
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.post(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/stocks`, data);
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
    setLoading(true);
    setError(null);
    try {
      await axiosInstance.delete(`${SERVICE_EVENTS_ENDPOINT}/${eventId}/stocks/${movementId}`);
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
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.post(SERVICE_CATALOGS_ENDPOINT, data);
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
