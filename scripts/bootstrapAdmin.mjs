/**
 * One-time local bootstrap script for provisioning the initial Platform Admin.
 *
 * Usage (requires Firebase Admin service account credentials via GOOGLE_APPLICATION_CREDENTIALS
 * or Firebase Emulator via FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099):
 *   node scripts/bootstrapAdmin.mjs admin@example.com
 */
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: node scripts/bootstrapAdmin.mjs <admin-email>');
  process.exit(1);
}

initializeApp();

const auth = getAuth();
const db = getFirestore();

const user = await auth.getUserByEmail(email);
await auth.setCustomUserClaims(user.uid, { role: 'admin' });
await db.collection('users').doc(user.uid).set(
  {
    uid: user.uid,
    email: user.email || email,
    displayName: user.displayName || 'Platform Admin',
    role: 'admin',
    updatedAt: FieldValue.serverTimestamp(),
  },
  { merge: true }
);

console.log(`Provisioned Platform Admin custom claim for ${email} (${user.uid}).`);
