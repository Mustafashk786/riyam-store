# Firestore Security - Attack Prevention Guide

## Common Attack Scenarios & Defenses

This guide shows real attack attempts and how your Firestore rules prevent them.

---

## 🚨 Attack 1: Privilege Escalation on Signup

### Attacker Goal
User tries to create an admin account during signup

### Attack Vector
```javascript
// Attacker opens browser console during signup
firebase.firestore().collection('users').doc(userUID).set({
  name: 'Hacker',
  email: 'hack@example.com',
  role: 'admin'  // ← Attempting to escalate
})
```

### Why It Fails
```firestore
function isValidNewUserProfile(userId) {
  return request.auth.uid == userId &&
         data.role == 'user' &&  // ❌ BLOCKS: role must be 'user'
         data.email == request.auth.token.email &&
         ...
}

allow create: if isAuthenticated() && isValidNewUserProfile(userId);
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Document validation failed
   (role == 'admin' not allowed, only 'user')
```

### Prevention Summary
✅ Validation function enforces `role == 'user'` only  
✅ Cannot self-promote during signup  
✅ Admin role requires FirebaseConsole/Admin SDK  

---

## 🚨 Attack 2: Cross-User Order Reading

### Attacker Goal
Customer tries to read another customer's orders

### Attack Vector
```javascript
// Attacker (UID: attacker123) tries to read victim's order
firebase.firestore()
  .collection('orders')
  .doc('order-abc-victim')
  .get()
```

### Why It Fails
```firestore
match /orders/{orderId} {
  allow read: if isAuthenticated() && (
    resource.data.userId == request.auth.uid ||  // ❌ userId != attacker123
    isAdminOrSuperAdmin()  // ❌ Attacker not admin
  );
}
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Order userId (victim123) != authenticated user (attacker123)
           AND user is not admin
```

### Prevention Summary
✅ Multi-tenant access control via `userId` field  
✅ Only order owner can read their order  
✅ Admin can read for support, but creates audit trail  

---

## 🚨 Attack 3: Unauthorized Order Status Update

### Attacker Goal
Customer tries to mark their unpaid order as "completed"

### Attack Vector
```javascript
// Customer (valid authenticated user)
firebase.firestore()
  .collection('orders')
  .doc('order-abc')
  .update({
    status: 'completed'  // ← Skip payment, mark as complete
  })
```

### Why It Fails
```firestore
match /orders/{orderId} {
  allow update: if isAdminOrSuperAdmin() && isValidOrder();
  //             ↑ Only admin/superAdmin can update
  //             User is neither
}
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Only admin/superAdmin can update orders
           User is 'user' role
```

### Prevention Summary
✅ Only admin/superAdmin can modify order status  
✅ Prevents order fraud/manipulation  
✅ Maintains payment flow integrity  

---

## 🚨 Attack 4: Zero-Dollar Order Creation

### Attacker Goal
Create fraudulent order with `total: 0`

### Attack Vector
```javascript
// Attacker creates free order
firebase.firestore()
  .collection('orders')
  .add({
    userId: attacker123,
    items: [{name: 'iPhone', price: 1000, quantity: 1}],
    total: 0,  // ← Bypass payment
    status: 'completed',
    createdAt: new Date()
  })
```

### Why It Fails
```firestore
function isValidOrder() {
  return data.keys().hasAll(['userId', 'items', 'total', 'status', 'createdAt']) &&
         ...
         data.total is number && data.total > 0 &&  // ❌ BLOCKS: total must be > 0
         ...
}

allow create: if isAuthenticated() && isValidOrder();
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Field validation failed
   (total must be > 0, got 0)
```

### Prevention Summary
✅ Validation enforces `total > 0`  
✅ Prevents $0 order fraud  
✅ Cannot bypass checkout  

---

## 🚨 Attack 5: Product Price Manipulation

### Attacker Goal
Regular user tries to reduce product price

### Attack Vector
```javascript
// User tries to modify product
firebase.firestore()
  .collection('products')
  .doc('product-iphone')
  .update({
    price: 0.99  // ← Drastically reduce price
  })
```

### Why It Fails
```firestore
match /products/{productId} {
  allow update: if isAdminOrSuperAdmin() && isValidProduct();
  //             ↑ User is 'user' role, not admin
}
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Only admin/superAdmin can update products
```

### Prevention Summary
✅ Products restricted to admin write  
✅ Prevents inventory/pricing fraud  
✅ Maintains catalog integrity  

---

## 🚨 Attack 6: Unauthorized User Deletion

### Attacker Goal
Admin tries to delete a user (not allowed)

### Attack Vector
```javascript
// Admin (valid authenticated)
firebase.firestore()
  .collection('users')
  .doc('user-abc')
  .delete()
```

### Why It Fails
```firestore
match /users/{userId} {
  allow delete: if isSuperAdmin();  // ❌ Admin is not superAdmin
}
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Only superAdmin can delete users
           User is 'admin' role
```

### Prevention Summary
✅ Delete operations restricted to superAdmin only  
✅ Prevents accidental data loss  
✅ Maintains data audit trail  
✅ Role hierarchy enforced  

---

## 🚨 Attack 7: Analytics Data Exfiltration

### Attacker Goal
Regular user tries to read analytics data

### Attack Vector
```javascript
// User tries to see all analytics
firebase.firestore()
  .collection('analytics')
  .get()  // Get all tracking data
```

### Why It Fails
```firestore
match /analytics/{docId} {
  allow read: if isAdminOrSuperAdmin();  // ❌ User not admin
  allow write: if true;  // ← Write allowed (send events)
}
```

### Defense Result
```
❌ PERMISSION DENIED (Read)
   Reason: Only admin/superAdmin can read analytics
   
   But user CAN write:
✅ ACCEPTED (Write)
   Reason: Client events allowed for tracking
```

### Prevention Summary
✅ Read restricted to admin only  
✅ Clients can still send tracking events  
✅ Prevents analytics data leakage  

---

## 🚨 Attack 8: Invalid Order Structure

### Attacker Goal
Create malformed order with missing fields

### Attack Vector
```javascript
// Incomplete order
firebase.firestore()
  .collection('orders')
  .add({
    userId: user123,
    items: [],  // ← Empty array
    // Missing: total, status, createdAt
  })
```

### Why It Fails
```firestore
function isValidOrder() {
  return data.keys().hasAll(['userId', 'items', 'total', 'status', 'createdAt']) &&
         //           ↑ MUST have all these fields
         data.items.size() > 0 &&  // ❌ BLOCKS: items must not be empty
         ...
}
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Data validation failed
   - Missing required fields (total, status, createdAt)
   - items must have at least 1 element
```

### Prevention Summary
✅ Schema validation enforced  
✅ Required fields must exist  
✅ Arrays must not be empty  
✅ Type checking on all fields  

---

## 🚨 Attack 9: Email Spoofing on Signup

### Attacker Goal
Create account with false email

### Attack Vector
```javascript
// Try to signup with someone else's email
await firebase.auth().createUserWithEmailAndPassword('victim@example.com', 'password')
// Then try to create user doc with different email

firebase.firestore().collection('users').doc(myUID).set({
  name: 'Hacker',
  email: 'hacker@example.com',  // ← Different from auth email
  role: 'user'
})
```

### Why It Fails
```firestore
function isValidNewUserProfile(userId) {
  return request.auth.uid == userId &&
         data.role == 'user' &&
         data.email == request.auth.token.email &&  // ❌ Must match JWT email
         ...
}
```

### Defense Result
```
❌ PERMISSION DENIED
   Reason: Email mismatch
   - Email in document: hacker@example.com
   - Email in Firebase Auth: victim@example.com
   (Different emails not allowed)
```

### Prevention Summary
✅ Email must match Firebase Auth JWT  
✅ Prevents email spoofing  
✅ Links Firestore to Auth  

---

## ✅ Legitimate Operations (Should Succeed)

### Customer Places Order
```javascript
// Authenticated user (uid: user123)
firebase.firestore()
  .collection('orders')
  .add({
    userId: 'user123',  // ✅ Matches auth.uid
    items: [{...}],
    total: 99.99,
    status: 'completed',
    createdAt: now
  })
```

**Result:** ✅ SUCCESS (passes all validations)

### Admin Updates Product
```javascript
// Authenticated admin (role: 'admin')
firebase.firestore()
  .collection('products')
  .doc('product-123')
  .update({
    price: 199.99  // ✅ Valid update
  })
```

**Result:** ✅ SUCCESS (isAdminOrSuperAdmin && isValidProduct)

### Editor Updates Content
```javascript
// Authenticated editor (role: 'editor')
firebase.firestore()
  .collection('content')
  .doc('homepage')
  .update({
    heroTitle: 'New Summer Sale'  // ✅ Valid content
  })
```

**Result:** ✅ SUCCESS (isEditorOrUp && isValidContent)

### Public Reads Products
```javascript
// No authentication required
firebase.firestore()
  .collection('products')
  .get()  // ✅ Public read
```

**Result:** ✅ SUCCESS (allow read: if true)

---

## Security Testing Tool

### Firebase Firestore Simulator
1. Open Firebase Console > Firestore > Rules
2. Click "Simulator" tab
3. Test as different users:

```
Testing: orders collection
Case 1: User123 reads own order
  App token UID: user123
  Document userId: user123
  Expected: ✅ ALLOW

Case 2: User123 reads user456's order
  App token UID: user123
  Document userId: user456
  Expected: ❌ DENY

Case 3: Admin reads any order
  Auth custom claims: admin=true
  Expected: ✅ ALLOW
```

---

## Audit Trail Example

When attack is attempted:

```json
{
  "timestamp": "2024-04-19T10:30:45.123Z",
  "path": "databases/firestore/documents/orders/order-abc",
  "operation": "write",
  "user": "attacker123",
  "result": "PERMISSION_DENIED",
  "reason": "userId field (victim123) != authenticated user (attacker123)",
  "rules_version": "version_id_xyz"
}
```

This is logged in Cloud Audit Logs for investigation.

---

## Role-Based Attack Matrix

```
┌──────────────────────┬───────┬────────┬───────┬────────┐
│ Attack               │ User  │ Editor │ Admin │ Super  │
├──────────────────────┼───────┼────────┼───────┼────────┤
│ Create admin account  │ ❌    │ ❌     │ ❌    │ ✅1    │
│ Read other orders    │ ❌    │ ❌     │ ✅    │ ✅     │
│ Update order status  │ ❌    │ ❌     │ ✅    │ ✅     │
│ Delete order         │ ❌    │ ❌     │ ❌    │ ✅     │
│ Modify product price │ ❌    │ ❌     │ ✅    │ ✅     │
│ Edit promo content   │ ❌    │ ✅     │ ✅    │ ✅     │
│ Promote self to admin│ ❌    │ ❌     │ ❌    │ ❌ 2   │
└──────────────────────┴───────┴────────┴───────┴────────┘

1 = SuperAdmin only (even other superAdmins can't promote)
2 = Prevented by validation on create
✅ = Can perform
❌ = Blocked by rules
```

---

## Best Practices

1. **Always validate data structure** - Use `isValid*()` functions
2. **Enforce field ownership** - Use `userId == request.auth.uid`
3. **Separate read/write** - Different permissions for sensitive ops
4. **Default deny** - Undefined paths automatically rejected
5. **Role-based access** - Hierarchy prevents privilege escalation
6. **Email verification** - Link Firestore to Auth JWT
7. **Audit logging** - Enable Cloud Audit Logs for forensics
8. **Regular reviews** - Audit rules quarterly for new threats

---

**Last Updated:** April 19, 2026  
**Status:** Defense Coverage: ✅ Complete
