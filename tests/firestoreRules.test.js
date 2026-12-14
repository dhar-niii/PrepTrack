import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc } from 'firebase/firestore';

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-preptrack-rules-test',
    firestore: {
      rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

test('Student cannot assign themselves teacher or admin roles on create or update', async () => {
  const studentDb = testEnv.authenticatedContext('student-1').firestore();

  await assertFails(
    setDoc(doc(studentDb, 'users', 'student-1'), {
      uid: 'student-1',
      role: 'teacher',
      instituteId: null,
      batchIds: [],
    })
  );
  await assertFails(
    setDoc(doc(studentDb, 'users', 'student-1'), {
      uid: 'student-1',
      role: 'admin',
      instituteId: null,
      batchIds: [],
    })
  );

  await assertSucceeds(
    setDoc(doc(studentDb, 'users', 'student-1'), {
      uid: 'student-1',
      role: 'student',
      instituteId: null,
      batchIds: [],
      selectedExam: 'JEE',
    })
  );

  await assertFails(
    updateDoc(doc(studentDb, 'users', 'student-1'), { role: 'admin' })
  );
  await assertFails(
    updateDoc(doc(studentDb, 'users', 'student-1'), { role: 'teacher' })
  );
  await assertFails(
    updateDoc(doc(studentDb, 'users', 'student-1'), { instituteId: 'inst-1' })
  );
  await assertFails(
    updateDoc(doc(studentDb, 'users', 'student-1'), { batchIds: ['batch-1'] })
  );

  await assertSucceeds(
    updateDoc(doc(studentDb, 'users', 'student-1'), { selectedExam: 'NEET' })
  );
});

test('Student owns and can write dppAttempts, pyqAttempts, customQuestions, and mockAttempts while other students are denied', async () => {
  const s1Db = testEnv.authenticatedContext('student-1').firestore();
  const s2Db = testEnv.authenticatedContext('student-2').firestore();

  await assertSucceeds(
    setDoc(doc(s1Db, 'students', 'student-1', 'dppAttempts', 'dpp-1'), {
      score: 3,
      totalQuestions: 3,
    })
  );
  await assertSucceeds(
    setDoc(doc(s1Db, 'students', 'student-1', 'pyqAttempts', 'pq-1'), {
      attempted: true,
      isCorrect: true,
    })
  );
  await assertSucceeds(
    setDoc(doc(s1Db, 'students', 'student-1', 'mockAttempts', 'ma-1'), {
      score: 12,
      maxMarks: 16,
    })
  );

  await assertFails(
    getDoc(doc(s2Db, 'students', 'student-1', 'dppAttempts', 'dpp-1'))
  );
  await assertFails(
    setDoc(doc(s2Db, 'students', 'student-1', 'mockAttempts', 'ma-2'), {
      score: 100,
    })
  );
});

test('Teachers can only read assigned students within their own institute', async () => {
  await testEnv.withSecurityRulesDisabled(async (adminCtx) => {
    const db = adminCtx.firestore();
    await setDoc(doc(db, 'students', 'student-a'), {
      uid: 'student-a',
      displayName: 'Student A',
      instituteId: 'inst-1',
      batchIds: ['batch-1'],
    });
    await setDoc(doc(db, 'students', 'student-a', 'syllabusProgress', 'ch-1'), {
      theory: true,
    });
    await setDoc(doc(db, 'students', 'student-b'), {
      uid: 'student-b',
      displayName: 'Student B',
      instituteId: 'inst-1',
      batchIds: ['batch-2'],
    });
    await setDoc(doc(db, 'students', 'student-b', 'syllabusProgress', 'ch-1'), {
      theory: true,
    });
    await setDoc(doc(db, 'students', 'student-other-inst'), {
      uid: 'student-other-inst',
      displayName: 'Student Other',
      instituteId: 'inst-2',
      batchIds: ['batch-9'],
    });

    await setDoc(doc(db, 'teacherStudentAccess', 'teacher-1_student-a'), {
      teacherUid: 'teacher-1',
      studentUid: 'student-a',
      instituteId: 'inst-1',
      batchId: 'batch-1',
    });
    await setDoc(
      doc(db, 'teacherStudentAccess', 'teacher-1_student-other-inst'),
      {
        teacherUid: 'teacher-1',
        studentUid: 'student-other-inst',
        instituteId: 'inst-2',
        batchId: 'batch-9',
      }
    );
  });

  const teacherDb = testEnv
    .authenticatedContext('teacher-1', {
      role: 'teacher',
      instituteId: 'inst-1',
    })
    .firestore();

  await assertSucceeds(
    getDoc(doc(teacherDb, 'students', 'student-a', 'syllabusProgress', 'ch-1'))
  );
  await assertFails(
    setDoc(
      doc(teacherDb, 'students', 'student-a', 'syllabusProgress', 'ch-1'),
      { theory: false }
    )
  );
  await assertFails(
    getDoc(doc(teacherDb, 'students', 'student-b', 'syllabusProgress', 'ch-1'))
  );
  await assertFails(
    getDoc(doc(teacherDb, 'students', 'student-other-inst'))
  );
});

test('Parents can redeem valid invite and read ONLY permitted student collections', async () => {
  await testEnv.withSecurityRulesDisabled(async (adminCtx) => {
    const db = adminCtx.firestore();
    await setDoc(doc(db, 'students', 'student-1'), {
      uid: 'student-1',
      displayName: 'Student One',
      instituteId: null,
      batchIds: [],
    });
    await setDoc(doc(db, 'students', 'student-1', 'sharingSettings', 'parents'), {
      shareSyllabusProgress: true,
      shareMockScores: false,
      shareStudyHours: true,
      shareTasksAndRevisions: false,
      shareErrorLogs: false,
    });
    await setDoc(doc(db, 'students', 'student-1', 'syllabusProgress', 'ch-1'), {
      theory: true,
    });
    await setDoc(doc(db, 'students', 'student-1', 'mockTests', 'mock-1'), {
      score: 210,
    });
    await setDoc(doc(db, 'students', 'student-1', 'notes', 'note-1'), {
      title: 'Private Note',
    });
    await setDoc(doc(db, 'parentInvites', 'PT-ABC123'), {
      code: 'PT-ABC123',
      studentUid: 'student-1',
      studentName: 'Student One',
      used: false,
    });
  });

  const parentDb = testEnv
    .authenticatedContext('parent-1', { role: 'parent' })
    .firestore();
  const unlinkedParentDb = testEnv
    .authenticatedContext('parent-2', { role: 'parent' })
    .firestore();

  // Parent cannot list all invites
  await assertFails(getDocs(collection(parentDb, 'parentInvites')));

  // Parent with code CAN get the single invite and redeem link + mark used
  await assertSucceeds(getDoc(doc(parentDb, 'parentInvites', 'PT-ABC123')));
  await assertSucceeds(
    setDoc(doc(parentDb, 'parentLinks', 'student-1_parent-1'), {
      studentUid: 'student-1',
      parentUid: 'parent-1',
      inviteCode: 'PT-ABC123',
      active: true,
    })
  );
  await assertSucceeds(
    updateDoc(doc(parentDb, 'parentInvites', 'PT-ABC123'), {
      used: true,
      redeemedBy: 'parent-1',
    })
  );

  // Linked parent CAN read syllabusProgress (permitted)
  await assertSucceeds(
    getDoc(doc(parentDb, 'students', 'student-1', 'syllabusProgress', 'ch-1'))
  );

  // Linked parent CANNOT read mockTests (disabled) or private notes
  await assertFails(
    getDoc(doc(parentDb, 'students', 'student-1', 'mockTests', 'mock-1'))
  );
  await assertFails(
    getDoc(doc(parentDb, 'students', 'student-1', 'notes', 'note-1'))
  );

  // Linked parent CANNOT change sharingSettings
  await assertFails(
    updateDoc(
      doc(parentDb, 'students', 'student-1', 'sharingSettings', 'parents'),
      { shareMockScores: true }
    )
  );

  // Unlinked parent CANNOT forge a parentLink without valid invite
  await assertFails(
    setDoc(doc(unlinkedParentDb, 'parentLinks', 'student-1_parent-2'), {
      studentUid: 'student-1',
      parentUid: 'parent-2',
      inviteCode: 'PT-FAKE99',
      active: true,
    })
  );
});

test('Platform Admin can provision institutes while non-admins are denied', async () => {
  const adminDb = testEnv
    .authenticatedContext('admin-1', { role: 'admin' })
    .firestore();
  const studentDb = testEnv
    .authenticatedContext('student-1', { role: 'student' })
    .firestore();

  await assertSucceeds(
    setDoc(doc(adminDb, 'institutes', 'inst-1'), {
      id: 'inst-1',
      name: 'Apex Academy',
    })
  );

  await assertFails(
    setDoc(doc(studentDb, 'institutes', 'inst-2'), {
      id: 'inst-2',
      name: 'Unauthorized',
    })
  );
});
