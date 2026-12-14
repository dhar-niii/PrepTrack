import { initializeApp, getApps } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || (useEmulator ? 'demo-api-key' : ''),
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    (useEmulator ? 'demo-preptrack.firebaseapp.com' : ''),
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    (useEmulator ? 'demo-preptrack' : ''),
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    (useEmulator ? 'demo-preptrack.appspot.com' : ''),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    (useEmulator ? '1:000000000000:web:demo' : ''),
};

export const isFirebaseConfigured = Boolean(
  useEmulator ||
    (firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId)
);

export const FIREBASE_STATUS = {
  connected: isFirebaseConfigured,
  useEmulator,
  modeLabel: !isFirebaseConfigured
    ? 'Firebase Not Configured'
    : useEmulator
      ? 'Firebase Emulator Mode'
      : 'Firebase Connected',
};

let app = null;
let auth = null;
let db = null;
let functions = null;
let emulatorsConnected = false;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  functions = getFunctions(app);

  if (useEmulator && !emulatorsConnected) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    emulatorsConnected = true;
  }
}

export { app, auth, db, functions };
