import { useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { ensureUserProfile } from '../services/userService';
import { AuthContext } from './authContextValue';

const SELF_SIGNUP_ROLES = new Set(['student', 'parent']);

/**
 * Resolves the effective user role safely:
 * - Custom claims (`teacher`, `admin`, `student`, `parent`) are authoritative.
 * - Client-stored profile.role is trusted only for non-privileged roles ('student' | 'parent').
 */
function resolveEffectiveRole(claimRole, profileRole) {
  if (
    claimRole === 'admin' ||
    claimRole === 'teacher' ||
    claimRole === 'parent' ||
    claimRole === 'student'
  ) {
    return claimRole;
  }
  if (profileRole === 'parent') return 'parent';
  return 'student';
}

function formatAuthError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled yet in Firebase Console (Authentication -> Sign-in method).';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication.';
    default:
      return err?.message || 'Authentication failed.';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [claims, setClaims] = useState({});
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');
  const pendingSignupRef = useRef(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      return undefined;
    }

    let unsubscribeProfile = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setClaims({});
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      setUser(firebaseUser);

      try {
        const tokenResult = await firebaseUser.getIdTokenResult();
        setClaims(tokenResult.claims || {});

        const pending = pendingSignupRef.current;
        pendingSignupRef.current = null;

        const initialRole =
          tokenResult.claims?.role === 'parent' || pending?.role === 'parent'
            ? 'parent'
            : 'student';

        await ensureUserProfile(firebaseUser, {
          role: initialRole,
          displayName: pending?.displayName || '',
        });

        const userRef = doc(db, 'users', firebaseUser.uid);
        unsubscribeProfile = onSnapshot(
          userRef,
          (snapshot) => {
            setProfile(snapshot.exists() ? snapshot.data() : null);
            setAuthLoading(false);
          },
          (err) => {
            setAuthError(err.message);
            setAuthLoading(false);
          }
        );
      } catch (err) {
        setAuthError(formatAuthError(err));
        setAuthLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  async function signUpWithEmail({ email, password, displayName, role }) {
    if (!auth) throw new Error('Firebase is not configured.');
    setAuthError('');

    const safeRole = SELF_SIGNUP_ROLES.has(role) ? role : 'student';
    const trimmedName = displayName?.trim() || '';
    pendingSignupRef.current = { role: safeRole, displayName: trimmedName };

    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);

      if (trimmedName) {
        await updateProfile(credential.user, { displayName: trimmedName });
      }

      await ensureUserProfile(credential.user, {
        displayName: trimmedName,
        role: safeRole,
      });

      return credential.user;
    } catch (err) {
      pendingSignupRef.current = null;
      const friendly = formatAuthError(err);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }

  async function signInWithEmail({ email, password }) {
    if (!auth) throw new Error('Firebase is not configured.');
    setAuthError('');
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      return credential.user;
    } catch (err) {
      const friendly = formatAuthError(err);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }

  async function signInWithGoogle(preferredRole = 'student') {
    if (!auth) throw new Error('Firebase is not configured.');
    setAuthError('');
    const safeRole = SELF_SIGNUP_ROLES.has(preferredRole)
      ? preferredRole
      : 'student';
    pendingSignupRef.current = { role: safeRole, displayName: '' };

    try {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      await ensureUserProfile(credential.user, { role: safeRole });
      return credential.user;
    } catch (err) {
      pendingSignupRef.current = null;
      const friendly = formatAuthError(err);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }

  async function signOutUser() {
    if (!auth) return;
    setAuthError('');
    await signOut(auth);
  }

  async function refreshClaims() {
    if (!auth?.currentUser) return {};
    const result = await auth.currentUser.getIdTokenResult(true);
    setClaims(result.claims || {});
    return result.claims || {};
  }

  const role = resolveEffectiveRole(claims.role, profile?.role);
  const instituteId = claims.instituteId || profile?.instituteId || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        claims,
        role,
        instituteId,
        authLoading,
        authError,
        isConfigured: isFirebaseConfigured,
        signUpWithEmail,
        signInWithEmail,
        signInWithGoogle,
        signOutUser,
        refreshClaims,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
