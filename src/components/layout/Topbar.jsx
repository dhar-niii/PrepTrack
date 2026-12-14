import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, Menu, ShieldCheck } from 'lucide-react';
import { ALL_ROUTES } from '../../data/navigation';
import { useExam } from '../../hooks/useExam';
import { useAuth } from '../../hooks/useAuth';
import { useStudentData } from '../../hooks/useStudentData';
import { getDueReminders } from '../../utils/studyIntelligence';
import './Topbar.css';

/**
 * Top navigation bar showing current page context, mobile menu button,
 * due study reminders (derived from real tasks & revisions), quick JEE/NEET switch,
 * and authenticated role badge.
 */
export default function Topbar({ onOpenMenu }) {
  const { pathname } = useLocation();
  const { selectedExam, setSelectedExam } = useExam();
  const { role } = useAuth();
  const { tasks, revisions } = useStudentData();
  const [remindersOpen, setRemindersOpen] = useState(false);

  const currentRoute =
    ALL_ROUTES.find((route) => route.path === pathname) || ALL_ROUTES[0];

  const reminders =
    role === 'student' ? getDueReminders({ tasks, revisions }) : [];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="topbar-heading">
          <h1 className="topbar-title">{currentRoute.title}</h1>
          <p className="topbar-subtitle">{currentRoute.description}</p>
        </div>
      </div>

      <div className="topbar-right">
        {role === 'student' && (
          <div className="reminder-wrap">
            <button
              type="button"
              className="reminder-btn"
              onClick={() => setRemindersOpen((prev) => !prev)}
              aria-label="Toggle study reminders"
              aria-expanded={remindersOpen}
            >
              <Bell size={17} aria-hidden="true" />
              {reminders.length > 0 && (
                <span className="reminder-count">{reminders.length}</span>
              )}
            </button>

            {remindersOpen && (
              <div className="reminder-popover card" role="dialog" aria-label="Study reminders">
                <div className="reminder-popover-header">
                  <strong>Due Reminders ({reminders.length})</strong>
                  <button
                    type="button"
                    className="reminder-close"
                    onClick={() => setRemindersOpen(false)}
                  >
                    Close
                  </button>
                </div>

                {reminders.length === 0 ? (
                  <p className="reminder-empty">
                    No tasks or revisions due in the next 24 hours.
                  </p>
                ) : (
                  <ul className="reminder-list">
                    {reminders.slice(0, 6).map((item) => (
                      <li key={item.id}>
                        <Link
                          to={item.route}
                          className="reminder-item"
                          onClick={() => setRemindersOpen(false)}
                        >
                          <span className="reminder-kind">
                            {item.kind} • {item.subject}
                          </span>
                          <span className="reminder-title">{item.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        <div
          className="topbar-exam-toggle"
          role="group"
          aria-label="Quick examination track selector"
        >
          {['JEE', 'NEET'].map((exam) => (
            <button
              key={exam}
              type="button"
              onClick={() => setSelectedExam(exam)}
              className={`exam-pill-btn ${
                selectedExam === exam ? 'is-selected' : ''
              }`}
            >
              {exam}
            </button>
          ))}
        </div>

        <Link to="/settings" className="auth-preview-pill">
          <ShieldCheck size={14} aria-hidden="true" />
          <span className="role-cap">{role}</span>
        </Link>
      </div>
    </header>
  );
}
