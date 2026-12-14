import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../config/firebase';
import { DEFAULT_PARENT_SHARING } from './userService';

/**
 * Fetches batches assigned to the signed-in teacher inside their verified institute.
 */
export async function fetchTeacherBatches(instituteId, teacherUid) {
  if (!db || !instituteId || !teacherUid) return [];
  const q = query(
    collection(db, 'institutes', instituteId, 'batches'),
    where('teacherUids', 'array-contains', teacherUid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Fetches announcements for a batch assigned to the teacher or student.
 */
export async function fetchBatchAnnouncements(instituteId, batchId) {
  if (!db || !instituteId || !batchId) return [];
  const q = query(
    collection(db, 'institutes', instituteId, 'batches', batchId, 'announcements'),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function postBatchAnnouncement(instituteId, batchId, payload) {
  if (!db) throw new Error('Firestore not initialized.');
  await addDoc(
    collection(db, 'institutes', instituteId, 'batches', batchId, 'announcements'),
    {
      title: payload.title.trim(),
      message: payload.message.trim(),
      authorUid: payload.authorUid,
      authorName: payload.authorName || 'Teacher',
      createdAt: serverTimestamp(),
    }
  );
}

/**
 * Loads permitted student data for either an authorized Teacher or a linked Parent.
 * Parent reads respect the student's `sharingSettings/parents` flags and match Firestore rules.
 */
export async function fetchPermittedStudentSnapshot(studentUid, observerRole) {
  if (!db || !studentUid) return null;

  const studentSnap = await getDoc(doc(db, 'students', studentUid));
  const studentProfile = studentSnap.exists()
    ? { uid: studentUid, ...studentSnap.data() }
    : { uid: studentUid, displayName: 'Student', selectedExam: 'JEE' };

  let permissions = {
    shareSyllabusProgress: true,
    shareMockScores: true,
    shareStudyHours: true,
    shareTasksAndRevisions: true,
    shareErrorLogs: true,
  };

  if (observerRole === 'parent') {
    const shareSnap = await getDoc(
      doc(db, 'students', studentUid, 'sharingSettings', 'parents')
    );
    permissions = shareSnap.exists()
      ? { ...DEFAULT_PARENT_SHARING, ...shareSnap.data() }
      : DEFAULT_PARENT_SHARING;
  }

  const result = {
    student: studentProfile,
    permissions,
    syllabusProgress: {},
    mockTests: [],
    studySessions: [],
    tasks: [],
    revisions: [],
    errorLogs: [],
  };

  if (permissions.shareSyllabusProgress) {
    const snap = await getDocs(
      collection(db, 'students', studentUid, 'syllabusProgress')
    );
    snap.forEach((d) => {
      result.syllabusProgress[d.id] = { id: d.id, ...d.data() };
    });
  }

  if (permissions.shareMockScores) {
    const snap = await getDocs(collection(db, 'students', studentUid, 'mockTests'));
    result.mockTests = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  if (permissions.shareStudyHours) {
    const snap = await getDocs(
      collection(db, 'students', studentUid, 'studySessions')
    );
    result.studySessions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  if (permissions.shareTasksAndRevisions && observerRole === 'parent') {
    const [taskSnap, revSnap] = await Promise.all([
      getDocs(collection(db, 'students', studentUid, 'tasks')),
      getDocs(collection(db, 'students', studentUid, 'revisions')),
    ]);
    result.tasks = taskSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    result.revisions = revSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  if (permissions.shareErrorLogs) {
    const snap = await getDocs(collection(db, 'students', studentUid, 'errorLogs'));
    result.errorLogs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  return result;
}

/**
 * Parent links for the signed-in parent user.
 */
export async function fetchParentLinksForParent(parentUid) {
  if (!db || !parentUid) return [];
  const q = query(
    collection(db, 'parentLinks'),
    where('parentUid', '==', parentUid),
    where('active', '==', true)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Platform Admin helpers
 */
export async function fetchAllInstitutes() {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'institutes'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchInstituteDetails(instituteId) {
  if (!db || !instituteId) return { teachers: [], batches: [] };
  const [teacherSnap, batchSnap] = await Promise.all([
    getDocs(collection(db, 'institutes', instituteId, 'teachers')),
    getDocs(collection(db, 'institutes', instituteId, 'batches')),
  ]);
  return {
    teachers: teacherSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    batches: batchSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

export async function callCreateInstitute(payload) {
  if (!functions) throw new Error('Firebase Functions not initialized.');
  const fn = httpsCallable(functions, 'createInstitute');
  const res = await fn(payload);
  return res.data;
}

export async function callProvisionTeacher(payload) {
  if (!functions) throw new Error('Firebase Functions not initialized.');
  const fn = httpsCallable(functions, 'provisionTeacher');
  const res = await fn(payload);
  return res.data;
}

export async function callUpsertBatch(payload) {
  if (!functions) throw new Error('Firebase Functions not initialized.');
  const fn = httpsCallable(functions, 'upsertBatch');
  const res = await fn(payload);
  return res.data;
}
