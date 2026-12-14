import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { computeNextRevisionDate } from '../utils/studyIntelligence';

function studentSubcollection(uid, name) {
  return collection(db, 'students', uid, name);
}

function studentDoc(uid, subcollectionName, docId) {
  return doc(db, 'students', uid, subcollectionName, docId);
}

/**
 * Syllabus Progress & Custom Chapters
 */
export async function saveChapterProgress(uid, chapter, updates) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  const ref = studentDoc(uid, 'syllabusProgress', chapter.id);
  await setDoc(
    ref,
    {
      chapterId: chapter.id,
      exam: chapter.exam,
      subject: chapter.subject,
      title: chapter.title,
      ...updates,
      updatedAt: serverTimestamp(),
      lastUpdatedMs: Date.now(),
    },
    { merge: true }
  );
}

export async function addCustomChapter(uid, chapter) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  const docRef = await addDoc(studentSubcollection(uid, 'customChapters'), {
    exam: chapter.exam,
    subject: chapter.subject,
    unit: (chapter.unit || 'Custom').trim(),
    title: chapter.title.trim(),
    weightage: chapter.weightage || 'Medium',
    topics: Array.isArray(chapter.topics) ? chapter.topics : [],
    isCustom: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateCustomChapter(uid, chapterId, updates) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'customChapters', chapterId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCustomChapter(uid, chapterId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'customChapters', chapterId));
}

/**
 * Study Planner Tasks (Create, Update, Toggle, Delete)
 */
export async function addStudentTask(uid, task) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'tasks'), {
    title: task.title.trim(),
    subject: task.subject || 'General',
    chapter: (task.chapter || '').trim(),
    priority: task.priority || 'Medium',
    dueDate: task.dueDate || '',
    dueTime: task.dueTime || '',
    exam: task.exam || 'JEE Main',
    completed: false,
    source: task.source || 'manual',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateStudentTask(uid, taskId, updates) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'tasks', taskId), {
    ...updates,
    title: updates.title !== undefined ? updates.title.trim() : undefined,
    chapter: updates.chapter !== undefined ? updates.chapter.trim() : undefined,
    updatedAt: serverTimestamp(),
  });
}

export async function toggleStudentTask(uid, taskId, completed) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'tasks', taskId), {
    completed: Boolean(completed),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteStudentTask(uid, taskId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'tasks', taskId));
}

/**
 * Focus Timer Study Sessions
 */
export async function logStudySession(uid, session) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'studySessions'), {
    subject: session.subject,
    exam: session.exam,
    mode: session.mode || 'Focus',
    durationMinutes: Number(session.durationMinutes || 0),
    notes: (session.notes || '').trim(),
    completedAt: serverTimestamp(),
    completedAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function deleteStudySession(uid, sessionId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'studySessions', sessionId));
}

/**
 * Mock Tests & Timed Mock Attempts
 */
export async function addMockTest(uid, test) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'mockTests'), {
    title: test.title.trim(),
    exam: test.exam,
    durationMinutes: Number(test.durationMinutes || 180),
    markingScheme: test.markingScheme || { correct: 4, incorrect: -1, unattempted: 0 },
    questions: Array.isArray(test.questions) ? test.questions : [],
    score: Number(test.score || 0),
    maxMarks: Number(test.maxMarks || 0),
    accuracy: Number(test.accuracy || 0),
    weakTopics: Array.isArray(test.weakTopics) ? test.weakTopics : [],
    takenAt: test.takenAt || new Date().toISOString().slice(0, 10),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMockTest(uid, testId, updates) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'mockTests', testId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMockTest(uid, testId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'mockTests', testId));
}

export async function saveMockAttempt(uid, attempt) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'mockAttempts'), {
    testId: attempt.testId,
    testTitle: attempt.testTitle,
    exam: attempt.exam,
    markingScheme: attempt.markingScheme,
    answers: attempt.answers || {},
    score: Number(attempt.score),
    maxMarks: Number(attempt.maxMarks),
    correctCount: Number(attempt.correctCount),
    incorrectCount: Number(attempt.incorrectCount),
    unattemptedCount: Number(attempt.unattemptedCount),
    accuracy: Number(attempt.accuracy),
    timeSpentSeconds: Number(attempt.timeSpentSeconds || 0),
    weakTopics: Array.isArray(attempt.weakTopics) ? attempt.weakTopics : [],
    submittedAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

/**
 * PYQ & Practice Question Attempts + Custom Verified PYQs + Manual Logs
 */
export async function savePyqAttempt(uid, questionId, attempt) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await setDoc(
    studentDoc(uid, 'pyqAttempts', questionId),
    {
      questionId,
      exam: attempt.exam,
      subject: attempt.subject,
      chapter: attempt.chapter,
      selectedAnswer: attempt.selectedAnswer ?? null,
      attempted: Boolean(attempt.attempted),
      isCorrect: Boolean(attempt.isCorrect),
      markedForReview: Boolean(attempt.markedForReview),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function addCustomPyqQuestion(uid, question) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'customQuestions'), {
    exam: question.exam,
    subject: question.subject,
    chapter: question.chapter.trim(),
    year: question.year ? String(question.year).trim() : '',
    verifiedPyq: Boolean(question.verifiedPyq),
    type: question.type || 'mcq',
    prompt: question.prompt.trim(),
    options: Array.isArray(question.options) ? question.options : [],
    correctAnswer: String(question.correctAnswer).trim(),
    explanation: question.explanation.trim(),
    createdAt: serverTimestamp(),
  });
}

export async function deleteCustomPyqQuestion(uid, questionId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'customQuestions', questionId));
}

export async function addPyqLog(uid, log) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'pyqLogs'), {
    exam: log.exam,
    subject: log.subject,
    chapter: log.chapter.trim(),
    yearRange: log.yearRange.trim(),
    attempted: Number(log.attempted || 0),
    correct: Number(log.correct || 0),
    createdAt: serverTimestamp(),
  });
}

export async function deletePyqLog(uid, logId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'pyqLogs', logId));
}

/**
 * DPP Attempts
 */
export async function saveDppAttempt(uid, attempt) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'dppAttempts'), {
    dppId: attempt.dppId,
    dppTitle: attempt.dppTitle,
    exam: attempt.exam,
    subject: attempt.subject,
    chapter: attempt.chapter,
    answers: attempt.answers || {},
    incorrectQuestionIds: attempt.incorrectQuestionIds || [],
    score: Number(attempt.score),
    totalQuestions: Number(attempt.totalQuestions),
    accuracy: Number(attempt.accuracy),
    submittedAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

/**
 * Revision Hub (Spaced Repetition + Custom Dates + History)
 */
export async function upsertRevisionEntry(uid, entry) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  const nowMs = Date.now();
  const nextMs = entry.customNextDate
    ? Date.parse(`${entry.customNextDate}T09:00:00`)
    : computeNextRevisionDate(entry.confidence, nowMs);

  if (entry.id) {
    const existingSnap = await getDoc(studentDoc(uid, 'revisions', entry.id));
    const existingHistory = existingSnap.exists()
      ? existingSnap.data().history || []
      : [];

    const historyEntry = {
      revisedAtMs: nowMs,
      confidence: Number(entry.confidence || 3),
      notes: (entry.notes || '').trim(),
    };

    await updateDoc(studentDoc(uid, 'revisions', entry.id), {
      subject: entry.subject,
      chapterTitle: entry.chapterTitle.trim(),
      confidence: Number(entry.confidence),
      completed: entry.completed !== undefined ? Boolean(entry.completed) : true,
      revisionCount: Number(entry.revisionCount || 1) + (entry.markCompleted ? 1 : 0),
      lastRevisedAt: entry.markCompleted ? nowMs : entry.lastRevisedAt || nowMs,
      nextRevisionAt: nextMs,
      history: entry.markCompleted
        ? [historyEntry, ...existingHistory].slice(0, 20)
        : existingHistory,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  await addDoc(studentSubcollection(uid, 'revisions'), {
    exam: entry.exam,
    subject: entry.subject,
    chapterTitle: entry.chapterTitle.trim(),
    confidence: Number(entry.confidence || 3),
    completed: false,
    revisionCount: 0,
    lastRevisedAt: null,
    nextRevisionAt: nextMs,
    history: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateRevisionEntry(uid, revisionId, updates) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'revisions', revisionId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteRevisionEntry(uid, revisionId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'revisions', revisionId));
}

/**
 * Error Log (Create, Edit, Repeat Count, Resolve, Delete)
 */
export async function addErrorLog(uid, entry) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'errorLogs'), {
    exam: entry.exam,
    subject: entry.subject,
    chapter: entry.chapter.trim(),
    questionTopic: (entry.questionTopic || entry.chapter).trim(),
    errorType: entry.errorType || 'Conceptual',
    mistakeNote: (entry.mistakeNote || '').trim(),
    takeaway: entry.takeaway.trim(),
    repeatCount: 1,
    resolved: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateErrorLog(uid, errorId, updates) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'errorLogs', errorId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function toggleErrorResolved(uid, errorId, resolved) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'errorLogs', errorId), {
    resolved: Boolean(resolved),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteErrorLog(uid, errorId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'errorLogs', errorId));
}

/**
 * Formula & Notes (Create, Edit, Delete)
 */
export async function addStudentNote(uid, note) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await addDoc(studentSubcollection(uid, 'notes'), {
    exam: note.exam,
    subject: note.subject,
    chapter: note.chapter.trim(),
    title: note.title.trim(),
    content: note.content.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateStudentNote(uid, noteId, updates) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await updateDoc(studentDoc(uid, 'notes', noteId), {
    ...updates,
    chapter: updates.chapter !== undefined ? updates.chapter.trim() : undefined,
    title: updates.title !== undefined ? updates.title.trim() : undefined,
    content: updates.content !== undefined ? updates.content.trim() : undefined,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteStudentNote(uid, noteId) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await deleteDoc(studentDoc(uid, 'notes', noteId));
}

/**
 * Student-controlled Parent Sharing & Invitations (Spark-plan compatible via Firestore transaction)
 */
export async function updateParentSharingSettings(uid, permissions) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  await setDoc(
    doc(db, 'students', uid, 'sharingSettings', 'parents'),
    {
      ...permissions,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function generateParentInviteCode(uid, studentName) {
  if (!db || !uid) throw new Error('Firestore not initialized.');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'PT-';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

  await setDoc(doc(db, 'parentInvites', code), {
    code,
    studentUid: uid,
    studentName: studentName || 'Student',
    used: false,
    expiresAt,
    createdAt: serverTimestamp(),
  });

  return { code, expiresAt };
}

export async function revokeParentLink(linkId) {
  if (!db) throw new Error('Firestore not initialized.');
  await deleteDoc(doc(db, 'parentLinks', linkId));
}

/**
 * Redeems a student-generated parent invitation directly via Firestore Transaction,
 * enforced by `firestore.rules` (works on free Spark plan without Cloud Functions).
 */
export async function redeemParentInviteCode(inviteCode, parentUser) {
  if (!db) throw new Error('Firestore not initialized.');
  if (!parentUser?.uid) throw new Error('You must be signed in as a Parent.');

  const cleanCode = String(inviteCode || '').trim().toUpperCase();
  if (!cleanCode) throw new Error('Please enter a valid invite code.');

  const inviteRef = doc(db, 'parentInvites', cleanCode);

  return runTransaction(db, async (tx) => {
    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists()) {
      throw new Error('Invalid parent invitation code.');
    }

    const invite = inviteSnap.data();
    if (invite.used) {
      throw new Error('This invitation code has already been used.');
    }

    const expiresMs =
      typeof invite.expiresAt?.toMillis === 'function'
        ? invite.expiresAt.toMillis()
        : Date.parse(invite.expiresAt);
    if (expiresMs && expiresMs < Date.now()) {
      throw new Error('This invitation code has expired. Ask the student for a new code.');
    }

    if (invite.studentUid === parentUser.uid) {
      throw new Error('You cannot redeem your own invitation code.');
    }

    const linkId = `${invite.studentUid}_${parentUser.uid}`;
    const linkRef = doc(db, 'parentLinks', linkId);

    tx.update(inviteRef, {
      used: true,
      redeemedBy: parentUser.uid,
      redeemedAt: serverTimestamp(),
    });

    tx.set(linkRef, {
      id: linkId,
      studentUid: invite.studentUid,
      studentName: invite.studentName || 'Student',
      parentUid: parentUser.uid,
      parentEmail: parentUser.email || '',
      parentName: parentUser.displayName || 'Parent',
      inviteCode: cleanCode,
      active: true,
      createdAt: serverTimestamp(),
    });

    return {
      studentUid: invite.studentUid,
      studentName: invite.studentName || 'Student',
      linkId,
    };
  });
}

export function orderedQuery(uid, subcollectionName, orderField = 'createdAt') {
  return query(studentSubcollection(uid, subcollectionName), orderBy(orderField, 'desc'));
}
