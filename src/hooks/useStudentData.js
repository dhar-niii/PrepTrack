import { useContext } from 'react';
import { StudentDataContext } from '../context/studentDataContextValue';

export function useStudentData() {
  const context = useContext(StudentDataContext);
  if (!context) {
    throw new Error('useStudentData must be used inside a StudentDataProvider');
  }
  return context;
}
