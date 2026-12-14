import { useContext } from 'react';
import { ExamContext } from '../context/examContextValue';
import { EXAM_OPTIONS } from '../data/exams';

/**
 * Custom hook to access the current exam selection and metadata from any component.
 */
export function useExam() {
  const context = useContext(ExamContext);
  if (!context) {
    throw new Error('useExam must be used inside an ExamProvider');
  }

  return {
    ...context,
    examMeta: EXAM_OPTIONS[context.selectedExam],
  };
}
