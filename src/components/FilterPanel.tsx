import React from 'react';
import { useSearchFilter } from '../context/SearchFilterContext';

interface FilterPanelProps {
  categories: any[];
  maxPrice: number;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({ categories, maxPrice }) => {
  const { filters, setSelectedCategory, setPriceRange, resetFilters } = useSearchFilter();

  const handleCategoryChange = (categorySlug: string | null) => {
    setSelectedCategory(categorySlug);
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'min' | 'max') => {
    const value = Number(e.target.value);
    if (type === 'min') {
      setPriceRange([value, filters.priceRange[1]]);
    } else {
      setPriceRange([filters.priceRange[0], value]);
    }
  };

  return (
    <div className="filter-panel" style={{
      padding: '20px',
      background: 'var(--white)',
      borderRadius: '8px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
      marginBottom: '30px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
          <i className="fas fa-filter"></i> Filters
        </h3>
        {(filters.searchQuery || filters.selectedCategory || filters.priceRange[0] > 0 || filters.priceRange[1] < maxPrice) && (
          <button
            onClick={resetFilters}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--pink)',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
              textDecoration: 'underline'
            }}
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', textTransform: 'uppercase', opacity: 0.7 }}>
          Category
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
            <input
              type="radio"
              name="category"
              checked={filters.selectedCategory === null}
              onChange={() => handleCategoryChange(null)}
              style={{ cursor: 'pointer' }}
            />
            All Categories
          </label>
          {categories.map(cat => (
            <label
              key={cat.slug}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}
            >
              <input
                type="radio"
                name="category"
                checked={filters.selectedCategory === cat.slug}
                onChange={() => handleCategoryChange(cat.slug)}
                style={{ cursor: 'pointer' }}
              />
              {cat.name}
            </label>
          ))}
        </div>
      </div>

      {/* Price Range Filter */}
      <div style={{ paddingTop: '16px', borderTop: '1px solid var(--pink-pale)' }}>
        <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', textTransform: 'uppercase', opacity: 0.7 }}>
          Price Range
        </h4>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
              Min: ₹{filters.priceRange[0]}
            </label>
            <input
              type="range"
              min="0"
              max={maxPrice}
              value={filters.priceRange[0]}
              onChange={(e) => handlePriceChange(e, 'min')}
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
              Max: ₹{filters.priceRange[1]}
            </label>
            <input
              type="range"
              min="0"
              max={maxPrice}
              value={filters.priceRange[1]}
              onChange={(e) => handlePriceChange(e, 'max')}
              style={{ width: '100%' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
