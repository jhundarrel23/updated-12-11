import { useState, useMemo } from 'react';

/**
 * Custom hook for search functionality with multiple field filtering
 * Uses memoization for performance optimization
 * 
 * @param {Array} items - Array of items to search through
 * @param {Array<string>} searchFields - Field names to search in (e.g., ['name', 'email'])
 * @returns {Object} Search state and methods
 * @property {string} searchQuery - Current search query
 * @property {Function} setSearchQuery - Update search query
 * @property {Function} clearSearch - Clear search query
 * @property {Array} filteredItems - Filtered items based on search
 * @property {boolean} hasResults - Whether filtered items exist
 * 
 * @example
 * const { searchQuery, setSearchQuery, filteredItems } = useSearch(
 *   beneficiaries, 
 *   ['name', 'rsbsa_number', 'barangay']
 * );
 */
export const useSearch = (items, searchFields = []) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    // If no search query, return all items
    if (!searchQuery.trim()) return items;
    
    const searchLower = searchQuery.toLowerCase().trim();
    
    return items.filter(item => {
      // Check if any of the specified fields match the search query
      return searchFields.some(field => {
        const value = item[field];
        
        // Handle null/undefined values
        if (value === null || value === undefined) return false;
        
        // Convert to string and check if it includes the search query
        return String(value).toLowerCase().includes(searchLower);
      });
    });
  }, [items, searchQuery, searchFields]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    clearSearch,
    filteredItems,
    hasResults: filteredItems.length > 0
  };
};