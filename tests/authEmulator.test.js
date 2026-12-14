import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
  setDoc,
} from 'firebase/firestore';

const appsToClean = [];

after(async () => {
  for (const app of appsToClean) {
    await deleteApp(app);
  }
});

test('Firebase SDK initializes and completes real Email/Password signup + signin against Auth & Firestore emulators', async () => {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: 'demo-preptrack-rules-test.firebaseapp.com',
      projectId: 'demo-preptrack-rules-test',
      appId: '1:000000000000:web:demo',
    },
    'auth-emulator-verify'
  );
  appsToClean.push(app);

  const auth = getAuth(app);
  const db = getFirestore(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
    disableWarnings: true,
  });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);

  const email = `student_${Date.now()}@preptrack.test`;
  const password = 'StrongPassword123!';

  // 1. Register with Email/Password
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  assert.ok(cred.user.uid);
  assert.equal(cred.user.email, email);

  // 2. Write initial student profile under Firestore security rules
  await setDoc(doc(db, 'users', cred.user.uid), {
    uid: cred.user.uid,
    email,
    displayName: 'Test Aspirant',
    role: 'student',
    selectedExam: 'JEE',
    instituteId: null,
    batchIds: [],
  });

  // 3. Verify student cannot escalate to admin or teacher
  await assert.rejects(
    setDoc(
      doc(db, 'users', cred.user.uid),
      { role: 'admin' },
      { merge: true }
    )
  );

  // 4. Sign out and sign back in with Email/Password
  await signOut(auth);
  const signedIn = await signInWithEmailAndPassword(auth, email, password);
  assert.equal(signedIn.user.uid, cred.user.uid);

  const profileSnap = await getDoc(doc(db, 'users', cred.user.uid));
  assert.equal(profileSnap.exists(), true);
  assert.equal(profileSnap.data().role, 'student');
});
