import { NavLink, Link } from 'react-router-dom';
import { GraduationCap, LogOut, ShieldCheck, X } from 'lucide-react';
import { DASHBOARD_ROUTE, PROJECT_MODULES } from '../../data/navigation';
import { useAuth } from '../../hooks/useAuth';
import './Sidebar.css';

const ROLE_LABELS = {
  student: 'Student Account',
  teacher: 'Institute Teacher',
  parent: 'Parent Account',
  admin: 'Platform Admin',
};

/**
 * Left navigation sidebar containing Dashboard and all 10 PrepTrack modules.
 * Displays the authenticated user's role and sign-out action.
 */
export default function Sidebar({ isOpen, onClose }) {
  const DashboardIcon = DASHBOARD_ROUTE.icon;
  const { user, profile, role, signOutUser } = useAuth();

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'is-visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <Link to="/" className="brand-link" onClick={onClose}>
            <span className="brand-logo">
              <GraduationCap size={20} aria-hidden="true" />
            </span>
            <span className="brand-text">
              <span className="brand-name">PrepTrack</span>
              <span className="brand-tag">JEE &amp; NEET Workspace</span>
            </span>
          </Link>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <span className="nav-section-label">Overview</span>
            <NavLink
              to={DASHBOARD_ROUTE.path}
              end
              onClick={onClose}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'is-active' : ''}`
              }
            >
              <DashboardIcon size={18} aria-hidden="true" />
              <span>{DASHBOARD_ROUTE.title}</span>
            </NavLink>
          </div>

          <div className="nav-section">
            <span className="nav-section-label">Preparation Modules (10)</span>
            <ul className="nav-list">
              {PROJECT_MODULES.map((module) => {
                const Icon = module.icon;
                return (
                  <li key={module.id}>
                    <NavLink
                      to={module.path}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `nav-link ${isActive ? 'is-active' : ''}`
                      }
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span className="nav-link-text">{module.title}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="firebase-status-card">
            <Link to="/settings" className="firebase-status-link" onClick={onClose}>
              <div className="firebase-status-icon">
                <ShieldCheck size={16} aria-hidden="true" />
              </div>
              <div className="firebase-status-copy">
                <span className="firebase-status-title">
                  {profile?.displayName || user?.email || 'Signed In'}
                </span>
                <span className="firebase-status-sub">
                  {ROLE_LABELS[role] || 'Student Account'}
                </span>
              </div>
            </Link>

            <button
              type="button"
              className="sidebar-signout-btn"
              onClick={signOutUser}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
