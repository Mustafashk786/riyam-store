import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'node:fs';

function loadServiceAccount() {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson) {
    return JSON.parse(inlineJson);
  }

  const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (filePath) {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  }

  throw new Error('Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH before running this script.');
}

async function main() {
  const keepSuperAdminEmail = (process.env.KEEP_SUPERADMIN_EMAIL || '').trim().toLowerCase();
  if (!keepSuperAdminEmail) {
    throw new Error('Set KEEP_SUPERADMIN_EMAIL to the only account that should remain superAdmin.');
  }

  if (!getApps().length) {
    initializeApp({ credential: cert(loadServiceAccount()) });
  }

  const db = getFirestore();
  const usersSnapshot = await db.collection('users').get();

  if (usersSnapshot.empty) {
    console.log('No users found. Nothing to update.');
    return;
  }

  const users = usersSnapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ref: docSnap.ref,
    data: docSnap.data()
  }));

  const keeper = users.find((u) => (u.data.email || '').toLowerCase() === keepSuperAdminEmail);
  if (!keeper) {
    throw new Error(`No user found with KEEP_SUPERADMIN_EMAIL=${keepSuperAdminEmail}`);
  }

  let updates = 0;
  let batch = db.batch();
  let opsInBatch = 0;

  for (const user of users) {
    const currentRole = user.data.role || 'user';
    let targetRole = currentRole;

    if (user.id === keeper.id) {
      targetRole = 'superAdmin';
    } else if (currentRole === 'superAdmin' || !currentRole) {
      targetRole = 'user';
    }

    if (targetRole !== currentRole) {
      batch.update(user.ref, { role: targetRole });
      opsInBatch += 1;
      updates += 1;
    }

    if (opsInBatch === 450) {
      await batch.commit();
      batch = db.batch();
      opsInBatch = 0;
    }
  }

  if (opsInBatch > 0) {
    await batch.commit();
  }

  console.log(`Updated ${updates} user document(s). Kept superAdmin: ${keepSuperAdminEmail}`);
}

main().catch((error) => {
  console.error('Role migration failed:', error.message);
  process.exit(1);
});
