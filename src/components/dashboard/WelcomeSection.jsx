import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, Gauge } from 'lucide-react';
import { useExam } from '../../hooks/useExam';
import { useAuth } from '../../hooks/useAuth';
import './WelcomeSection.css';

/**
 * Top welcome section on the Dashboard.
 * Displays the signed-in student's real Preparation Meter computed strictly
 * from actual Firestore syllabus, mock test, and revision records.
 */
export default function WelcomeSection({ preparationMeter }) {
  const { examMeta } = useExam();
  const { profile, user } = useAuth();

  const name = profile?.displayName || user?.displayName || 'Aspirant';
  const meter = preparationMeter || {
    score: 0,
    syllabusPercent: 0,
    mockPercent: 0,
    revisionPercent: 0,
    hasAnyData: false,
  };

  return (
    <section className="welcome-card card">
      <div className="welcome-content">
        <div className="welcome-eyebrow">
          <span className="welcome-dot" aria-hidden="true" />
          <span>Active Track: {examMeta.name}</span>
        </div>

        <h2 className="welcome-title">Welcome back, {name}</h2>
        <p className="welcome-subtitle">
          Every metric below is calculated directly from your persisted
          Firestore syllabus chapters, study sessions, mock tests, and revision
          records.
        </p>

        <div className="welcome-notice" role="status">
          <Gauge size={16} aria-hidden="true" />
          <span>
            <strong>Preparation Meter: {meter.score}%</strong> —{' '}
            {meter.hasAnyData
              ? `Syllabus ${meter.syllabusPercent}% (60% wt) • Mock Avg ${meter.mockPercent}% (20% wt) • Revisions On-Track ${meter.revisionPercent}% (20% wt)`
              : 'No study records logged yet. Start by marking chapters in Syllabus Tracker or logging a study session.'}
          </span>
        </div>
      </div>

      <div className="welcome-actions">
        <Link to="/syllabus" className="btn btn-primary">
          <BookOpen size={16} aria-hidden="true" />
          <span>Open Syllabus Tracker</span>
        </Link>
        <Link to="/planner" className="btn btn-secondary">
          <CalendarDays size={16} aria-hidden="true" />
          <span>Open Study Planner</span>
        </Link>
      </div>
    </section>
  );
}
