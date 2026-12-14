import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const DEFAULT_PARENT_SHARING = {
  shareSyllabusProgress: true,
  shareMockScores: true,
  shareStudyHours: true,
  shareTasksAndRevisions: false,
  shareErrorLogs: false,
};

/**
 * Ensures a Firestore `users/{uid}` document exists on sign-in / registration.
 * Self-registration can only initialize `student` or `parent` profiles.
 * Privileged roles (`teacher`, `admin`) are provisioned via Admin SDK / Cloud Functions.
 */
export async function ensureUserProfile(firebaseUser, options = {}) {
  if (!db || !firebaseUser) return null;

  const userRef = doc(db, 'users', firebaseUser.uid);
  const existing = await getDoc(userRef);

  if (existing.exists()) {
    return existing.data();
  }

  const requestedRole = options.role === 'parent' ? 'parent' : 'student';
  const savedExam = localStorage.getItem('preptrack_selected_exam');
  const initialExam = savedExam === 'NEET' ? 'NEET' : 'JEE';

  const newProfile = {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName:
      options.displayName ||
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'PrepTrack User',
    role: requestedRole,
    selectedExam: initialExam,
    instituteId: null,
    batchIds: [],
    dailyGoalHours: 6,
    remindersEnabled: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(userRef, newProfile);

  // Initialize student root doc and default student-controlled parent sharing toggles
  if (requestedRole === 'student') {
    await setDoc(
      doc(db, 'students', firebaseUser.uid),
      {
        uid: firebaseUser.uid,
        displayName: newProfile.displayName,
        email: newProfile.email,
        selectedExam: initialExam,
        instituteId: null,
        batchIds: [],
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await setDoc(
      doc(db, 'students', firebaseUser.uid, 'sharingSettings', 'parents'),
      {
        ...DEFAULT_PARENT_SHARING,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  return newProfile;
}

/**
 * Updates the signed-in user's exam preference (`JEE` or `NEET`) in Firestore.
 */
export async function updateUserExamPreference(uid, exam) {
  if (!db || !uid) return;
  const safeExam = exam === 'NEET' ? 'NEET' : 'JEE';

  await updateDoc(doc(db, 'users', uid), {
    selectedExam: safeExam,
    updatedAt: serverTimestamp(),
  });

  // Mirror on student record if it exists
  const studentRef = doc(db, 'students', uid);
  const studentSnap = await getDoc(studentRef);
  if (studentSnap.exists()) {
    await updateDoc(studentRef, {
      selectedExam: safeExam,
      updatedAt: serverTimestamp(),
    });
  }
}

/**
 * Updates student/user study preferences (daily goal hours, reminder toggle, display name).
 */
export async function updateUserPreferences(uid, updates) {
  if (!db || !uid) return;
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}
