# Firestore Rules - Quick Reference Card

## Permission Matrix

```
┌──────────────────┬────────┬────────┬────────┬────────┐
│ Collection       │ Public │ Editor │ Admin  │ Super  │
├──────────────────┼────────┼────────┼────────┼────────┤
│ /users           │  R     │   -    │   -    │  CRUD▼ │
│ /products        │  R     │   -    │  CUD   │  CUD   │
│ /categories      │  R     │   -    │  CUD   │  CUD   │
│ /nav             │  R     │  CUD   │  CUD   │  CUD   │
│ /content         │  R     │  CUD   │  CUD   │  CUD   │
│ /settings        │  R     │   -    │  W     │  W     │
│ /layout          │  R     │  W     │  W     │  W     │
│ /announcements   │  R     │  W     │  W     │  W     │
│ /offers          │  R     │   -    │  W     │  W     │
│ /analytics       │  -     │   -    │  R     │  R     │
│ /orders          │  -     │   -    │  ✓1    │  CUD   │
└──────────────────┴────────┴────────┴────────┴────────┘

Legend:
C = Create    D = Delete    R = Read    U = Update    W = Write (C+U)
- = No access
✓1 = Admin can update status only (orders by auth.uid)
▼ = Delete restricted to SuperAdmin only
```

---

## Rule Patterns

### Pattern 1: Public Read, Auth Write
```firestore
match /products/{productId} {
  allow read: if true;
  allow write: if isAuthenticated() && isAdminOrSuperAdmin();
}
```

### Pattern 2: Multi-Tenant Read (Own + Admin)
```firestore
match /orders/{orderId} {
  allow read: if isAuthenticated() && (
    resource.data.userId == request.auth.uid ||
    isAdminOrSuperAdmin()
  );
}
```

### Pattern 3: Role-Based Write
```firestore
match /nav/{navId} {
  allow read: if true;
  allow write: if isEditorOrUp() && isValidNav();
}
```

### Pattern 4: Admin Only Write
```firestore
match /settings/{docId} {
  allow read: if true;
  allow write: if isAdminOrSuperAdmin();
}
```

---

## Role Capabilities

### 🔓 Public (No Auth)
- ✅ Read: products, categories, nav, content, settings, offers, layout, announcements
- ❌ Write: Nothing

### 👤 User (Regular Customer)
- ✅ Read: Own profile, products, public collections
- ✅ Create: Orders (own userId only)
- ✅ Read: Own orders only
- ❌ Update: Cannot edit orders
- ❌ Delete: Nothing

### ✏️ Editor
- ✅ Read: All public + analytics
- ✅ Write: nav, content, layout, announcements
- ❌ Products, categories, orders

### 🔴 Admin
- ✅ Read: All collections
- ✅ Write: products, categories, settings, offers
- ✅ Update: order status only (not create)
- ❌ Delete: orders, users (SuperAdmin only)

### 🔐 SuperAdmin
- ✅ CRUD: Everything
- ✅ Delete: orders, users, products
- ✅ Manage: roles, app config

---

## Critical Rules

### Orders (Most Important)
```firestore
match /orders/{orderId} {
  // Only authenticated user can create
  // userId MUST equal their auth.uid
  allow create: if isAuthenticated() && 
                   request.resource.data.userId == request.auth.uid;
  
  // Can only read own orders (unless admin)
  allow read: if isAuthenticated() && (
                   resource.data.userId == request.auth.uid ||
                   isAdminOrSuperAdmin()
                 );
  
  // Only admins can change status
  allow update: if isAdminOrSuperAdmin();
}
```

### User Profiles (Security)
```firestore
match /users/{userId} {
  // Can read own only
  allow read: if request.auth.uid == userId;
  
  // SuperAdmin can read all for management
  allow read: if isSuperAdmin();
  
  // Prevents role escalation on signup
  allow create: if request.auth.uid == userId && 
                   data.role == 'user';  // Must be user
  
  // Only SuperAdmin can promote roles
  allow update: if isSuperAdmin();
}
```

---

## Validation Functions Quick Lookup

| Function | Checks |
|----------|--------|
| `isAuthenticated()` | `request.auth != null` |
| `getUserRole()` | Fetch from `/users/{uid}.role` |
| `isSuperAdmin()` | `role == 'superAdmin'` |
| `isAdminOrSuperAdmin()` | `role in ['admin', 'superAdmin']` |
| `isEditorOrUp()` | `role in ['editor', 'admin', 'superAdmin']` |
| `isValidProduct()` | Has: name, price, imagePrimary, category + size validation |
| `isValidCategory()` | Has: name, slug + size validation |
| `isValidNav()` | Has: label, link + size validation |
| `isValidOrder()` | Has: userId, items (non-empty), total (>0), status, createdAt |
| `isValidContent()` | All fields optional, size-limited |

---

## Common Security Tests

### Test: User Can't Read Others' Orders
```javascript
// As user A, try to read user B's order
// Expected: PERMISSION_DENIED

// Admin reading user B's order
// Expected: SUCCESS
```

### Test: User Can't Escalate to Admin
```javascript
// As user, create: { role: 'admin', ... }
// Expected: PERMISSION_DENIED (role must be 'user')
```

### Test: Order Status is Immutable by User
```javascript
// User tries: orders/{id}.update({ status: 'completed' })
// Expected: PERMISSION_DENIED

// Admin updates status: SUCCESS
```

### Test: Anonymous Can Read Products
```javascript
// No auth, read: products/{productId}
// Expected: SUCCESS
```

---

## Deployment Checklist

```bash
# 1. Validate rules locally
firebase emulators:start --only firestore

# 2. Run integration tests
npm test

# 3. Deploy rules
firebase deploy --only firestore:rules

# 4. Monitor in console
# Firebase > Your Project > Firestore > Rules
```

### Post-Deployment
- [ ] Monitor error logs (no high permission denials)
- [ ] Check usage metrics (no unexpected spikes)
- [ ] User testing: Can customers place orders?
- [ ] Admin testing: Can admins manage products?
- [ ] Public testing: Can anonymous view storefront?

---

## Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| "Missing or insufficient permissions" | User lacks role | Promote in Firebase Console |
| "Document doesn't exist" | User doc not created | Auto-created on signup validation |
| "Field validation failed" | Data doesn't pass `isValid*()` | Check field types/lengths |
| "User's userId != order.userId" | Trying to create order for someone else | Can only create own orders |

---

## Real-World Flows

### Customer Checkout
```
1. User authenticated (Firebase Auth)
2. Client calls: savOrder({ userId: auth.uid, items, total, ... })
3. Rules check: isAuthenticated() ✅ && userId==auth.uid ✅ && isValidOrder() ✅
4. Order written to Firestore
5. Customer sees order in history
```

### Admin Manages Product
```
1. Admin authenticated (role='admin' in Firestore)
2. Admin UI calls: updateProduct({ name, price, ... })
3. Rules check: isAdminOrSuperAdmin() ✅ && isValidProduct() ✅
4. Product updated
5. Frontend reflects new price
```

### Editor Updates Homepage
```
1. Editor authenticated (role='editor' in Firestore)
2. Editor calls: updateContent({ heroTitle: '...' })
3. Rules check: isEditorOrUp() ✅ && isValidContent() ✅
4. Content updated, homepage refreshed
```

---

## Security Principles

✅ **Least Privilege:** Users get minimum needed access  
✅ **Role-Based:** Permissions tied to Firestore role field  
✅ **Data Isolation:** Users can only access own orders  
✅ **Validation:** Data structure enforced before write  
✅ **Audit Trail:** All operations tracked by Firestore  
✅ **Public/Private:** Content/Config separate collections  
✅ **Default Deny:** Undefined paths explicitly denied  

---

Last Updated: April 19, 2026
