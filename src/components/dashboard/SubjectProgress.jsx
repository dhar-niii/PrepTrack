import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import './SubjectProgress.css';

/**
 * Displays real subject progress cards computed from syllabusProgress records.
 */
export default function SubjectProgress({ subjects, examShortName }) {
  return (
    <section className="dashboard-section" aria-labelledby="subjects-heading">
      <div className="section-header">
        <div>
          <h3 id="subjects-heading" className="section-title">
            {examShortName} Subject Progress
          </h3>
          <p className="section-subtitle">
            Calculated from completed stages (Theory, Practice, PYQs, Revision)
            across all {examShortName} chapters.
          </p>
        </div>
      </div>

      <div className="subjects-grid">
        {subjects.map((subject) => (
          <article key={subject.id} className="subject-card card">
            <div className="subject-card-header">
              <div className="subject-title-group">
                <span
                  className="subject-color-dot"
                  style={{ backgroundColor: subject.accentColor }}
                  aria-hidden="true"
                />
                <h4 className="subject-name">{subject.name}</h4>
              </div>
              <span className="subject-percent">{subject.progress}%</span>
            </div>

            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={subject.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${subject.name} progress`}
            >
              <div
                className="progress-fill"
                style={{
                  width: `${subject.progress}%`,
                  background: `linear-gradient(90deg, var(--accent-secondary), ${subject.accentColor})`,
                }}
              />
            </div>

            <div className="subject-meta">
              <span className="subject-chapters">
                <Layers size={14} aria-hidden="true" />
                <span>
                  {subject.chaptersCompleted} / {subject.totalChapters} chapters
                  fully completed
                </span>
              </span>
              <p className="subject-focus">
                Next Focus: <span>{subject.focusTopic}</span>
              </p>
            </div>

            <Link to="/syllabus" className="subject-link">
              <span>Update in Syllabus Tracker</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
