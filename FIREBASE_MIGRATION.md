# Firebase Firestore Migration Guide

## Overview
This guide documents the refactoring of your e-commerce app to remove localStorage dependency and use Firebase Firestore consistently for data persistence.

## Changes Made

### 1. **New Services Created**

#### `src/services/orderService.ts`
Handles all order-related Firestore operations:
- `saveOrder()` - Creates a new order in Firestore
- `getUserOrders()` - Fetches all orders for a specific user (ordered by creation date)
- `getOrderById()` - Retrieves a single order by ID

**Order Document Structure:**
```javascript
{
  id: string,              // Firestore document ID (auto-generated)
  userId: string,          // Associated user ID (from Firebase Auth)
  items: [
    {
      id: string,
      name: string,
      price: number,
      image: string,
      quantity: number
    }
  ],
  total: number,           // Order total in rupees
  status: 'pending' | 'completed' | 'cancelled',
  createdAt: Timestamp     // Firebase timestamp
}
```

#### `src/services/productService.ts`
Handles all product-related Firestore operations:
- `getAllProducts()` - Fetches all products from Firestore (with fallback to defaultProducts)
- `getProductsByCategory()` - Fetches products filtered by category
- `getProductById()` - Retrieves a single product by ID

**Features:**
- Automatic fallback to `defaultProducts` if Firestore is empty or on error
- Eliminates need for localStorage admin product management

### 2. **Updated Components**

#### `src/pages/Cart.tsx`
**Changes:**
- ✅ Removed `localStorage.getItem('admin_products')`
- ✅ Now fetches products from Firestore via `getAllProducts()`
- ✅ Checkout now saves orders to Firestore instead of localStorage
- ✅ Added loading state for product recommendations
- ✅ Added error handling for product fetching
- ✅ Redirects to order history page after successful checkout

**Imports added:**
```typescript
import { getAllProducts } from '../services/productService';
import { saveOrder } from '../services/orderService';
```

#### `src/pages/OrderHistory.tsx`
**Changes:**
- ✅ Removed `localStorage.getItem('orders')`
- ✅ Now fetches user-specific orders from Firestore via `getUserOrders(userId)`
- ✅ Added authentication check and redirect if not logged in
- ✅ Added loading state while fetching orders
- ✅ Added error handling with user-friendly messages
- ✅ Orders are automatically filtered by current user's ID
- ✅ Orders display status with dynamic styling

**Imports added:**
```typescript
import { getUserOrders, Order } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
```

### 3. **Firestore Security Rules**

Updated `firestore.rules` with new `orders` collection rules:

```firestore
// Users can create orders for themselves only
allow create: if isAuthenticated() && 
                 request.resource.data.userId == request.auth.uid &&
                 isValidOrder();

// Users can read their own orders; admins can read all
allow read: if isAuthenticated() && (
                 resource.data.userId == request.auth.uid ||
                 isAdminOrSuperAdmin()
               );

// Only admins can update order status
allow update: if isAdminOrSuperAdmin() && isValidOrder();

// Only super admins can delete
allow delete: if isSuperAdmin();
```

**Key Security Features:**
- ✅ Users cannot access other users' orders
- ✅ Users cannot modify order status (admin-only)
- ✅ Validation ensures userId matches authenticated user on create
- ✅ Order structure is validated before write

## Migration Checklist

### Before Deploying

- [ ] **Deploy Firestore Rules**
  ```bash
  firebase deploy --only firestore:rules
  ```

- [ ] **Initialize Products Collection** (if needed)
  - Navigate to Firebase Console > Firestore
  - You can either:
    - Let it use the `defaultProducts` from `cmsData.ts` as fallback, OR
    - Create a `products` collection and add your products manually
  - If creating manually, use this structure:
    ```javascript
    {
      name: string,
      price: number,
      image: string,
      category: string,
      description: string (optional),
      stock: number (optional)
    }
    ```

- [ ] **Test Checkout Flow**
  1. Create a test user account
  2. Add items to cart
  3. Complete checkout
  4. Verify order appears in Firestore console
  5. Verify order appears in Order History page

- [ ] **Clean Up Old Data**
  - If you had localStorage orders, they can be manually imported to Firestore first
  - Create a migration script if you have legacy data to preserve

### Testing in Development

```bash
# Start development server
npm run dev

# Test as authenticated user:
1. Sign up/login
2. Add products to cart
3. Checkout and verify order saves to Firestore
4. Navigate to order history and verify your orders appear
```

## Error Handling

Both services include error handling:

**In Cart.tsx:**
- Loading state while fetching product recommendations
- Error message displayed if products can't be loaded
- Toast notifications for checkout errors
- User is redirected to order history on success

**In OrderHistory.tsx:**
- Loading state while fetching orders
- Error message if orders can't be loaded
- Authentication check before loading data
- User-friendly message if not logged in

## Fallback Behavior

### Products
If Firestore is unavailable:
- `getAllProducts()` automatically falls back to `defaultProducts` from `cmsData.ts`
- Recommendations will still work using default data
- NO silent failures - errors are logged to console

### Orders
- No fallback for orders (Firestore required)
- Clear error messages to user if fetch fails

## Performance Considerations

1. **Product Fetching**
   - Fetches all products on cart page load
   - Consider adding Firestore caching after initial implementation
   - Could optimize with pagination or filtered queries if product count grows

2. **Order Fetching**
   - Fetches only current user's orders (indexed query)
   - Ordered by creation date (descending) - efficient with Firestore index
   - No pagination in current implementation (suitable for MVP)

3. **Real-time Updates**
   - Current implementation uses one-time queries (`getDocs()`)
   - For real-time order status updates, consider switching to `onSnapshot()` in future

## Next Steps

### Optional Enhancements
1. Add real-time order status updates using Firestore listeners
2. Implement order filtering (by status, date range)
3. Add order search functionality
4. Create admin dashboard for order management
5. Add email notifications on order status change
6. Implement product inventory management

### Important Notes
- **Cart Persistence**: Cart remains in localStorage (appropriate for session-specific data)
- **User Authentication**: Relies on existing Firebase Authentication setup
- **Admin Features**: Requires admin role assignment (done via Firestore or Admin SDK)

## Troubleshooting

### Issue: Products not loading
**Solution:**
- Check Firestore rules are deployed: `firebase deploy --only firestore:rules`
- Verify products collection exists or defaultProducts fallback works
- Check browser console for error messages

### Issue: Orders not saving
**Solution:**
- Verify user is authenticated (check user.id exists)
- Check Firestore rules allow create operation
- Verify orders collection was created
- Check Firestore quota and read/write limits

### Issue: Can't see other users' orders
**This is correct behavior** - Security rules enforce user isolation

## Reference

- **Firestore Documentation**: https://firebase.google.com/docs/firestore
- **Auth Context**: Provides `user.id` (Firebase UID)
- **Analytics Service**: Still functional, no changes needed

---

Last Updated: April 19, 2026
