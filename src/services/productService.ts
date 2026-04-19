import { db } from '../firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { defaultProducts } from '../cmsData';

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  description?: string;
  stock?: number;
}

const PRODUCTS_COLLECTION = 'products';

/**
 * Fetch all products from Firestore
 * Falls back to defaultProducts if Firestore is empty
 */
export async function getAllProducts(): Promise<Product[]> {
  try {
    const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
    
    // If Firestore has products, use them
    if (!querySnapshot.empty) {
      const products: Product[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        products.push({
          id: doc.id,
          name: data.name || '',
          price: data.price || 0,
          image: data.image || '',
          category: data.category || '',
          description: data.description || '',
          stock: data.stock || 0,
        });
      });
      return products;
    }

    // Fallback to default products
    console.warn('No products found in Firestore, using default products');
    return defaultProducts;
  } catch (error) {
    console.error('Error fetching products from Firestore:', error);
    // Fallback to default products on error
    return defaultProducts;
  }
}

/**
 * Fetch products by category
 */
export async function getProductsByCategory(category: string): Promise<Product[]> {
  try {
    const q = query(
      collection(db, PRODUCTS_COLLECTION),
      where('category', '==', category)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const products: Product[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        products.push({
          id: doc.id,
          name: data.name || '',
          price: data.price || 0,
          image: data.image || '',
          category: data.category || '',
          description: data.description || '',
          stock: data.stock || 0,
        });
      });
      return products;
    }

    // Fallback to default products filtered by category
    return defaultProducts.filter((p) => p.category === category);
  } catch (error) {
    console.error(`Error fetching products by category (${category}):`, error);
    return defaultProducts.filter((p) => p.category === category);
  }
}

/**
 * Fetch a single product by ID
 */
export async function getProductById(productId: string): Promise<Product | null> {
  try {
    const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
    
    let foundProduct: Product | null = null;
    querySnapshot.forEach((doc) => {
      if (doc.id === productId) {
        const data = doc.data();
        foundProduct = {
          id: doc.id,
          name: data.name || '',
          price: data.price || 0,
          image: data.image || '',
          category: data.category || '',
          description: data.description || '',
          stock: data.stock || 0,
        };
      }
    });

    if (foundProduct) return foundProduct;

    // Fallback to default products
    return defaultProducts.find((p) => p.id === productId) || null;
  } catch (error) {
    console.error(`Error fetching product (${productId}):`, error);
    return defaultProducts.find((p) => p.id === productId) || null;
  }
}
