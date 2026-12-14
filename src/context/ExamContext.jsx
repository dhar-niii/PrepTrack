import { useState } from 'react';
import { ExamContext } from './examContextValue';
import { useAuth } from '../hooks/useAuth';
import { updateUserExamPreference } from '../services/userService';

const STORAGE_KEY = 'preptrack_selected_exam';

/**
 * Provides the active examination track ('JEE' or 'NEET') across the app.
 * Syncs with Firestore `users/{uid}.selectedExam` when authenticated,
 * with localStorage fallback for fast initial render.
 */
export function ExamProvider({ children }) {
  const { user, profile } = useAuth();
  const [localExam, setLocalExam] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'NEET' ? 'NEET' : 'JEE';
  });

  const selectedExam =
    profile?.selectedExam === 'JEE' || profile?.selectedExam === 'NEET'
      ? profile.selectedExam
      : localExam;

  function setSelectedExam(nextExam) {
    const safeExam = nextExam === 'NEET' ? 'NEET' : 'JEE';
    setLocalExam(safeExam);
    localStorage.setItem(STORAGE_KEY, safeExam);

    if (user?.uid) {
      updateUserExamPreference(user.uid, safeExam).catch(() => {
        // Non-blocking: local state remains responsive while Firestore retries/logs
      });
    }
  }

  return (
    <ExamContext.Provider value={{ selectedExam, setSelectedExam }}>
      {children}
    </ExamContext.Provider>
  );
}
