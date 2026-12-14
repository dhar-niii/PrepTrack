import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import './ProtectedRoute.css';

/**
 * Guards authenticated routes and optionally restricts access by user role.
 * Never bypasses real Firebase Auth when unauthenticated or unconfigured.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, role, authLoading, isConfigured } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="auth-gate-screen">
        <div className="auth-gate-card card">
          <div className="spinner-ring" aria-hidden="true" />
          <p className="auth-gate-text">Verifying your PrepTrack session...</p>
        </div>
      </div>
    );
  }

  if (!isConfigured || !user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <div className="auth-gate-screen">
        <div className="auth-gate-card card">
          <ShieldAlert size={28} className="auth-gate-icon" aria-hidden="true" />
          <h2>Access Restricted</h2>
          <p className="auth-gate-text">
            Your signed-in role (<strong>{role}</strong>) does not have permission
            to view this page.
          </p>
          <Link to="/" className="btn btn-primary">
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
