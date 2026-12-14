import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_PARENT_SHARING } from '../services/userService';
import { orderedQuery } from '../services/studentDataService';
import { StudentDataContext } from './studentDataContextValue';

const EMPTY_DATA = {
  syllabusProgress: {},
  customChapters: [],
  tasks: [],
  studySessions: [],
  mockTests: [],
  mockAttempts: [],
  pyqLogs: [],
  pyqAttempts: {},
  customQuestions: [],
  dppAttempts: [],
  revisions: [],
  errorLogs: [],
  notes: [],
  sharingSettings: DEFAULT_PARENT_SHARING,
  parentLinks: [],
  parentInvites: [],
};

/**
 * Subscribes to the signed-in student's real Firestore subcollections.
 * Surfaces Firestore listener errors openly instead of swallowing them.
 */
export function StudentDataProvider({ children }) {
  const { user, role } = useAuth();
  const [data, setData] = useState(EMPTY_DATA);
  const [loadedUid, setLoadedUid] = useState('');
  const [dataError, setDataError] = useState('');

  const isStudentActive = Boolean(db && user?.uid && role === 'student');

  useEffect(() => {
    if (!isStudentActive) return undefined;

    const uid = user.uid;
    const unsubs = [];
    const onErr = (err) => {
      setDataError(err?.message || 'Unable to sync data with Firestore.');
      setLoadedUid(uid);
    };

    unsubs.push(
      onSnapshot(
        collection(db, 'students', uid, 'syllabusProgress'),
        (snap) => {
          const map = {};
          snap.forEach((d) => {
            map[d.id] = { id: d.id, ...d.data() };
          });
          setData((prev) => ({ ...prev, syllabusProgress: map }));
          setDataError('');
          setLoadedUid(uid);
        },
        onErr
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'students', uid, 'pyqAttempts'),
        (snap) => {
          const map = {};
          snap.forEach((d) => {
            map[d.id] = { id: d.id, ...d.data() };
          });
          setData((prev) => ({ ...prev, pyqAttempts: map }));
        },
        onErr
      )
    );

    const listSubs = [
      ['customChapters', orderedQuery(uid, 'customChapters', 'createdAt')],
      ['tasks', orderedQuery(uid, 'tasks', 'createdAt')],
      ['studySessions', orderedQuery(uid, 'studySessions', 'createdAt')],
      ['mockTests', orderedQuery(uid, 'mockTests', 'createdAt')],
      ['mockAttempts', orderedQuery(uid, 'mockAttempts', 'createdAt')],
      ['pyqLogs', orderedQuery(uid, 'pyqLogs', 'createdAt')],
      ['customQuestions', orderedQuery(uid, 'customQuestions', 'createdAt')],
      ['dppAttempts', orderedQuery(uid, 'dppAttempts', 'createdAt')],
      ['revisions', orderedQuery(uid, 'revisions', 'updatedAt')],
      ['errorLogs', orderedQuery(uid, 'errorLogs', 'createdAt')],
      ['notes', orderedQuery(uid, 'notes', 'createdAt')],
    ];

    for (const [key, q] of listSubs) {
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            setData((prev) => ({ ...prev, [key]: items }));
          },
          onErr
        )
      );
    }

    unsubs.push(
      onSnapshot(
        doc(db, 'students', uid, 'sharingSettings', 'parents'),
        (snap) => {
          setData((prev) => ({
            ...prev,
            sharingSettings: snap.exists()
              ? { ...DEFAULT_PARENT_SHARING, ...snap.data() }
              : DEFAULT_PARENT_SHARING,
          }));
        },
        onErr
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'parentLinks'), where('studentUid', '==', uid)),
        (snap) => {
          const links = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setData((prev) => ({ ...prev, parentLinks: links }));
        },
        onErr
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'parentInvites'), where('studentUid', '==', uid)),
        (snap) => {
          const invites = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setData((prev) => ({ ...prev, parentInvites: invites }));
        },
        onErr
      )
    );

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [isStudentActive, user?.uid]);

  const effectiveData = isStudentActive ? data : EMPTY_DATA;
  const loading = isStudentActive && loadedUid !== user?.uid;

  return (
    <StudentDataContext.Provider
      value={{
        ...effectiveData,
        loading,
        dataError,
        clearDataError: () => setDataError(''),
      }}
    >
      {children}
    </StudentDataContext.Provider>
  );
}
