import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { FIREBASE_STATUS } from '../config/firebase';
import './AuthPage.css';

/**
 * Real Firebase Authentication page.
 * Self-registration is intentionally limited to 'student' and 'parent' roles;
 * 'teacher' and 'admin' accounts are provisioned securely server-side.
 */
export default function AuthPage() {
  const {
    user,
    authLoading,
    authError,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
  } = useAuth();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [role, setRole] = useState('student');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  if (!authLoading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLocalError('');
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signInWithEmail({ email: email.trim(), password });
      } else {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await signUpWithEmail({
          email: email.trim(),
          password,
          displayName,
          role,
        });
      }
    } catch (err) {
      setLocalError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setLocalError('');
    setSubmitting(true);
    try {
      await signInWithGoogle(role);
    } catch (err) {
      setLocalError(err.message || 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const displayError = localError || authError;

  return (
    <div className="auth-page">
      <div className="auth-container card">
        <div className="auth-brand-header">
          <div className="auth-logo">
            <GraduationCap size={24} aria-hidden="true" />
          </div>
          <div>
            <h1>PrepTrack</h1>
            <p className="auth-tagline">
              JEE &amp; NEET Preparation Platform • {FIREBASE_STATUS.modeLabel}
            </p>
          </div>
        </div>

        {!isConfigured ? (
          <div className="firebase-setup-box">
            <div className="setup-alert-header">
              <AlertCircle size={18} aria-hidden="true" />
              <h2>Firebase Configuration Required</h2>
            </div>
            <p>
              Real authentication is enabled, and no fake login bypass is active.
              To sign in, configure Firebase in <code>.env.local</code>:
            </p>
            <ol className="setup-steps">
              <li>
                Copy <code>.env.example</code> to <code>.env.local</code> inside{' '}
                <code>preptrack/</code>.
              </li>
              <li>
                Fill in your Firebase Web App credentials, <strong>or</strong> set{' '}
                <code>VITE_USE_FIREBASE_EMULATOR=true</code> and run the Firebase
                Emulator Suite.
              </li>
              <li>Restart <code>npm run dev</code> and refresh this page.</li>
            </ol>
          </div>
        ) : (
          <>
            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`auth-tab ${mode === 'signin' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('signin');
                  setLocalError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setLocalError('');
                }}
              >
                Create Account
              </button>
            </div>

            {mode === 'signup' && (
              <div className="role-picker">
                <span className="field-label">Account Role</span>
                <div className="role-picker-grid">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`role-option ${role === 'student' ? 'is-selected' : ''}`}
                  >
                    <User size={16} aria-hidden="true" />
                    <span>Student</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('parent')}
                    className={`role-option ${role === 'parent' ? 'is-selected' : ''}`}
                  >
                    <Users size={16} aria-hidden="true" />
                    <span>Parent</span>
                  </button>
                </div>
                <p className="role-security-note">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>
                    Institute Teachers &amp; Platform Admins are provisioned by an
                    authorized Admin after account creation.
                  </span>
                </p>
              </div>
            )}

            {displayError && (
              <div className="auth-error-banner" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{displayError}</span>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <label className="form-field">
                  <span className="field-label">Full Name</span>
                  <div className="input-wrap">
                    <User size={16} aria-hidden="true" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Enter your full name"
                    />
                  </div>
                </label>
              )}

              <label className="form-field">
                <span className="field-label">Email Address</span>
                <div className="input-wrap">
                  <Mail size={16} aria-hidden="true" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
              </label>

              <label className="form-field">
                <span className="field-label">Password</span>
                <div className="input-wrap">
                  <Lock size={16} aria-hidden="true" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                  />
                </div>
              </label>

              <button
                type="submit"
                className="btn btn-primary auth-submit-btn"
                disabled={submitting}
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>

            <div className="auth-divider">
              <span>or</span>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="btn btn-secondary auth-google-btn"
              disabled={submitting}
            >
              Continue with Google
            </button>
          </>
        )}
      </div>
    </div>
  );
}
