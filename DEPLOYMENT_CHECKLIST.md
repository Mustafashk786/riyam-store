# Firebase Firestore Refactor - Deployment Checklist

## Pre-Deployment Verification ✓

- [x] TypeScript compilation: No errors
- [x] All imports properly resolved
- [x] Services created: `orderService.ts`, `productService.ts`
- [x] Components updated: `Cart.tsx`, `OrderHistory.tsx`
- [x] Firestore rules updated with orders collection
- [x] Documentation created: 2 guides + implementation summary

## Phase 1: Pre-Production Testing (Local)

### 1.1 Setup & Dependencies
```bash
# Ensure all dependencies are installed
npm install

# Run build to catch any issues
npm run build
```
- [ ] Build completes without errors
- [ ] No TypeScript errors

### 1.2 Start Dev Server
```bash
npm run dev
```
- [ ] Application starts without errors
- [ ] No console errors related to imports

### 1.3 Test Authentication Flow
- [ ] Create new user account
  - Verify email sign-up works
  - Verify email verification email is sent
- [ ] Login with test account
  - Verify login succeeds
  - Verify user data is created in Firestore `users` collection

### 1.4 Test Cart & Product Loading
- [ ] Navigate to home page
- [ ] Add products to cart (2-3 items with different categories)
  - [ ] Cart count updates
  - [ ] Cart items display correctly
- [ ] Navigate to `/cart`
  - [ ] Product recommendations load
  - [ ] "Loading recommendations..." appears first
  - [ ] Recommendations show correctly

### 1.5 Test Checkout (Most Important!)
- [ ] Click "Checkout Securely" button
- [ ] Wait for 2-second payment simulation
  - [ ] "Processing Payment..." displays
  - [ ] Success toast appears
  - [ ] Redirects to `/order-history`
- [ ] Check Firestore Console
  - [ ] New document in `orders` collection
  - [ ] Document contains:
    - ✓ `userId` = your user's UID
    - ✓ `items` = array of cart items
    - ✓ `total` = correct amount
    - ✓ `status` = "completed"
    - ✓ `createdAt` = current timestamp
- [ ] Cart is cleared after checkout

### 1.6 Test Order History Page
- [ ] Navigate to `/order-history`
- [ ] Page displays loading state initially
- [ ] Orders load from Firestore
- [ ] Order details display correctly:
  - [ ] Order ID (first 8 characters)
  - [ ] Order date and time
  - [ ] Total amount
  - [ ] Status badge (green "completed")
  - [ ] All items with quantity and price
  - [ ] Correct subtotal for each item
- [ ] Same order appears that was created in checkout

### 1.7 Test Multi-Order Scenario
- [ ] Create another test user account
- [ ] With first user: Place another order (different items)
- [ ] Verify first user now has 2 orders in history
- [ ] Switch to second user account
  - [ ] Second user sees empty order history (security)
  - [ ] Second user cannot see first user's orders

### 1.8 Test Product Fallback
- [ ] Temporarily disconnect from internet (Dev Tools > Network: Offline)
- [ ] Add items to cart
  - [ ] Product recommendations still load from `defaultProducts`
  - [ ] No crashes or errors
- [ ] Reconnect internet

### 1.9 Test Error States
- [ ] In Firestore rules, temporarily change `allow read` to `allow read: if false`
- [ ] Refresh order history page
  - [ ] Error message displays: "Failed to load orders. Please try again later."
  - [ ] No JavaScript errors in console
- [ ] Revert rules change
- [ ] Refresh and verify it works again

## Phase 2: Firestore Setup & Rules Deployment

### 2.1 Review Firestore Rules
```bash
# View current rules
firebase rules:list

# Or check in file: firestore.rules
```
- [ ] Rules file contains `isValidOrder()` function
- [ ] Rules file contains `/orders/{orderId}` collection rules
- [ ] All validation is in place

### 2.2 Deploy Rules to Firebase
```bash
firebase deploy --only firestore:rules
```
- [ ] Deployment succeeds (no permission errors)
- [ ] Check Firebase Console > Firestore > Rules tab
  - [ ] Rules are updated with orders collection
  - [ ] Last deployed time is recent

### 2.3 Verify Rules Work
In Firestore Console, test rules:
- [ ] User can create order with proper userId
- [ ] User cannot create order with different userId (should fail)
- [ ] User cannot read other user's orders (should fail)
- [ ] User can read their own orders

## Phase 3: Production Deployment

### 3.1 Pre-Deployment Checks
```bash
# Final build test
npm run build

# Check for any warnings
npm run lint  # if available
```
- [ ] Build successful
- [ ] No critical warnings

### 3.2 Deploy to Hosting (if applicable)
```bash
firebase deploy --except firestore:rules  # Already deployed
# or
npm run deploy  # If you have a deploy script
```
- [ ] Deployment successful
- [ ] App accessible at production URL

### 3.3 Smoke Tests on Production
- [ ] Signup/login works
- [ ] Can add items to cart
- [ ] Checkout completes
- [ ] Orders appear in history
- [ ] Order details are correct

## Phase 4: Post-Deployment Monitoring

### 4.1 Monitor Firestore Usage
Check Firebase Console > Firestore > Statistics:
- [ ] Read/write operations are within expected range
- [ ] No excessive reads indicating inefficient queries
- [ ] Database is stable

### 4.2 Monitor Application Errors
Check Firebase Console > Logging:
- [ ] No critical errors logged
- [ ] No permission denied errors

### 4.3 User Feedback
- [ ] Ask early users to test checkout flow
- [ ] Monitor for reported issues
- [ ] Check browser console for JavaScript errors

## Rollback Plan (If Issues)

If critical issues occur:

1. **Quick Fix - Update Code**
   ```bash
   git revert HEAD  # Revert latest commit
   npm run build
   firebase deploy
   ```

2. **Keep Using Old Code Path**
   - Comment out Firestore calls
   - Uncomment localStorage calls (temporary)
   - Deploy again

3. **Firestore Revert**
   ```bash
   # Revert to old rules if you have a backup
   firebase deploy --only firestore:rules
   ```

## Data Migration (If Needed)

If you have existing localStorage orders to preserve:

1. **Export from localStorage**
   ```javascript
   // In browser console:
   JSON.stringify(JSON.parse(localStorage.getItem('orders')))
   ```

2. **Import to Firestore**
   - Create migration script to convert format
   - Add userId to each order
   - Batch write to Firestore

3. **Verify Migration**
   - Check order counts match
   - Check order totals are correct
   - Verify all items are present

## Troubleshooting

### Issue: "Permission denied" when creating order
**Solution:**
- Verify Firebase rules are deployed: `firebase deploy --only firestore:rules`
- Check user is authenticated: `console.log(auth.currentUser)`
- Verify userId matches: `console.log(user.id)` should equal `auth.currentUser.uid`

### Issue: Orders not appearing in history
**Solution:**
- Check query is running: Look in Firestore console
- Verify orders collection exists
- Check user filter: userId should match current user's UID
- Verify Firestore indexes if query is complex

### Issue: Product recommendations not loading
**Solution:**
- Check if products collection exists or defaultProducts fallback working
- Check network tab for Firestore requests
- Verify Firebase initialization is correct
- Check console for error messages

### Issue: Checkout redirects but no order created
**Solution:**
- Check Firestore rules allow create: `firebase deploy --only firestore:rules`
- Check that `user.id` is available (verified via console.log)
- Verify Firestore database quota not exceeded
- Check order service error handling

## Success Criteria ✓

- [x] No localStorage usage for orders
- [x] No localStorage usage for products (except cart which is fine)
- [x] All orders stored in Firestore with userId
- [x] Order history only shows current user's orders
- [x] Firestore rules enforce security
- [x] Loading states display while fetching
- [x] Error handling for all Firestore operations
- [x] Fallback to defaultProducts if Firestore unavailable
- [x] Checkout creates order in Firestore
- [x] Order history fetches from Firestore

## Performance Targets

- [ ] Product loading: < 1 second
- [ ] Order history loading: < 1 second
- [ ] Checkout processing: < 3 seconds (includes 2s payment simulation)
- [ ] No unnecessary Firestore queries
- [ ] No memory leaks in components

## Documentation

- [x] FIREBASE_MIGRATION.md - Comprehensive guide
- [x] IMPLEMENTATION_SUMMARY.md - Quick reference
- [x] DEPLOYMENT_CHECKLIST.md - This file
- [x] Code comments in services

---

**Status:** Ready for deployment after completing all phases

**Last Updated:** April 19, 2026

**Key Contact:** Development team

**Emergency Contact:** Cloud Firestore support
