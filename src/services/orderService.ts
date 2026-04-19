import { db } from '../firebase';
import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  updateDoc,
  doc,
  Timestamp,
  QueryConstraint,
  increment,
} from 'firebase/firestore';

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt?: Date;
}

export interface OrderInput {
  userId: string;
  items: OrderItem[];
  total: number;
  status?: 'pending' | 'completed';
}

const ORDERS_COLLECTION = 'orders';

/**
 * Create a new order in Firestore
 * 
 * @param orderData - Order details (userId, items, total, status)
 * @returns Order ID
 * @throws Error if creation fails
 * 
 * @example
 * const orderId = await createOrder({
 *   userId: 'user123',
 *   items: [{id: 'p1', name: 'Product', price: 100, image: '...', quantity: 1}],
 *   total: 100,
 *   status: 'pending'
 * });
 */
export async function createOrder(orderData: OrderInput): Promise<string> {
  try {
    // Validate input
    if (!orderData.userId) {
      throw new Error('User ID is required');
    }
    if (!orderData.items || orderData.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }
    if (orderData.total <= 0) {
      throw new Error('Order total must be greater than 0');
    }

    const docRef = await addDoc(collection(db, ORDERS_COLLECTION), {
      userId: orderData.userId,
      items: orderData.items,
      total: orderData.total,
      status: orderData.status || 'completed', // Default to completed for immediate checkout
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });

    console.log('Order created successfully:', docRef.id);
    return docRef.id;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to create order';
    console.error('Error creating order:', errorMessage, error);
    throw new Error(errorMessage);
  }
}

/**
 * Save a new order to Firestore (legacy - use createOrder instead)
 * @deprecated Use createOrder() instead
 */
export async function saveOrder(orderData: OrderInput): Promise<string> {
  return createOrder(orderData);
}

/**
 * Fetch all orders for a specific user
 */
export async function getUserOrders(userId: string): Promise<Order[]> {
  try {
    const q = query(
      collection(db, ORDERS_COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const orders: Order[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      orders.push({
        id: doc.id,
        userId: data.userId,
        items: data.items || [],
        total: data.total || 0,
        status: data.status || 'completed',
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });

    return orders;
  } catch (error) {
    console.error('Error fetching orders from Firestore:', error);
    throw new Error('Failed to load orders. Please try again.');
  }
}

/**
 * Fetch a single order by ID
 */
export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    const q = query(collection(db, ORDERS_COLLECTION));
    const querySnapshot = await getDocs(q);

    let foundOrder: Order | null = null;
    querySnapshot.forEach((doc) => {
      if (doc.id === orderId) {
        const data = doc.data();
        foundOrder = {
          id: doc.id,
          userId: data.userId,
          items: data.items || [],
          total: data.total || 0,
          status: data.status || 'completed',
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate(),
        };
      }
    });

    return foundOrder;
  } catch (error) {
    console.error('Error fetching order from Firestore:', error);
    throw new Error('Failed to load order details.');
  }
}

/**
 * Update order status (admin only)
 * 
 * @param orderId - Order ID to update
 * @param status - New status ('pending', 'completed', 'cancelled')
 * @returns Updated order
 */
export async function updateOrderStatus(
  orderId: string,
  status: 'pending' | 'completed' | 'cancelled'
): Promise<Order | null> {
  try {
    const orderRef = doc(db, ORDERS_COLLECTION, orderId);
    
    await updateDoc(orderRef, {
      status,
      updatedAt: Timestamp.now(),
    });

    console.log(`Order ${orderId} status updated to ${status}`);
    return getOrderById(orderId);
  } catch (error) {
    console.error('Error updating order status:', error);
    throw new Error('Failed to update order status.');
  }
}

/**
 * Cancel an order
 * 
 * @param orderId - Order ID to cancel
 * @returns Updated order
 */
export async function cancelOrder(orderId: string): Promise<Order | null> {
  try {
    const order = await getOrderById(orderId);
    
    if (!order) {
      throw new Error('Order not found');
    }

    if (order.status === 'cancelled') {
      throw new Error('Order is already cancelled');
    }

    return updateOrderStatus(orderId, 'cancelled');
  } catch (error) {
    console.error('Error cancelling order:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to cancel order.');
  }
}

/**
 * Calculate order summary statistics
 * 
 * @param orders - Array of orders
 * @returns Summary with total orders, revenue, average order value
 */
export function calculateOrderSummary(orders: Order[]) {
  return {
    totalOrders: orders.length,
    totalRevenue: orders.reduce((sum, order) => sum + order.total, 0),
    avgOrderValue: orders.length > 0 
      ? orders.reduce((sum, order) => sum + order.total, 0) / orders.length 
      : 0,
    completedOrders: orders.filter(o => o.status === 'completed').length,
    pendingOrders: orders.filter(o => o.status === 'pending').length,
    cancelledOrders: orders.filter(o => o.status === 'cancelled').length,
  };
}

/**
 * Reduce stock for products after successful order
 * Decrements product stock by quantity ordered
 * 
 * @param items - Order items with product IDs and quantities
 * @throws Error if stock update fails
 */
export async function reduceProductStock(items: OrderItem[]): Promise<void> {
  try {
    for (const item of items) {
      const productRef = doc(db, 'products', item.id);
      await updateDoc(productRef, {
        stock: increment(-item.quantity)
      });
      console.log(`Stock reduced for product ${item.id} by ${item.quantity}`);
    }
  } catch (error) {
    console.error('Error reducing product stock:', error);
    throw new Error('Failed to update product stock. Please contact support.');
  }
}

/**
 * Get recent user orders (last N orders)
 * 
 * @param userId - User ID
 * @param limit - Number of recent orders to fetch
 * @returns Array of recent orders
 */
export async function getRecentUserOrders(userId: string, limit: number = 5): Promise<Order[]> {
  try {
    const orders = await getUserOrders(userId);
    return orders.slice(0, limit);
  } catch (error) {
    console.error('Error fetching recent orders:', error);
    throw new Error('Failed to load recent orders.');
  }
}
