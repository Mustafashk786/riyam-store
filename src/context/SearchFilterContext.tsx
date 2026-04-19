import React, { createContext, useContext, useState } from 'react';

interface FilterState {
  searchQuery: string;
  selectedCategory: string | null;
  priceRange: [number, number];
}

interface SearchFilterContextType {
  filters: FilterState;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: string | null) => void;
  setPriceRange: (range: [number, number]) => void;
  resetFilters: () => void;
}

const SearchFilterContext = createContext<SearchFilterContextType | undefined>(undefined);

export const SearchFilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    selectedCategory: null,
    priceRange: [0, 5000],
  });

  const setSearchQuery = (query: string) => {
    setFilters(prev => ({ ...prev, searchQuery: query.toLowerCase() }));
  };

  const setSelectedCategory = (category: string | null) => {
    setFilters(prev => ({ ...prev, selectedCategory: category }));
  };

  const setPriceRange = (range: [number, number]) => {
    setFilters(prev => ({ ...prev, priceRange: range }));
  };

  const resetFilters = () => {
    setFilters({
      searchQuery: '',
      selectedCategory: null,
      priceRange: [0, 5000],
    });
  };

  return (
    <SearchFilterContext.Provider
      value={{
        filters,
        setSearchQuery,
        setSelectedCategory,
        setPriceRange,
        resetFilters,
      }}
    >
      {children}
    </SearchFilterContext.Provider>
  );
};

export const useSearchFilter = () => {
  const context = useContext(SearchFilterContext);
  if (!context) {
    throw new Error('useSearchFilter must be used within SearchFilterProvider');
  }
  return context;
};
