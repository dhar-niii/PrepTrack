import { useContext } from 'react';
import { AuthContext } from '../context/authContextValue';

/**
 * Custom hook to access real Firebase Authentication and role state.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
