/**
 * Filter products based on search query, category, and price range
 */
export function filterProducts(
  products: any[],
  searchQuery: string,
  selectedCategory: string | null,
  priceRange: [number, number]
): any[] {
  return products.filter(product => {
    // Search filter - check name and category
    if (searchQuery) {
      const matchesSearch =
        product.name?.toLowerCase().includes(searchQuery) ||
        product.category?.toLowerCase().includes(searchQuery);
      if (!matchesSearch) return false;
    }

    // Category filter
    if (selectedCategory && product.category !== selectedCategory) {
      return false;
    }

    // Price range filter
    const price = product.price || 0;
    if (price < priceRange[0] || price > priceRange[1]) {
      return false;
    }

    return true;
  });
}

/**
 * Get min and max prices from product list
 */
export function getPriceRange(products: any[]): [number, number] {
  if (products.length === 0) return [0, 5000];
  
  const prices = products.map(p => p.price || 0);
  const min = Math.floor(Math.min(...prices));
  const max = Math.ceil(Math.max(...prices));
  
  return [min, max];
}
