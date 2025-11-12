import { useState, useMemo } from 'react';

/**
 * Custom hook for search functionality
 */
export const useSearch = (items, searchFields = []) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    if (!searchQuery) return items;
    
    const searchLower = searchQuery.toLowerCase();
    
    return items.filter(item => {
      return searchFields.some(field => {
        const value = item[field];
        return value && String(value).toLowerCase().includes(searchLower);
      });
    });
  }, [items, searchQuery, searchFields]);

  const clearSearch = () => setSearchQuery('');

  return {
    searchQuery,
    setSearchQuery,
    clearSearch,
    filteredItems,
    hasResults: filteredItems.length > 0
  };
};